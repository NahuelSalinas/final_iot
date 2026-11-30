import type Phaser from 'phaser';
import type { Accion } from '../shared/protocol';
import { sfx } from './audio';
import type { InputState } from './input';
import { PasoInclinado, type Flecha } from './navegacion';
import { phone } from './phone';
import { ponerQr } from './qr';
import type { Sala } from './title';
import { COL, FONT, FONT_TITLE, fitWidth } from './ui';

export type Eleccion = 'seguir' | 'menu';
const OPCIONES: Eleccion[] = ['seguir', 'menu'];
/** Lo que se ignoran las acciones al abrir, para que el golpe o la tecla de antes no elijan solos. */
const ESPERA_MS = 400;
/** Segundos para volver a agarrar el celular después de reconectar. */
const CUENTA_SECS = 3;

/**
 * - `pausa`: la pidió el jugador (o se juega con teclado).
 * - `cortado`: hubo un celular y ahora no está: muestra cómo volver a entrar a la misma sala.
 * - `vuelve`: reconectó; cuenta regresiva y sigue sola.
 */
type Modo = 'pausa' | 'cortado' | 'vuelve';

/**
 * El juego en pausa, encima de la ventanilla. Se recorre como el menú: inclinar elige, sellar acepta y
 * rechazar vuelve (sigue jugando).
 */
export class PantallaPausa {
  private capa?: Phaser.GameObjects.Container;
  private paso = new PasoInclinado(0.7, 0.45);
  private modo: Modo;
  private sel = 0;
  private desde = performance.now();
  /** cuándo termina la cuenta regresiva (performance.now): en tiempo real, aunque la PC dibuje lento */
  private hasta = 0;
  /** segundos que se están mostrando */
  private cuenta = 0;
  private salaLista = false;

  /** @param pedida true si la pausa la pidió el jugador: al reconectar el celular no sigue sola */
  constructor(
    private scene: Phaser.Scene,
    private inp: InputState,
    private pedida: boolean,
    private alElegir: (e: Eleccion) => void,
  ) {
    this.modo = this.sinCelular() ? 'cortado' : 'pausa';
    this.paso.rearmar();
    this.pintar();
  }

  private sinCelular() {
    return this.inp.huboCelular && !this.inp.connected;
  }

  /** El celular se cortó o volvió mientras la pausa está abierta. */
  conexion(conectado: boolean) {
    if (!conectado) this.modo = 'cortado';
    else if (this.modo !== 'cortado') return;
    else if (this.pedida) this.modo = 'pausa';
    else {
      this.modo = 'vuelve';
      this.hasta = performance.now() + CUENTA_SECS * 1000;
      this.cuenta = CUENTA_SECS;
      sfx('paso');
    }
    this.sel = 0;
    this.desde = performance.now();
    this.paso.rearmar();
    this.pintar();
  }

  accion(a: Accion) {
    if (this.modo === 'vuelve' || performance.now() - this.desde < ESPERA_MS) return;
    if (a !== 'sellar' && a !== 'rechazar') return;
    sfx(a);
    phone.buzz(a === 'sellar' ? 60 : 40);
    this.alElegir(a === 'sellar' ? OPCIONES[this.sel] : 'seguir');
  }

  mover(d: -1 | 1) {
    if (this.modo === 'vuelve') return;
    this.sel = (this.sel + d + OPCIONES.length) % OPCIONES.length;
    sfx('hablar');
    this.pintar();
  }

  update(dtMs: number) {
    if (this.modo === 'vuelve') {
      const falta = Math.ceil((this.hasta - performance.now()) / 1000);
      if (falta <= 0) this.alElegir('seguir');
      else if (falta !== this.cuenta) {
        this.cuenta = falta;
        this.pintar();
      }
      return;
    }
    if (this.modo === 'cortado' && this.salaLista !== !!this.scene.registry.get('salaLista')) this.pintar();
    // sin celular las flechas mueven de a un paso; la inclinación no cuenta
    const d: Flecha = this.inp.connected ? this.paso.update(this.inp.roll, dtMs / 1000) : 0;
    if (d) this.mover(d);
  }

  destroy() {
    this.capa?.destroy();
    this.capa = undefined;
  }

  private nombre(e: Eleccion) {
    if (e === 'menu') return 'MENÚ';
    return this.modo === 'cortado' ? 'SEGUIR CON TECLADO' : 'SEGUIR';
  }

