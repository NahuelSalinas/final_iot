import Phaser from 'phaser';
import { makeRoomCode } from '../shared/protocol';
import { cambiarAjuste, iniciarAjustes, leerAjustes, publicarAjustes } from './ajustes';
import { unlockAudio } from './audio';
import { BootScene } from './boot';
import { GestureDetector } from './gestures';
import { GESTO_A_ACCION, InputState } from './input';
import { IntroScene } from './intro';
import { MenuScene } from './menu';
import { startHost } from './net';
import { phone } from './phone';
import { DeskScene } from './scene';
import { TitleScene, type Sala } from './title';
import { hablar } from './voz';

const room = makeRoomCode();
const input = new InputState();
const gestures = new GestureDetector((g) => input.emit(GESTO_A_ACCION[g]));
const params = new URLSearchParams(location.search);

// En desarrollo localhost no sirve para el celular: usamos la IP de la red local.
const base = ['localhost', '127.0.0.1'].includes(location.hostname) ? __LAN_ORIGIN__ : location.origin;
const sala: Sala = { codigo: room, url: `${base}/controller.html?r=${room}` };

iniciarAjustes(params);

let game: Phaser.Game | undefined;
let estado = 'Preparando la sala…';
let salaLista = false;
let audioActivo = false;

// El navegador solo habilita el audio tras un clic o una tecla en esta ventana. La primera vez además
// se dice una frase, que "despierta" speechSynthesis y de paso sirve para probar el parlante.
function activarAudio() {
  unlockAudio();
  // algunos eventos (Esc, un toque que recién empieza) no cuentan como gesto: se espera al siguiente
  if (audioActivo || navigator.userActivation?.hasBeenActive === false) return;
  audioActivo = true;
  void hablar('Voces activadas.', 'narrador');
  game?.registry.set('audioActivo', true);
}
for (const ev of ['pointerdown', 'keydown', 'click'] as const) window.addEventListener(ev, activarAudio);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let avisoT: number | undefined;
function aviso(msg: string) {
  $('aviso').textContent = msg;
  $('aviso').classList.add('visible');
  clearTimeout(avisoT);
  avisoT = window.setTimeout(() => $('aviso').classList.remove('visible'), 1800);
}

// V: voces · S: efectos de sonido (también se cambian en Ajustes)
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const tecla = e.key.toLowerCase();
  const ajuste: 'voces' | 'sonido' | undefined = tecla === 'v' ? 'voces' : tecla === 's' ? 'sonido' : undefined;
  if (!ajuste) return;
  cambiarAjuste(ajuste, !leerAjustes()[ajuste]);
  aviso(`${ajuste.toUpperCase()}: ${leerAjustes()[ajuste] ? 'SÍ' : 'NO'}`);
});

async function arrancar() {
  // Espera (con tope) a las fuentes; si no hay internet se usa la monoespaciada del sistema.
  await Promise.race([
    Promise.all([document.fonts.load('24px "VT323"'), document.fonts.load('16px "Press Start 2P"')]),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    pixelArt: true,
    backgroundColor: '#1b1a2e',
    scene: [BootScene, TitleScene, MenuScene, IntroScene, DeskScene],
  });
  game.registry.set('input', input);
  game.registry.set('sala', sala);
  game.registry.set('conn', estado);
  game.registry.set('salaLista', salaLista);
  game.registry.set('audioActivo', audioActivo);
  game.registry.set('skipIntro', params.has('skip'));
  publicarAjustes(game.registry);
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game; // para depurar en consola
}

function mostrarEstado(texto: string) {
  estado = texto;
  game?.registry.set('conn', estado);
}

const net = startHost(room, {
  onSensor: (p) => {
    input.applySensor(p);
    gestures.feed(p);
  },
  onCtrl: (m) => {
    if (m.t === 'calibrate') input.calibrate();
    else if (m.t === 'act') input.emit(m.a);
    else if (m.t === 'pausa') input.pedirPausa();
  },
  onStatus: (s, detail) => {
    // un error de la sala no corta un celular que ya está conectado
    if (s === 'error') {
      if (!input.connected) mostrarEstado(`Error: ${detail ?? ''}`);
      return;
    }
    mostrarEstado({ waiting: 'Esperando celular…', connected: 'Celular conectado ✔', lost: 'Se cortó el celular: esperando que vuelva…' }[s]);
    if (s === 'connected') {
      input.calibrate();
      input.setConnected(true);
      phone.resend();
    } else if (s === 'lost') input.setConnected(false);
  },
  onSala: (lista) => {
    salaLista = lista;
    game?.registry.set('salaLista', lista);
    if (!input.connected) mostrarEstado(lista ? 'Esperando celular…' : 'La PC no tiene conexión: reintentando…');
  },
});
phone.setSender(net.send);
void arrancar();
