import Peer, { type DataConnection } from 'peerjs';
import {
  CH_CTRL,
  CH_SENSOR,
  PEER_PREFIX,
  PING_MS,
  SILENCIO_CELU_MS,
  type Accion,
  type CtrlMsg,
  type HostMsg,
  type SensorPacket,
} from '../shared/protocol';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const roomEl = $('room');
const statusEl = $('status');
const dbgEl = $('dbg');
const connectBtn = $<HTMLButtonElement>('connect');
const startEl = $('start');
const playingEl = $('playing');
const panel = $('panel');
const titleEl = $('title');
const subEl = $('sub');
const didEl = $('did');
const mateBtn = document.querySelector<HTMLButtonElement>('#grid button[data-a="mate"]')!;
const flashEl = $('flash');
const DEBUG = new URLSearchParams(location.search).has('debug');

const room = (new URLSearchParams(location.search).get('r') ?? '').toUpperCase();
roomEl.textContent = room ? `Sala ${room}` : 'Falta el código de sala. Escaneá el QR de la pantalla.';
connectBtn.disabled = !room;

const SEND_HZ = 60;
const INTENTO_MS = 8000; // un intento de conexión que no abre en este lapso se abandona
const ESPERA_REINTENTO_MS = 1500;

// Último valor de cada sensor; un temporizador los empaqueta y los envía.
const last = { a: 0, b: 0, g: 0, x: 0, y: 0, z: 0 };
const grav = { x: 0, y: 0, z: 0 }; // gravedad estimada (filtro pasa-bajos)
let seq = 0;
let peer: Peer | undefined;
let ctrl: DataConnection | undefined;
let sensor: DataConnection | undefined;
let wakeLock: WakeLockSentinel | undefined;
let didTimer: number | undefined;

function setStatus(msg: string) {
  statusEl.textContent = msg;
}

async function askSensorPermission(): Promise<boolean> {
  // iOS 13+: requestPermission existe y debe llamarse dentro de un gesto del usuario.
  type Req = { requestPermission?: () => Promise<'granted' | 'denied'> };
  const dm = (window.DeviceMotionEvent ?? {}) as unknown as Req;
  const dor = (window.DeviceOrientationEvent ?? {}) as unknown as Req;
  try {
    if (typeof dm.requestPermission === 'function' && (await dm.requestPermission()) !== 'granted') return false;
    if (typeof dor.requestPermission === 'function' && (await dor.requestPermission()) !== 'granted') return false;
    return true;
  } catch {
    return false;
  }
}

async function keepAwake() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    /* no crítico */
  }
}

function listenSensors() {
  window.addEventListener('deviceorientation', (e) => {
    last.a = e.alpha ?? 0;
    last.b = e.beta ?? 0;
    last.g = e.gamma ?? 0;
  });
  window.addEventListener('devicemotion', (e) => {
    const acc = e.acceleration;
    if (acc && acc.x !== null && acc.y !== null && acc.z !== null) {
      last.x = acc.x;
      last.y = acc.y;
      last.z = acc.z;
      return;
    }
    // Algunos celulares no entregan la aceleración sin gravedad: se la resta a la que la incluye.
    const g = e.accelerationIncludingGravity;
    if (!g) return;
    const k = 0.05;
    grav.x += k * ((g.x ?? 0) - grav.x);
    grav.y += k * ((g.y ?? 0) - grav.y);
    grav.z += k * ((g.z ?? 0) - grav.z);
    last.x = (g.x ?? 0) - grav.x;
    last.y = (g.y ?? 0) - grav.y;
    last.z = (g.z ?? 0) - grav.z;
  });
}

function sendCtrl(m: CtrlMsg) {
  if (ctrl?.open) ctrl.send(m);
}

function startStreaming() {
  setInterval(() => {
    if (!sensor?.open) return;
    const p: SensorPacket = { n: seq++, ts: Date.now(), ...last };
    sensor.send(p);
  }, 1000 / SEND_HZ);
}

/** Destello de pantalla completa: iOS no vibra, así que el gesto confirmado se ve igual. */
function destello() {
  flashEl.classList.remove('on');
  void flashEl.offsetWidth; // reinicia la animación si llega otra confirmación seguida
  flashEl.classList.add('on');
}

/** Mensajes de la PC: instrucción actual, confirmación de gesto, vibración y nombre del botón de servir. */
function onHost(m: HostMsg) {
  if (m.t === 'say') {
    titleEl.textContent = m.title;
    subEl.textContent = m.sub ?? '';
    panel.className = m.tone && m.tone !== 'info' ? m.tone : '';
  } else if (m.t === 'did') {
    didEl.textContent = `✔ ${m.label}`;
    clearTimeout(didTimer);
    didTimer = window.setTimeout(() => (didEl.textContent = ''), 900);
    destello();
    navigator.vibrate?.(30);
  } else if (m.t === 'recurso') {
    mateBtn.textContent = m.boton;
  } else if (m.t === 'buzz') {
    // Android sí vibra; iOS no soporta la API y lo ignora.
    navigator.vibrate?.(m.ms);
  }
}