  private pintar() {
    this.destroy();
    const { width: W, height: H } = this.scene.scale;
    const capa = (this.capa = this.scene.add.container(0, 0).setDepth(40));
    const px = (n: number) => Math.round(Math.max(14, n));
    // el fondo atrapa el mouse: nada de lo que quedó atrás se puede tocar
    capa.add(this.scene.add.rectangle(0, 0, W, H, 0x0d0c18, this.modo === 'cortado' ? 0.96 : 0.86).setOrigin(0).setInteractive());
    const texto = (y: number, t: string, tam: number, color: string, fuente = FONT) => {
      const o = this.scene.add.text(W / 2, H * y, t, { fontFamily: fuente, color, align: 'center' }).setOrigin(0.5);
      fitWidth(o, W - 32, px(tam), 12);
      capa.add(o);
      return o;
    };

    if (this.modo === 'vuelve') {
      texto(0.32, 'CELULAR CONECTADO', Math.min(W * 0.038, H * 0.065), COL.greenLight, FONT_TITLE);
      texto(0.48, 'Sostené el celular derecho.', H * 0.06, COL.cream);
      texto(0.66, `Seguimos en ${this.cuenta}…`, H * 0.1, COL.amber);
      phone.say(`SEGUIMOS EN ${this.cuenta}`, 'Sostené el celular derecho', 'ok');
      return;
    }

    if (this.modo === 'cortado') {
      const sala = this.scene.registry.get('sala') as Sala;
      this.salaLista = !!this.scene.registry.get('salaLista');
      texto(0.08, 'CELULAR DESCONECTADO', Math.min(W * 0.036, H * 0.06), '#f0b0a0', FONT_TITLE);
      texto(0.155, 'Juego en pausa: el reloj no corre.', H * 0.048, COL.cream);
      texto(0.235, `TURNO · SALA ${sala.codigo}`, Math.min(W * 0.03, H * 0.048), '#ff5a36', FONT_TITLE);
      ponerQr(this.scene, sala.url, W / 2, H * 0.455, Math.min(H * 0.35, W * 0.6), (qr) => {
        // si la pantalla ya se redibujó, este QR llegó tarde
        if (this.capa === capa) capa.add(qr);
        else qr.destroy();
      });
      texto(0.67, 'El celular vuelve solo. Si no, escaneá el código.', H * 0.045, COL.cream);
      texto(
        0.725,
        this.salaLista ? `Sala lista: esperando el celular…  ·  ${sala.url}` : 'La PC no tiene conexión: reintentando…',
        H * 0.035,
        this.salaLista ? COL.greenLight : COL.amber,
      );
      phone.say('PAUSA', 'Reconectando…', 'warn');
    } else {
      texto(0.26, 'PAUSA', Math.min(W * 0.08, H * 0.13), COL.amber, FONT_TITLE);
      texto(0.4, 'El reloj y la paciencia no corren.', H * 0.055, COL.cream);
      phone.say(`◀ ${this.nombre(OPCIONES[this.sel])} ▶`, 'PAUSA · inclinar elige · sello acepta · rechazo sigue', 'info');
    }

    this.tarjetas(capa, this.modo === 'cortado' ? 0.835 : 0.6, this.modo === 'cortado' ? 0.11 : 0.18);
    texto(
      this.modo === 'cortado' ? 0.945 : 0.8,
      this.modo === 'cortado'
        ? '←/→: elegir  ·  ENTER: aceptar  ·  P / ESC: seguir con teclado'
        : 'Inclinar (o ←/→): elegir  ·  SELLAR (Enter): aceptar  ·  P / Esc / RECHAZAR: seguir',
      H * 0.036,
      COL.dim,
    );
  }

  private tarjetas(capa: Phaser.GameObjects.Container, y: number, alto: number) {
    const { width: W, height: H } = this.scene.scale;
    const cw = Math.min(360, (W - 72) / 2);
    const ch = H * alto;
    OPCIONES.forEach((o, i) => {
      const x = W / 2 + (i - 0.5) * (cw + 28);
      const activa = i === this.sel;
      const fondo = this.scene.add
        .rectangle(x, H * y, cw, ch, activa ? 0x2a2848 : 0x12111f)
        .setStrokeStyle(activa ? 6 : 3, activa ? 0xe0a030 : 0x3b3a5c)
        .setInteractive({ useHandCursor: true });
      fondo.on('pointermove', () => {
        if (this.sel === i) return;
        this.sel = i;
        this.pintar();
      });
      fondo.on('pointerdown', () => {
        this.sel = i;
        this.accion('sellar');
      });
      const rotulo = this.scene.add.text(x, H * y, this.nombre(o), { fontFamily: FONT, color: activa ? COL.amber : COL.cream }).setOrigin(0.5);
      fitWidth(rotulo, cw - 20, Math.round(Math.max(20, Math.min(52, ch * 0.55))), 12);
      capa.add([fondo, rotulo]);
    });
  }
}
