import Phaser from 'phaser';
import QRCode from 'qrcode';
import { escenarioActual } from './ajustes';
import { STAGE_H, STAGE_W } from './art';
import { isMuted, sfx } from './audio';
import type { InputState } from './input';
import { alRedimensionar, teclasDeMenu } from './navegacion';
import { Oficina } from './oficina';
import { phone } from './phone';
import { pedirRanking } from './puntaje';
import type { FilaRanking } from '../shared/score';
import { COL, FONT, FONT_TITLE, fitWidth } from './ui';
import { activa as vozActiva, hayVoces } from './voz';

/** Cómo conectarse a esta sala (lo deja main.ts en el registry). */
export interface Sala {
  codigo: string;
  url: string;
}

const ROTA_MS = 2800; // cada cuánto cambia el puesto que muestra el ranking
const REFRESCO_MS = 30_000;
/** Se conserva entre visitas al título para no parpadear mientras se vuelve a pedir. */
let top: FilaRanking[] = [];

/**
 * La pantalla de espera: la oficina andando, el QR con el turno y el top 5. Con el celular conectado
 * (o Enter, sin celular) se pasa al menú.
 */
export class TitleScene extends Phaser.Scene {
  private inp!: InputState;
  private oficina!: Oficina;
  private sonidoT!: Phaser.GameObjects.Text;
  private entrarT!: Phaser.GameObjects.Text;
  private connT!: Phaser.GameObjects.Text;
  private podio!: Phaser.GameObjects.Container;
  private puestoT!: Phaser.GameObjects.Text;
  private inicialesT!: Phaser.GameObjects.Text;
  private puntosT!: Phaser.GameObjects.Text;
  private puntos!: Phaser.GameObjects.Graphics;
  private puesto = 0;
  private tamPie = 30;
  private desde = 0;
  /** true: se volvió desde el menú con el celular conectado, así que no se entra solo. */
  private quieto = false;

  constructor() {
    super('title');
  }

  create(datos: { desdeMenu?: boolean } = {}) {
    this.inp = this.registry.get('input') as InputState;
    this.quieto = !!datos.desdeMenu && this.inp.connected;
    this.desde = performance.now();
    this.puesto = 0;
    const { width: W, height: H } = this.scale;
    const { textos } = escenarioActual();
    const u = Phaser.Math.Clamp(Math.min(W / 1280, H / 720), 0.6, 1.8);
    const px = (n: number) => `${Math.round(n)}px`;

    const pie = Math.round(Math.max(118, H * 0.17));
    const s = Math.max(1, Math.min(W / STAGE_W, (H - pie) / STAGE_H));
    const sx = (W - STAGE_W * s) / 2;
    const sy = H - pie - STAGE_H * s;
    this.oficina = new Oficina(this, sx, sy, s);

    // --- título ---
    const tam = Math.min(W * 0.042, H * 0.075);
    const titulo = this.add
      .text(W / 2, H * 0.035, 'MESA DE ENTRADAS', { fontFamily: FONT_TITLE, fontSize: px(tam), color: COL.amber })
      .setOrigin(0.5, 0)
      .setShadow(4, 4, '#000000', 0, true, true)
      .setDepth(2);
    const lema = this.add
      .text(W / 2, titulo.y + titulo.height + 4, textos.lugar, { fontFamily: FONT, fontSize: px(tam * 0.8), color: COL.cream })
      .setOrigin(0.5, 0)
      .setDepth(2);
    fitWidth(lema, W - 64, tam * 0.8, 12);
    const altoCartel = lema.y + lema.height + 8 - (titulo.y - 14);
    this.add
      .rectangle(W / 2, titulo.y - 14, Math.max(titulo.width, lema.width) + 48, altoCartel, 0x2a2848)
      .setOrigin(0.5, 0)
      .setStrokeStyle(3, 0xe0a030)
      .setDepth(1);
    const arriba = titulo.y - 14 + altoCartel + 10;
    // el cartel de la pared lleva texto solo si el título no lo tapa
    if (sy + 10 * s > arriba) {
      const cartel = this.add.text(sx + 160 * s, sy + 15.5 * s, `${textos.tramo.toUpperCase()} 1`, { fontFamily: FONT_TITLE, color: COL.amber }).setOrigin(0.5);
      fitWidth(cartel, 114 * s, Math.max(8, 5.2 * s), 6);
    }

    // --- paneles ---
    const ancho = Math.round(Phaser.Math.Clamp(W * 0.2, 170, 340));
    const alto = H - pie - arriba - 10;
    this.turnero(W - 12 - ancho / 2, arriba, ancho, alto, u);
    this.armarPodio(12 + ancho / 2, arriba, ancho, alto, u);

    // --- pie ---
    const y0 = H - pie;
    this.add.rectangle(0, y0, W, pie, 0x12111f).setOrigin(0).setDepth(3);
    this.add.rectangle(0, y0, W, 3, 0x3b3a5c).setOrigin(0).setDepth(3);
    this.tamPie = Math.max(22, 30 * u);
    this.sonidoT = this.add
      .text(W / 2, y0 + pie * 0.25, '', { fontFamily: FONT, fontSize: px(this.tamPie), color: COL.amber, backgroundColor: '#2a2848', padding: { x: 14, y: 3 } })
      .setOrigin(0.5)
      .setDepth(4);
    this.entrarT = this.add
      .text(W / 2, y0 + pie * 0.58, '', { fontFamily: FONT, fontSize: px(Math.max(22, 28 * u)), color: COL.cream })
      .setOrigin(0.5)
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    this.entrarT.on('pointerover', () => this.entrarT.setColor(COL.amber));
    this.entrarT.on('pointerout', () => this.entrarT.setColor(COL.cream));
    this.entrarT.on('pointerdown', () => this.entrar());
    this.connT = this.add
      .text(W / 2, y0 + pie * 0.85, '', { fontFamily: FONT, fontSize: px(Math.max(16, 20 * u)), color: COL.dim })
      .setOrigin(0.5)
      .setDepth(4);

    // --- entrada ---
    teclasDeMenu(this, { mover: () => {}, accion: (a) => a === 'sellar' && this.entrar() });
    const baja = this.inp.onAccion((a) => a === 'sellar' && this.entrar());
    this.events.once('shutdown', baja);
    alRedimensionar(this, () => ({ desdeMenu: this.quieto }));

    this.refrescarRanking();
    this.time.addEvent({ delay: REFRESCO_MS, loop: true, callback: () => this.refrescarRanking() });
    this.time.addEvent({
      delay: ROTA_MS,
      loop: true,
      callback: () => {
        this.puesto++;
        this.pintarPodio();
      },
    });
    this.pintarEstado();
  }

