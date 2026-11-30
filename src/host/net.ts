import Peer, { type DataConnection } from 'peerjs';
import { CH_CTRL, CH_SENSOR, PEER_PREFIX, SILENCIO_PC_MS, type CtrlMsg, type HostMsg, type SensorPacket } from '../shared/protocol';

export interface HostNetHandlers {
  onSensor(p: SensorPacket): void;
  onCtrl(m: CtrlMsg): void;
  /** Estado del enlace con el celular. */
  onStatus(s: 'waiting' | 'connected' | 'lost' | 'error', detail?: string): void;
  /** true: la sala está publicada y un celular puede entrar. false: la PC quedó sin conexión. */
  onSala(lista: boolean): void;
}

export interface HostNet {
  send(m: HostMsg): void;
}

const RONDA_MS = 500; // cada cuánto se revisan el latido y la sala
const CONGELADA_MS = 1500; // si la ronda se atrasa más que esto, la PC estuvo frenada y no se culpa al celular
const REINTENTO_MS = 2000; // para volver a publicar la sala
/** Errores de la conexión con el servidor de PeerJS: se reintenta solo, no hace falta mostrarlos. */
const DE_RED = ['network', 'disconnected', 'server-error', 'socket-error', 'socket-closed'];

export function startHost(room: string, h: HostNetHandlers): HostNet {
  let peer: Peer;
  /** el canal de control del celular que maneja el juego */
  let activo: DataConnection | undefined;
  /** false si ese celular dejó de dar señales, aunque el canal todavía figure abierto */
  let vivo = false;
  let visto = 0;
  let lista = false;
  let reintento: number | undefined;

  /** Un celular pasa a manejar el juego: uno nuevo, o el mismo que volvió. */
  function adoptar(conn: DataConnection) {
    activo = conn;
    vivo = true;
    visto = performance.now();
    h.onStatus('connected');
  }

  function perder() {
    if (!vivo) return;
    vivo = false;
    h.onStatus('lost');
  }

  /** Llegó algo del celular activo. */
  function latido() {
    visto = performance.now();
    if (vivo || !activo) return;
    vivo = true;
    h.onStatus('connected');
  }

  function atender(conn: DataConnection) {
    let lastSeq = -1;
    conn.on('open', () => {
      if (conn.label === CH_CTRL) adoptar(conn); // el último en entrar se queda con el control
    });
    conn.on('data', (d) => {
      if (conn.label === CH_SENSOR) {
        if (conn.peer !== activo?.peer) return;
        latido();
        const p = d as SensorPacket;
        // Canal desordenado: descartamos lo que llegue más viejo que lo ya visto.
        if (p.n <= lastSeq) return;
        lastSeq = p.n;
        h.onSensor(p);
      } else if (conn.label === CH_CTRL) {
        const m = d as CtrlMsg;
        // se contesta a cualquiera: un celular desplazado no tiene que creer que se cortó y reintentar
        if (m.t === 'ping' && conn.open) void conn.send({ t: 'pong' } satisfies HostMsg);
        if (conn !== activo) {
          if (vivo) return; // manda el otro celular
          adoptar(conn); // el que mandaba se calló: vuelve a mandar este
        } else latido();
        if (m.t !== 'ping') h.onCtrl(m);
      }
    });
    conn.on('close', () => {
      if (conn.label !== CH_CTRL || conn !== activo) return;
      perder();
      activo = undefined;
    });
  }

  function publicar() {
    peer = new Peer(PEER_PREFIX + room);
    peer.on('open', () => {
      if (!vivo) h.onStatus('waiting');
    });
    peer.on('error', (e) => {
      if (!DE_RED.includes(e.type)) h.onStatus('error', e.type);
    });
    peer.on('connection', atender);
    // sin red se corta la conexión con el servidor: hay que volver a publicar la misma sala
    peer.on('disconnected', reintentar);
    peer.on('close', reintentar);
  }

  function reintentar() {
    clearTimeout(reintento);
    reintento = window.setTimeout(() => {
      // un peer que nunca llegó a conectarse queda destruido: se crea otro con el mismo código
      if (peer.destroyed) publicar();
      else if (peer.disconnected) peer.reconnect();
    }, REINTENTO_MS);
  }

  /** ¿El servidor de PeerJS puede avisarnos que un celular quiere entrar? */
  function salaAbierta(): boolean {
    const socket = peer.socket as unknown as { _wsOpen?(): boolean };
    return navigator.onLine && !peer.destroyed && !peer.disconnected && (socket._wsOpen?.() ?? peer.open);
  }

  publicar();
  // al volver el WiFi, el socket viejo puede figurar abierto sin estarlo: se abre uno nuevo
  window.addEventListener('online', () => {
    if (peer.destroyed) return publicar();
    peer.disconnect();
    peer.reconnect();
  });

  let ronda = performance.now();
  window.setInterval(() => {
    const ahora = performance.now();
    if (ahora - ronda > CONGELADA_MS) visto = ahora;
    ronda = ahora;
    if (vivo && ahora - visto > SILENCIO_PC_MS) perder();
    const abierta = salaAbierta();
    if (abierta !== lista) {
      lista = abierta;
      h.onSala(lista);
    }
  }, RONDA_MS);

  return { send: (m) => void (activo?.open && activo.send(m)) };
}