// --- conexión: si se corta, se vuelve a entrar sola a la misma sala ---------
/** true desde que se tocó CONECTAR */
let vigilando = false;
let enlazado = false;
/** cuándo se oyó a la PC por última vez (conectado) o cuándo empezó el intento (conectando) */
let oido = 0;
let reintento: number | undefined;

function connect() {
  clearTimeout(reintento);
  reintento = undefined;
  soltar();
  oido = performance.now();
  const p = (peer = new Peer());
  // los avisos de una conexión ya descartada no cuentan
  const vigente = () => p === peer;
  p.on('error', (err) => {
    if (!vigente()) return;
    // con el canal abierto, perder el servidor no corta nada: de eso se ocupa el latido
    if (!enlazado) reintentar(`Error de conexión: ${err.type}. Reintentando…`);
  });
  p.on('open', () => {
    if (!vigente() || ctrl) return;
    const target = PEER_PREFIX + room;
    const c = (ctrl = p.connect(target, { label: CH_CTRL, reliable: true, serialization: 'json' }));
    // El flujo de sensores va en un canal desordenado: un paquete perdido no frena a los siguientes.
    sensor = p.connect(target, { label: CH_SENSOR, reliable: false, serialization: 'json' });
    c.on('open', () => {
      if (!vigente()) return;
      enlazado = true;
      oido = performance.now();
      setStatus('');
      startEl.classList.add('hidden');
      playingEl.classList.remove('hidden');
      sendCtrl({ t: 'hello', ua: navigator.userAgent });
    });
    c.on('data', (d) => {
      if (!vigente()) return;
      oido = performance.now();
      onHost(d as HostMsg);
    });
    c.on('close', () => vigente() && reintentar('Se cortó la conexión. Reconectando…'));
    c.on('error', () => vigente() && reintentar('Error en el canal de control. Reconectando…'));
  });
}

function soltar() {
  const p = peer;
  peer = ctrl = sensor = undefined;
  enlazado = false;
  p?.destroy();
}

function reintentar(motivo: string) {
  soltar();
  setStatus(`${motivo} Si no vuelve, escaneá otra vez el QR de la pantalla.`);
  titleEl.textContent = 'SIN CONEXIÓN';
  subEl.textContent = 'Buscando la PC…';
  didEl.textContent = '';
  panel.className = 'warn';
  clearTimeout(reintento);
  reintento = window.setTimeout(connect, ESPERA_REINTENTO_MS);
}

/** Manda el latido y vigila que la PC conteste. */
function vigilar() {
  let ronda = performance.now();
  setInterval(() => {
    const ahora = performance.now();
    // con la pantalla bloqueada los temporizadores se frenan: al volver se le da otra oportunidad
    if (ahora - ronda > 3 * PING_MS) oido = ahora;
    ronda = ahora;
    if (enlazado) {
      sendCtrl({ t: 'ping' });
      if (ahora - oido > SILENCIO_CELU_MS) reintentar('Se cortó la conexión. Reconectando…');
    } else if (reintento === undefined && ahora - oido > INTENTO_MS) {
      reintentar('La PC no contesta. Reintentando…');
    }
  }, PING_MS);
}

// al volver el WiFi no hace falta esperar al próximo reintento
window.addEventListener('online', () => {
  if (vigilando && !enlazado) connect();
});
// al cerrar o recargar la página la PC se entera enseguida
window.addEventListener('pagehide', soltar);

connectBtn.addEventListener('click', async () => {
  if (!window.isSecureContext) {
    setStatus('Hace falta HTTPS para usar los sensores.');
    return;
  }
  const ok = await askSensorPermission();
  if (!ok) {
    setStatus('Sin permiso de sensores. Revisá los ajustes del navegador.');
    return;
  }
  await keepAwake();
  // un segundo toque mientras se conecta no duplica sensores ni temporizadores
  if (vigilando) return;
  vigilando = true;
  listenSensors();
  startStreaming();
  vigilar();
  setStatus('Conectando…');
  connect();
});

document.querySelectorAll<HTMLButtonElement>('#grid button').forEach((b) =>
  b.addEventListener('click', () => sendCtrl({ t: 'act', a: b.dataset.a as Accion })),
);
$('recenter').addEventListener('click', () => sendCtrl({ t: 'calibrate' }));
$('pausa').addEventListener('click', () => sendCtrl({ t: 'pausa' }));

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (!wakeLock || wakeLock.released)) void keepAwake();
});

// texto de depuración: solo con ?debug
if (DEBUG) {
  dbgEl.classList.remove('hidden');
  setInterval(() => {
    dbgEl.textContent = `inclinación ${last.g.toFixed(0)}°`;
  }, 200);
}