  /** El turnero LED con el código de sala y, abajo, el QR. */
  private turnero(x: number, y: number, ancho: number, alto: number, u: number) {
    const sala = this.registry.get('sala') as Sala;
    const px = (n: number) => `${Math.round(n)}px`;
    const led = Math.round(ancho * 0.4);
    const rotulo = Math.round(Math.max(40, 54 * u));
    const lado = Math.max(99, Math.min(ancho - 16, alto - led - rotulo - 16));
    this.add.rectangle(x, y, ancho, led + lado + rotulo + 16, 0x12111f, 0.94).setOrigin(0.5, 0).setStrokeStyle(3, 0x3b3a5c).setDepth(1);
    this.add.rectangle(x, y + 8, ancho - 16, led - 8, 0x060508).setOrigin(0.5, 0).setStrokeStyle(2, 0x6b6a80).setDepth(2);
    const turno = this.add
      .text(x, y + 8 + (led - 8) * 0.27, 'TURNO · SALA', { fontFamily: FONT, color: COL.amber })
      .setOrigin(0.5)
      .setDepth(3);
    fitWidth(turno, ancho - 24, led * 0.25);
    this.add
      .text(x, y + 8 + (led - 8) * 0.68, sala.codigo, { fontFamily: FONT_TITLE, fontSize: px(Math.min(led * 0.34, (ancho - 32) / sala.codigo.length)), color: '#ff5a36' })
      .setOrigin(0.5)
      .setShadow(0, 0, '#ff5a36', 10, false, true)
      .setDepth(3);

    // QR con módulos de un número entero de píxeles: así se escanea mejor desde lejos
    const margen = 2;
    const modulos = QRCode.create(sala.url).modules.size + margen * 2;
    const escala = Math.max(2, Math.floor(lado / modulos));
    const clave = `qr_${escala}`;
    const yQr = y + led + 8 + lado / 2;
    const poner = () => this.add.image(Math.round(x), Math.round(yQr), clave).setDepth(3);
    if (this.textures.exists(clave)) poner();
    else {
      const lienzo = document.createElement('canvas');
      void QRCode.toCanvas(lienzo, sala.url, { margin: margen, scale: escala }).then(() => {
        if (!this.textures.exists(clave)) this.textures.addCanvas(clave, lienzo);
        if (this.sys.isActive()) poner();
      });
    }

    const escanea = this.add
      .text(x, y + led + 8 + lado + rotulo / 2, 'ESCANEÁ PARA JUGAR', { fontFamily: FONT, color: COL.greenLight })
      .setOrigin(0.5)
      .setDepth(3);
    fitWidth(escanea, ancho - 12, 32 * u);
    this.time.addEvent({ delay: 550, loop: true, callback: () => escanea.setAlpha(escanea.alpha === 1 ? 0.2 : 1) });
  }

  private armarPodio(x: number, y: number, ancho: number, alto: number, u: number) {
    const px = (n: number) => `${Math.round(n)}px`;
    const h = Math.min(alto, Math.round(Math.max(190, 300 * u)));
    const fondo = this.add.rectangle(x, y, ancho, h, 0x12111f, 0.94).setOrigin(0.5, 0).setStrokeStyle(3, 0x3b3a5c);
    const cabeza = this.add
      .text(x, y + h * 0.1, 'TOP 5', { fontFamily: FONT_TITLE, fontSize: px(Math.min(ancho * 0.09, h * 0.08)), color: COL.amber })
      .setOrigin(0.5);
    this.puestoT = this.add.text(x, y + h * 0.29, '', { fontFamily: FONT, fontSize: px(h * 0.15), color: COL.cream }).setOrigin(0.5);
    this.inicialesT = this.add.text(x, y + h * 0.49, '', { fontFamily: FONT_TITLE, fontSize: px(Math.min(ancho * 0.18, h * 0.16)), color: COL.gold }).setOrigin(0.5);
    this.puntosT = this.add
      .text(x, y + h * 0.72, '', { fontFamily: FONT, fontSize: px(Math.max(18, h * 0.1)), color: COL.greenLight, align: 'center', wordWrap: { width: ancho - 16 } })
      .setOrigin(0.5);
    this.puntos = this.add.graphics();
    this.puntos.setPosition(x, y + h * 0.91);
    this.podio = this.add.container(0, 0, [fondo, cabeza, this.puestoT, this.inicialesT, this.puntosT, this.puntos]).setDepth(2);
    this.pintarPodio();
  }

  private pintarPodio() {
    this.podio.setVisible(top.length > 0);
    if (!top.length) return;
    const i = this.puesto % top.length;
    const f = top[i];
    this.puestoT.setText(`PUESTO ${i + 1}`);
    this.inicialesT.setText(f.iniciales);
    this.puntosT.setText(`${f.puntaje} puntos\n${escenarioActual().finales[f.final]?.titulo ?? ''}`);
    this.puntos.clear();
    top.forEach((_, k) => this.puntos.fillStyle(k === i ? 0xe0a030 : 0x3b3a5c).fillRect((k - top.length / 2) * 18 + 3, -4, 12, 8));
  }

  /** Si no hay ranking (sin red o sin base), el panel directamente no aparece. */
  private refrescarRanking() {
    void pedirRanking(5)
      .then((filas) => (top = filas))
      .catch(() => (top = []))
      .finally(() => this.sys.isActive() && this.pintarPodio());
  }

  private pintarEstado() {
    const activado = !!this.registry.get('audioActivo');
    let sonido = '🔊 Hacé clic o apretá una tecla para activar sonido y voces';
    if (activado) {
      const efectos = isMuted() ? 'Sonido apagado' : '✔ Sonido activado';
      const voces = !vozActiva ? 'voces apagadas' : hayVoces() ? 'voces activadas' : 'no hay voces en español';
      sonido = `${efectos} · ${voces}   (S: sonido · V: voces)`;
    }
    if (this.sonidoT.text !== sonido) {
      this.sonidoT.setText(sonido);
      fitWidth(this.sonidoT, this.scale.width - 24, this.tamPie);
    }
    this.sonidoT.setColor(activado ? COL.greenLight : COL.amber).setAlpha(activado || Math.floor(performance.now() / 600) % 2 ? 1 : 0.55);
    this.entrarT.setText(this.inp.connected ? '▶ SELLÁ (o ENTER) para entrar al menú' : '▶ ENTER: jugar sin celular (teclado)');
    // la dirección va a la vista para quien no pueda escanear
    const conn = `${(this.registry.get('conn') as string | undefined) ?? ''}  ·  ${(this.registry.get('sala') as Sala).url}`;
    if (this.connT.text !== conn) {
      this.connT.setText(conn);
      fitWidth(this.connT, this.scale.width - 24, this.tamPie * 0.68, 12);
    }
  }

  private entrar() {
    if (performance.now() - this.desde < 500) return; // restos del golpe que trajo hasta acá
    sfx('sellar');
    this.irAlMenu();
  }

  private irAlMenu() {
    this.desde = Infinity; // ya se está yendo
    this.scene.start('menu', {});
  }

  update(_t: number, dtMs: number) {
    this.oficina.update(dtMs);
    this.pintarEstado();
    phone.say('MESA DE ENTRADAS', 'Golpeá hacia abajo para entrar al menú', 'info');
    // conectar el celular lleva al menú
    if (!this.inp.connected) this.quieto = false;
    else if (!this.quieto && this.desde !== Infinity) {
      sfx('paso');
      this.irAlMenu();
    }
  }
}
