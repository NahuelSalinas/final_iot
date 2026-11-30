import Phaser from 'phaser';
import type { Accion } from '../shared/protocol';
import { escenarioActual, modoChicos } from './ajustes';
import { STAGE_H, STAGE_W, dibujarAgujas, personaKey, recursoKey, type Estado } from './art';
import { sfx, type Sfx } from './audio';
import { Conversation, CPS, type Quien, type Tono } from './conversation';
import type { Escenario } from './escenarios';
import { PourDetector, type InputState } from './input';
import { PantallaPausa, type Eleccion } from './pausa';
import { PantallaPuntaje } from './puntaje';
import { calcularPuntaje, type FinalId, type Stats } from '../shared/score';
import { phone } from './phone';
import { RELOJ } from './reloj';
import { bindKeys, COL, etiquetaAccion, FONT, FONT_TITLE, fitText, fitWidth, sinTildes, tiltFromKeys } from './ui';
import { fijos } from './textos';
import { cancelar, hablando as algoSuena, hablar, vozLista, type Rol } from './voz';

interface Linea {
  who: Quien;
  text: string;
  final: boolean;
  revela: boolean;
  /** caracteres ya escritos en pantalla (efecto máquina de escribir) */
  shown: number;
  obj: Phaser.GameObjects.Text;
  /** presente mientras la voz dice esta línea */
  habla?: Habla;
}

/** Cómo va la voz de una línea (tiempos en ms del reloj de la escena). */
interface Habla {
  pedido: number;
  /** cuándo empezó a sonar; 0 mientras no arranca */
  desde: number;
  /** última palabra anunciada por onboundary */
  palabra: number;
  /** carácter donde termina esa palabra */
  hasta: number;
}

/** Por debajo de esta atención el pasante pregunta mal (es el mismo umbral del prompt). */
const CLARIDAD_OK = 55;
const TONO_COLOR: Record<Tono, string> = { info: COL.cream, ok: COL.greenLight, warn: '#f0b0a0' };
// sincronización con la voz (ms)
const ESPERA_VOZ = 1500; // lo que el texto aguanta a que la voz arranque
const ESPERA_PALABRA = 600; // y, ya sonando, a que llegue el primer onboundary
const SIN_PALABRAS = 2000; // sin onboundary en este lapso, se avanza por caracteres
const BOCA_ABIERTA = 160;
/** al volver de la pausa: el rebote del golpe que eligió SEGUIR no puede sellar la planilla */
const TRAS_PAUSA_MS = 600;

/**
 * La ventanilla. De arriba abajo: panel de estado, escenario, consejo del momento y cuadro de diálogo.
 * El jugador no habla: observa la charla entre el pasante y el sabio e interviene con el celular.
 */
export class DeskScene extends Phaser.Scene {
  private inp!: InputState;
  private conv!: Conversation;
  /** la historia de esta partida (se elige en el menú, nunca a mitad de juego) */
  private esc!: Escenario;
  private keys!: ReturnType<typeof bindKeys>;
  private bajas: (() => void)[] = [];
  private pour = new PourDetector();
  private pausa?: PantallaPausa;
  /** hasta cuándo se ignoran las acciones después de una pausa (performance.now) */
  private ignorarHasta = 0;
  /** lo que muestra el celular con la partida terminada (se repone al volver de una pausa) */
  private finCelu?: () => void;

  // layout
  private W = 0;
  private H = 0;
  private s = 1;
  private sx = 0;
  private sy = 0;
  private stageTop = 0;
  private dlgY = 0;
  private hintY = 0;
  private hintH = 0;
  /** tamaño de los textos: 1,3 en modo chicos */
  private k = 1;
  /** último consejo que el narrador empezó a leer (en modo chicos) */
  private narrado = '';

  // objetos
  private hud!: Phaser.GameObjects.Graphics;
  private fx!: Phaser.GameObjects.Graphics;
  private tomasImg!: Phaser.GameObjects.Image;
  private gerardoImg!: Phaser.GameObjects.Image;
  private mateImg!: Phaser.GameObjects.Image;
  private papLabel!: Phaser.GameObjects.Text;
  private mateLabel!: Phaser.GameObjects.Text;
  private tituloT!: Phaser.GameObjects.Text;
  private relojT!: Phaser.GameObjects.Text;
  private pedidoT!: Phaser.GameObjects.Text;
  private hintT!: Phaser.GameObjects.Text;
  private toastT!: Phaser.GameObjects.Text;
  private bannerT!: Phaser.GameObjects.Text;
  private statusT!: Phaser.GameObjects.Text;
  private card!: Phaser.GameObjects.Container;
  private cardBg!: Phaser.GameObjects.Graphics;
  private cardHead!: Phaser.GameObjects.Text;
  private cardDato!: Phaser.GameObjects.Text;
  private cardKeys!: Phaser.GameObjects.Text;
  private overlay?: Phaser.GameObjects.Container;
  private pantalla?: PantallaPuntaje;
  private finStats?: Stats;
  private finAt = 0;

  private lineas: Linea[] = [];
  private lastTalkSfx = 0;
  private tramoT = 0;
  private hintAcc = 0;
  private estabaBloqueado = true;

  constructor() {
    super('desk');
  }

  create() {
    this.inp = this.registry.get('input') as InputState;
    const esc = (this.esc = escenarioActual());
    this.k = modoChicos() ? 1.3 : 1;
    this.narrado = '';
    const W = (this.W = this.scale.width);
    const H = (this.H = this.scale.height);
    // la escena se reusa cada vez que se vuelve del menú: nada puede quedar de la partida anterior
    this.lineas = [];
    this.overlay = undefined;
    this.pantalla = undefined;
    this.finStats = undefined;
    this.pour = new PourDetector();
    this.tramoT = 0;
    this.hintAcc = 0;
    this.lastTalkSfx = 0;
    this.estabaBloqueado = true;
    this.pausa = undefined;
    this.ignorarHasta = 0;
    this.finCelu = undefined;
    this.tweens.resumeAll();
    this.cameras.main.setBackgroundColor(COL.ink);

    // --- layout ---
    const hudH = 88;
    // en modo chicos el texto es 1,3 veces más grande: el cuadro crece en la misma proporción para que entren las líneas
    const dlgH = Math.round(Math.max(132, H * 0.3) * this.k);
    const hintH = Math.round(Math.min(54, Math.max(44, H * 0.09)));
    this.stageTop = hudH;
    this.dlgY = H - dlgH;
    this.hintY = this.dlgY - hintH;
    this.hintH = hintH;
    const stageH = this.hintY - hudH;
    this.s = Math.max(1, Math.min(W / STAGE_W, stageH / STAGE_H));
    this.sx = (W - STAGE_W * this.s) / 2;
    this.sy = hudH + (stageH - STAGE_H * this.s) / 2;
    const { s } = this;
    const P = (x: number, y: number) => ({ x: this.sx + x * s, y: this.sy + y * s });

    // --- escenario ---
    this.add.image(this.sx, this.sy, 'bg').setOrigin(0).setScale(s);
    const sign = P(160, 15.5);
    const cartel = this.add.text(sign.x, sign.y, esc.textos.cartel, { fontFamily: FONT_TITLE, color: COL.amber }).setOrigin(0.5);
    fitWidth(cartel, 114 * s, Math.max(8, Math.round(5.2 * s)), 6);
    const t = P(88, 108);
    const g = P(232, 108);
    this.tomasImg = this.add.image(t.x, t.y, personaKey(esc.id, 'tomas', { animo: 0, boca: 0 })).setOrigin(0.5, 1).setScale(s * 1.35);
    this.gerardoImg = this.add.image(g.x, g.y, personaKey(esc.id, 'gerardo', { animo: 0, boca: 0 })).setOrigin(0.5, 1).setScale(s * 1.35);
    this.add.image(this.sx, this.sy, 'counter').setOrigin(0).setScale(s);
    const m = P(206, 112); // el mate (o el recurso de la historia) es para el sabio: queda de su lado
    this.mateImg = this.add.image(m.x, m.y, recursoKey(esc.id)).setOrigin(0.5, 0.86).setScale(s * 1.7);
    this.fx = this.add.graphics().setDepth(5);
    this.hud = this.add.graphics().setDepth(6);

    // --- HUD ---
    const f = (px: number) => `${Math.round(px)}px`;
    const small = Math.max(18, Math.min(24, W * 0.022));
    this.add.rectangle(W / 2, hudH / 2, W, hudH, 0x12111f).setDepth(5);
    // cada indicador va del lado de su personaje: el pasante (atención, papelitos) a la izquierda, el sabio (paciencia, mate) a la derecha
    const atencion = this.add.text(16, 6, `ATENCIÓN DE ${esc.pasante.nombre.toUpperCase()}`, { fontFamily: FONT, color: esc.pasante.color }).setDepth(6);
    this.papLabel = this.add.text(16, 56, 'PAPELITOS', { fontFamily: FONT, fontSize: f(small), color: COL.cream }).setDepth(6);
    const paciencia = this.add.text(W - 16, 6, `PACIENCIA DE ${esc.sabio.nombre.toUpperCase()}`, { fontFamily: FONT, color: esc.sabio.color }).setOrigin(1, 0).setDepth(6);
    // un nombre largo no puede pisar el título del centro
    for (const t of [atencion, paciencia]) fitWidth(t, Math.min(280, W * 0.3), Math.round(small));
    this.mateLabel = this.add.text(W - 16, 56, esc.recurso.etiqueta, { fontFamily: FONT, fontSize: f(small), color: COL.cream }).setOrigin(1, 0).setDepth(6);
    this.tituloT = this.add.text(W / 2, 4, '', { fontFamily: FONT, fontSize: f(small), color: COL.cream }).setOrigin(0.5, 0).setDepth(6);
    this.relojT = this.add.text(W / 2, 26, '11:00', { fontFamily: FONT_TITLE, fontSize: f(Math.max(16, small * 1.15)), color: COL.amber }).setOrigin(0.5, 0).setDepth(6);
    this.add.text(W / 2, 62, 'cierra 13:00', { fontFamily: FONT, fontSize: f(small * 0.85), color: COL.dim }).setOrigin(0.5, 0).setDepth(6);

    this.pedidoT = this.add
      .text(20, this.dlgY + 8, '', { fontFamily: FONT, fontSize: f(Math.max(20, Math.min(26, W * 0.024))), color: COL.amber, wordWrap: { width: W - 40 } })
      .setDepth(6);
    this.statusT = this.add.text(8, this.hintY - 6, '', { fontFamily: FONT, fontSize: '16px', color: COL.dim }).setOrigin(0, 1).setDepth(6);

    // --- consejo del momento ---
    this.add.rectangle(W / 2, this.hintY + hintH / 2, W, hintH, 0x2a2848).setDepth(5);
    this.hintT = this.add
      .text(W / 2, this.hintY + hintH / 2, '', { fontFamily: FONT, fontSize: f(Math.max(20, Math.min(26, W * 0.024)) * this.k), color: COL.amber, align: 'center', wordWrap: { width: W - 24 } })
      .setOrigin(0.5)
      .setDepth(6);

    // --- cuadro de diálogo ---
    this.add.rectangle(W / 2, this.dlgY + dlgH / 2, W, dlgH, 0x12111f).setDepth(5);
    this.add.rectangle(W / 2, this.dlgY, W, 3, 0x3b3a5c).setDepth(6);

    // --- planilla ---
    this.cardBg = this.add.graphics();
    this.cardHead = this.add.text(0, 0, '', { fontFamily: FONT_TITLE, fontSize: f(Math.max(10, small * 0.6)), color: COL.ink }).setOrigin(0.5, 0);
    this.cardDato = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: f(Math.max(30, Math.min(46, W * 0.04)) * this.k), color: COL.ink, align: 'center', wordWrap: { width: Math.min(520, W * 0.7) - 40 } }).setOrigin(0.5, 0);
    this.cardKeys = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: f(Math.max(18, Math.min(24, W * 0.022)) * this.k), color: COL.ink, align: 'center', wordWrap: { width: Math.min(520, W * 0.7) - 40 } }).setOrigin(0.5, 0);
    this.card = this.add.container(W / 2, this.sy + STAGE_H * s * 0.34, [this.cardBg, this.cardHead, this.cardDato, this.cardKeys]).setDepth(7).setVisible(false);

    // --- avisos ---
    this.toastT = this.add
      .text(W / 2, this.stageTop + 60, '', { fontFamily: FONT, fontSize: f(Math.max(22, Math.min(30, W * 0.028))), color: COL.cream, backgroundColor: '#000000cc', padding: { x: 12, y: 6 }, align: 'center', wordWrap: { width: W * 0.8 } })
      .setOrigin(0.5, 0)
      .setDepth(8)
      .setAlpha(0);
    this.bannerT = this.add
      .text(W / 2, this.sy + STAGE_H * s * 0.5, '', { fontFamily: FONT_TITLE, fontSize: f(Math.max(14, W * 0.022)), color: COL.amber, backgroundColor: '#12111fe6', padding: { x: 18, y: 12 }, align: 'center', wordWrap: { width: W * 0.7 } })
      .setOrigin(0.5)
      .setDepth(9)
      .setAlpha(0);

    // --- entrada ---
    this.keys = bindKeys(this, this.inp);
    this.bajas = [
      this.inp.onAccion((a) => this.onAccion(a)),
      this.inp.onPausa(() => this.alternarPausa()),
      this.inp.onConexion((c) => this.onConexion(c)),
    ];
    const tecla = (nombre: string, fn: () => void) => this.input.keyboard!.on(`keydown-${nombre}`, (e: KeyboardEvent) => !e.repeat && fn());
    // Enter, como en los menús, en la pausa y con la partida terminada
    tecla('ENTER', () => (this.pausa || this.conv.ended) && this.onAccion('sellar'));
    // Esc: en la pantalla de puntaje es "rechazar"; durante la partida, como P, pausa y sigue
    tecla('ESC', () => (this.pantalla && !this.pausa ? this.onAccion('rechazar') : this.alternarPausa()));
    tecla('P', () => this.alternarPausa());
    tecla('LEFT', () => this.pausa?.mover(-1));
    tecla('RIGHT', () => this.pausa?.mover(1));
    this.events.once('shutdown', () => {
      this.bajas.forEach((baja) => baja());
      this.pausa = undefined;
      this.lineas = []; // la voz que se corte ahora ya no tiene a quién actualizar
      this.conv.detener();
    });

    this.conv = new Conversation(
      {
        speak: (who, text, final, revela) => this.onSpeak(who, text, final, revela),
        thinking: (who) => this.onThinking(who),
        voz: (rol, text) => this.onVoz(rol, text),
        planilla: (text, status) => this.onPlanilla(text, status),
        tramo: (i) => this.onTramo(i),
        toast: (msg, tono) => this.showToast(msg, tono),
        fx: (n: Sfx) => sfx(n),
        end: (r) => this.showEnd(r),
      },
      esc,
    );
    // en el primer cuadro y no acá: al volver a entrar, el reloj de la escena todavía marca la visita anterior
    this.events.once('update', () => this.conv.newGame());
  }

  // --- pausa -------------------------------------------------------------

  /** @param pedida false cuando se pausa sola porque se cortó el celular */
  private pausar(pedida: boolean) {
    if (this.pausa) return;
    this.conv.pausar();
    cancelar(); // también la narración del final
    this.tweens.pauseAll();
    this.pausa = new PantallaPausa(this, this.inp, pedida, (e) => this.salirDePausa(e));
  }

  private salirDePausa(e: Eleccion) {
    if (e === 'menu') return void this.scene.start('menu', {});
    this.pausa?.destroy();
    this.pausa = undefined;
    this.tweens.resumeAll();
    this.ignorarHasta = performance.now() + TRAS_PAUSA_MS;
    // el consejo espera: primero se repite la línea que la pausa cortó
    this.hintAcc = -0.4;
    this.pour.rearmar(); // un celular que quedó inclinado eligiendo no sirve ni derrama
    // las flechas que eligieron la opción no tienen que cambiar también una letra de las iniciales
    for (const k of [this.keys.LEFT, this.keys.RIGHT]) Phaser.Input.Keyboard.JustDown(k);
    this.inp.calibrate();
    this.finCelu?.();
    this.conv.seguir();
  }

  /** P, Esc o el botón PAUSA del celular. Con la partida terminada no hay nada que pausar. */
  private alternarPausa() {
    if (this.pausa) this.salirDePausa('seguir');
    else if (!this.conv.ended) {
      sfx('paso');
      this.pausar(true);
    }
  }

  private onConexion(conectado: boolean) {
    if (this.pausa) this.pausa.conexion(conectado);
    else if (!conectado) this.pausar(false);
    // volvió mientras se seguía con teclado: un momento para acomodarlo
    else this.pour.rearmar();
  }

  // --- eventos de la conversación ---------------------------------------

  private onTramo(i: number) {
    this.overlay?.destroy();
    this.overlay = undefined;
    this.pantalla?.destroy();
    this.pantalla = undefined;
    this.finStats = undefined;
    this.finCelu = undefined;
    this.tramoT = 0;
    const { casos, textos } = this.esc;
    const c = casos[i];
    const tramo = textos.tramo.toUpperCase();
    this.tituloT.setText(`${tramo} ${i + 1}/${casos.length} · ${c.titulo.toUpperCase()}`);
    this.pedidoT.setText(`OBJETIVO: ${c.pedido}`);
    this.clearLines();
    this.showBanner(`${tramo} ${i + 1}\n${c.titulo}`);
    sfx('paso');
  }

  private clearLines() {
    this.lineas.forEach((l) => l.obj.destroy());
    this.lineas = [];
  }

  private personaje(who: Quien) {
    return who === 'gerardo' ? this.esc.sabio : this.esc.pasante;
  }

  private nuevaLinea(who: Quien): Linea {
    const size = Math.round(Math.max(22, Math.min(30, this.H * 0.04)) * this.k);
    const obj = this.add
      .text(20, 0, '', { fontFamily: FONT, fontSize: `${size}px`, color: this.personaje(who).color, wordWrap: { width: this.W - 40 }, lineSpacing: 2 })
      .setDepth(6);
    this.lineas.forEach((o) => (o.shown = Infinity)); // lo anterior queda completo
    const l: Linea = { who, text: '', final: false, revela: false, shown: 0, obj };
    this.lineas.push(l);
    return l;
  }

  private onThinking(who: Quien) {
    const l = this.nuevaLinea(who);
    l.text = '…';
    l.shown = Infinity;
    this.refreshLines();
  }

  private onSpeak(who: Quien, text: string, final: boolean, revela = false) {
    let l = this.lineas[this.lineas.length - 1];
    if (!l || l.final || l.who !== who) l = this.nuevaLinea(who);
    l.text = text || '…';
    l.final = final;
    l.revela = revela;
    if (l.shown === Infinity && l.text !== '…') l.shown = 0; // la línea pasó de "…" a texto real
    this.refreshLines();
  }

  /** Dice una línea en voz alta. Si es la última del diálogo, el texto y la boca la siguen. */
  private onVoz(rol: Rol, text: string): Promise<void> {
    if (!vozLista()) return Promise.resolve();
    const ultima = this.lineas[this.lineas.length - 1];
    const l = ultima?.who === rol && ultima.text === text ? ultima : undefined;
    const habla: Habla = { pedido: this.time.now, desde: 0, palabra: -Infinity, hasta: 0 };
    if (l) l.habla = habla;
    const arranca = () => void (habla.desde ||= this.time.now);
    const palabra = (i: number) => {
      arranca();
      habla.palabra = this.time.now;
      const largo = text.slice(i).search(/\s/);
      habla.hasta = largo < 0 ? text.length : i + largo;
    };
    return hablar(text, rol, palabra, arranca).then(() => {
      if (!l || l.habla !== habla) return;
      l.habla = undefined;
      // si llegó a sonar, la línea queda completa; si la voz falló, sigue la máquina de escribir
      if (habla.desde && this.lineas.includes(l)) {
        l.shown = l.text.length;
        this.refreshLines();
      }
    });
  }

  /** Apila las líneas desde abajo; las que no entran se ocultan. Las viejas se atenúan. */
  private refreshLines() {
    let y = this.H - 10;
    const top = this.dlgY + 14 + this.pedidoT.height;
    for (let i = this.lineas.length - 1; i >= 0; i--) {
      const l = this.lineas[i];
      const completa = l.shown >= l.text.length;
      const visible = completa ? l.text : l.text.slice(0, Math.floor(l.shown));
      l.obj.setText(`${this.personaje(l.who).nombre.toUpperCase()}: ${visible}${completa && l.final && l.revela ? '  ★' : ''}`);
      y -= l.obj.height + 4;
      const fits = y >= top;
      l.obj.setPosition(20, y).setVisible(fits).setAlpha(i === this.lineas.length - 1 ? 1 : 0.55);
    }
  }

  private onPlanilla(text: string | null, status: 'pendiente' | 'ok' | 'mal') {
    if (!text) {
      this.card.setVisible(false);
      return;
    }
    const w = Math.min(520, this.W * 0.7);
    const color = { pendiente: 0xf2efe2, ok: 0xb9e0a5, mal: 0xf0b0a0 }[status];
    const { textos, sabio, pasante } = this.esc;
    this.cardHead.setText(sinTildes(`${textos.planilla} · ${pasante.nombre.toUpperCase()} ANOTÓ`));
    this.cardDato.setText(text);
    this.cardKeys.setText(
      status === 'pendiente'
        ? fijos().planilla(sabio.nombre)
        : status === 'ok'
          ? `${textos.sellado} ✔`
          : `${textos.rechazado} ✘`,
    );
    this.cardHead.setPosition(0, 14);
    this.cardDato.setPosition(0, 14 + this.cardHead.height + 10);
    this.cardKeys.setPosition(0, this.cardDato.y + this.cardDato.height + 12);
    const h = this.cardKeys.y + this.cardKeys.height + 16;
    this.cardBg.clear().fillStyle(0x000000, 0.35).fillRect(-w / 2 + 6, 6, w, h).fillStyle(color).fillRect(-w / 2, 0, w, h).lineStyle(4, 0x1b1a2e).strokeRect(-w / 2, 0, w, h);
    this.card.setVisible(true);
  }

  private showToast(msg: string, tono: Tono = 'info') {
    this.toastT.setText(msg).setColor(TONO_COLOR[tono]).setAlpha(1);
    this.tweens.killTweensOf(this.toastT);
    this.tweens.add({ targets: this.toastT, alpha: 0, delay: 2400 + msg.length * 45, duration: 500 });
    if (tono !== 'info') phone.buzz(tono === 'warn' ? 120 : 50);
  }

  private showBanner(msg: string) {
    this.bannerT.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.bannerT);
    this.tweens.add({ targets: this.bannerT, alpha: 0, delay: 1700, duration: 500 });
  }

  private onAccion(a: Accion) {
    if (this.pausa) return this.pausa.accion(a);
    if (performance.now() < this.ignorarHasta) return;
    if (this.pantalla) {
      this.pantalla.accion(a);
      return;
    }
    if (this.conv.ended && a !== 'sellar') return;
    if (this.conv.ended && this.finStats) {
      if (this.time.now - this.finAt < 1200) return; // evita que el último golpe salte la pantalla del final
      sfx('sellar');
      this.cameras.main.shake(110, 0.006);
      this.overlay?.destroy();
      this.overlay = undefined;
      this.pantalla = new PantallaPuntaje(this, this.finStats, calcularPuntaje(this.finStats), (salida) => {
        sfx(salida === 'otra' ? 'sellar' : 'rechazar');
        this.finCelu = undefined;
        if (salida === 'otra') this.conv.newGame();
        else this.scene.start('menu', {});
      });
      return;
    }
    if (this.conv.bloqueado && (a === 'mate' || a === 'papelito')) return;
    phone.did(etiquetaAccion(a));
    phone.buzz(a === 'sellar' ? 80 : 40);
    if (a === 'sellar' && this.conv.awaitingDecision) {
      sfx('sellar');
      this.cameras.main.shake(110, 0.006);
    }
    this.conv.accion(a);
  }

  private showEnd(r: FinalId) {
    const { finales, textos, sabio, casos } = this.esc;
    const fin = finales[r];
    this.finStats = this.conv.stats(r);
    this.finAt = this.time.now;
    const { W, H } = this;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.82);
    const t2 = this.add.text(W / 2, H * 0.5, fin.texto, { fontFamily: FONT, fontSize: `${Math.round(Math.max(24, Math.min(36, W * 0.03)))}px`, color: COL.cream, align: 'center', wordWrap: { width: W * 0.75 }, lineSpacing: 8 }).setOrigin(0.5);
    fitText(t2, W * 0.78, H * 0.3, Math.max(24, Math.min(36, W * 0.03)), 16);
    const puntaje = calcularPuntaje(this.finStats);
    const stats = `${textos.tramos}: ${this.finStats.tramos}/${casos.length}  ·  Relación con ${sabio.nombre}: ${this.finStats.relacion}/100  ·  Puntaje: ${puntaje}`;
    const t3 = this.add.text(W / 2, H * 0.72, stats, { fontFamily: FONT, fontSize: '24px', color: COL.dim, wordWrap: { width: W * 0.9 }, align: 'center' }).setOrigin(0.5);
    const t4 = this.add.text(W / 2, H * 0.84, fijos().anotar, { fontFamily: FONT, fontSize: '24px', color: COL.amber }).setOrigin(0.5);
    this.overlay = this.add.container(0, 0, [dim, t2, t3, t4, this.estampar(fin.titulo.toUpperCase(), fin.color, W / 2, H * 0.22)]).setDepth(20);
    this.finCelu = () => {
      // desde la pantalla de puntaje el texto del celular lo pone el bucle
      if (!this.pantalla) phone.say(fin.titulo.toUpperCase(), 'Golpeá hacia abajo para anotar tu puntaje', r === 'bueno' || r === 'justo' ? 'ok' : 'warn');
    };
    this.finCelu();
    // en modo chicos el final también se narra: el chico no tiene por qué leerlo
    if (modoChicos()) void hablar(`${fin.titulo}. ${fin.texto}`, 'narrador');
  }

  /** El título del final cae como un sello sobre el expediente. */
  private estampar(titulo: string, color: string, x: number, y: number): Phaser.GameObjects.Container {
    const texto = this.add
      .text(0, 0, titulo, { fontFamily: FONT_TITLE, color, align: 'center' })
      .setOrigin(0.5);
    fitWidth(texto, this.W * 0.72, Math.max(18, Math.min(this.W * 0.038, this.H * 0.07)), 12);
    const w = texto.width + 52;
    const h = texto.height + 34;
    const tinta = Phaser.Display.Color.HexStringToColor(color).color;
    const marco = this.add
      .graphics()
      .lineStyle(7, tinta)
      .strokeRect(-w / 2, -h / 2, w, h)
      .lineStyle(2, tinta)
      .strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
    const sello = this.add.container(x, y, [marco, texto]).setAngle(-5).setScale(2.6).setAlpha(0);
    this.tweens.add({
      targets: sello,
      scale: 1,
      alpha: 1,
      delay: 500,
      duration: 170,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        sfx('sellar');
        this.cameras.main.shake(160, 0.01);
      },
    });
    return sello;
  }

  // --- consejo del momento ---------------------------------------------

  private consejo(): { texto: string; celu: string; sub: string; tono: Tono } {
    const c = this.conv;
    const { recurso, casos } = this.esc;
    const sabio = this.esc.sabio.nombre;
    const pasante = this.esc.pasante.nombre;
    const f = fijos();
    // en modo chicos los consejos de la historia vienen en versión simple (Escenario.simple)
    const simple = modoChicos() ? this.esc.simple : undefined;
    if (c.awaitingDecision)
      return { texto: f.decidir(pasante, sabio), celu: 'SELLÁ O RECHAZÁ', sub: 'Golpe ↓ sella · sacudir rechaza', tono: 'warn' };
    if (c.patience < 35 && c.cebadas > 0) return { texto: simple?.recursoConsejo ?? recurso.consejo, celu: recurso.celu, sub: 'Inclinalo de costado, suave', tono: 'warn' };
    if (c.claridad < CLARIDAD_OK && c.papelitos > 0) return { texto: f.perdido(pasante), celu: 'PAPELITO', sub: 'Empujalo hacia adelante', tono: 'info' };
    if (this.tramoT < 14) return { texto: simple?.consejos[c.tramo] ?? casos[c.tramo].consejo, celu: 'ESCUCHÁ', sub: 'Mirá la pantalla', tono: 'info' };
    return { texto: f.escuchar(sabio, pasante), celu: 'ESCUCHÁ', sub: 'Mirá la pantalla', tono: 'info' };
  }

  // --- bucle -------------------------------------------------------------

  update(_t: number, dtMs: number) {
    if (this.pausa) return this.pausa.update(dtMs);
    const dt = dtMs / 1000;
    const inp = this.inp;
    const c = this.conv;
    this.tramoT += dt;
    tiltFromKeys(inp, this.keys, dt);

    if (this.pantalla) {
      const flecha = !inp.connected ? 0 : Phaser.Input.Keyboard.JustDown(this.keys.RIGHT) ? 1 : Phaser.Input.Keyboard.JustDown(this.keys.LEFT) ? -1 : 0;
      this.pantalla.update(inp.roll, dt, flecha);
      const m = this.pantalla.celu();
      phone.say(m.titulo, m.sub, 'info');
    }

    if (!c.ended && !c.bloqueado) {
      const ev = this.pour.update(inp.roll, dt);
      if (ev === 'pour') this.onAccion('mate');
      else if (ev === 'spill') {
        c.derramar();
        this.spillFx();
      }
    } else {
      this.pour.update(0, dt);
    }
    if (this.estabaBloqueado && !c.bloqueado) this.pour.rearmar();
    this.estabaBloqueado = c.bloqueado;
    c.tick(dt);

    // escritura de la última línea: sigue a la voz palabra por palabra o va a velocidad de lectura
    const ahora = this.time.now;
    const ultima = this.lineas[this.lineas.length - 1];
    const habla = ultima?.habla;
    const escribiendo = !!ultima && ultima.text !== '…' && ultima.shown < ultima.text.length;
    if (escribiendo) {
      let tope = ultima.text.length;
      let cps = CPS;
      if (habla && ahora - habla.palabra < SIN_PALABRAS) {
        tope = habla.hasta;
        cps = CPS * 2;
      } else if (habla && ahora < (habla.desde ? habla.desde + ESPERA_PALABRA : habla.pedido + ESPERA_VOZ)) {
        tope = 0; // la voz todavía no arrancó, o falta ver si avisa las palabras
      }
      const antes = Math.floor(ultima.shown);
      ultima.shown = Math.max(ultima.shown, Math.min(tope, ultima.shown + cps * dt));
      if (Math.floor(ultima.shown) !== antes) {
        this.refreshLines();
        if (!vozLista() && ahora - this.lastTalkSfx > 70) {
          this.lastTalkSfx = ahora;
          sfx('hablar');
        }
      }
    }
    // la boca se abre con cada palabra; si la voz no las avisa (o no hay voz), aletea
    const aleteo = Math.floor(ahora / 120) % 2 === 0;
    const hablando = (q: Quien) => {
      if (ultima?.who !== q) return false;
      if (!habla) return escribiendo && aleteo;
      if (ahora - habla.palabra < SIN_PALABRAS) return ahora - habla.palabra < BOCA_ABIERTA;
      return habla.desde > 0 && aleteo;
    };
    // personajes: expresión según el estado de juego
    const eG: Estado = { animo: c.patience < 30 ? 1 : c.mate > 0 ? 2 : 0, boca: hablando('gerardo') ? 1 : 0 };
    const eT: Estado = { animo: c.claridad < CLARIDAD_OK ? 1 : 0, boca: hablando('tomas') ? 1 : 0 };
    this.gerardoImg.setTexture(personaKey(this.esc.id, 'gerardo', eG));
    this.tomasImg.setTexture(personaKey(this.esc.id, 'tomas', eT));

    this.mateImg.setAngle(Phaser.Math.Clamp(inp.roll, -80, 80));
    this.drawHud();
    this.drawFx();

    this.hintAcc += dt;
    if (this.hintAcc > 0.2) {
      this.hintAcc = 0;
      const h = this.consejo();
      if (this.hintT.text !== h.texto) {
        this.hintT.setText(h.texto);
        fitText(this.hintT, this.W - 24, this.hintH - 6, Math.max(20, Math.min(26, this.W * 0.024)) * this.k, 14);
      }
      // en modo chicos el narrador lee el consejo cuando cambia. Si justo suena una línea de diálogo, se reintenta
      // en el próximo cuadro; la decisión no se repite porque ya la dice el narrador de la planilla
      if (modoChicos() && h.texto !== this.narrado && !c.ended && !c.awaitingDecision && !algoSuena()) {
        this.narrado = h.texto;
        void hablar(h.texto, 'narrador');
      }
      if (!c.ended) phone.say(h.celu, h.sub, h.tono);
    }
    this.statusT.setText(c.etiquetaModo);
    const hh = Math.floor(c.hora() / 60);
    const mm = Math.floor(c.hora() % 60);
    this.relojT.setText(`${hh}:${String(mm).padStart(2, '0')}`).setColor(c.hora() > RELOJ.cierreMin - 15 ? COL.red : COL.amber);
  }

  private drawHud() {
    const g = this.hud.clear();
    const { W, conv: c } = this;
    const small = Math.max(18, Math.min(24, W * 0.022));
    const bw = Math.min(280, W * 0.3);
    const by = 6 + small + 4;
    const bar = (x: number, value: number, colorFn: (v: number) => number) => {
      g.fillStyle(0x000000, 0.6).fillRect(x, by, bw, 20);
      g.fillStyle(colorFn(value)).fillRect(x + 2, by + 2, (bw - 4) * (value / 100), 16);
      g.lineStyle(2, 0x3b3a5c).strokeRect(x, by, bw, 20);
    };
    bar(16, c.claridad, (v) => (v > 55 ? 0x6aa84f : v > 35 ? 0xe0a030 : 0xc2452d));
    bar(W - 16 - bw, c.patience, (v) => (v > 50 ? 0x6aa84f : v > 25 ? 0xe0a030 : 0xc2452d));

    // papelitos: lado de Tomás, a la derecha de su etiqueta
    const maxPap = c.maxPapelitos;
    const px0 = 16 + this.papLabel.width + 14;
    for (let i = 0; i < maxPap; i++) {
      const x = px0 + i * 24;
      g.fillStyle(i < c.papelitos ? 0xf2efe2 : 0x3b3a5c).fillRect(x, 60, 16, 20);
      if (i < c.papelitos) g.fillStyle(0x6b6a80).fillRect(x + 2, 64, 12, 2).fillRect(x + 2, 69, 9, 2);
    }

    // mate: lado del sabio, a la izquierda de su etiqueta
    const maxCeb = c.maxCebadas;
    const { color, pajita } = this.esc.recurso;
    const mx0 = W - 16 - this.mateLabel.width - 14 - maxCeb * 26;
    for (let i = 0; i < maxCeb; i++) {
      const x = mx0 + i * 26;
      g.fillStyle(i < c.cebadas ? color : 0x3b3a5c).fillCircle(x + 9, 70, 9);
      if (pajita !== undefined) g.fillStyle(i < c.cebadas ? pajita : 0x3b3a5c).fillRect(x + 11, 56, 2, 10);
    }
    if (c.mate > 0) {
      const w = Math.min(60, (c.mate / 25) * 60);
      g.fillStyle(0x6aa84f).fillRect(mx0 - 4 - w, 64, w, 8);
    }
  }

  private drawFx() {
    const g = this.fx.clear();
    const { s, sx, sy } = this;
    dibujarAgujas(g, sx, sy, s, this.conv.hora());

    // anillo de "sirviendo"
    if (this.pour.progress > 0) {
      g.lineStyle(Math.max(3, s * 1.5), 0x6aa84f);
      g.beginPath();
      g.arc(this.mateImg.x, this.mateImg.y - 14 * s, 26 * s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.pour.progress, false);
      g.strokePath();
    }
    if (this.pour.spilling) {
      g.lineStyle(Math.max(3, s * 1.5), 0xc2452d);
      g.strokeCircle(this.mateImg.x, this.mateImg.y - 14 * s, 26 * s);
    }
  }

  private spillFx() {
    for (let i = 0; i < 8; i++) {
      const dir = Math.sign(this.inp.roll) || 1;
      const r = this.add.rectangle(this.mateImg.x + dir * 20 * this.s, this.mateImg.y - 20 * this.s, 6, 6, this.esc.recurso.color).setDepth(6);
      this.tweens.add({
        targets: r, x: r.x + dir * (20 + Math.random() * 40) * this.s * 0.5, y: r.y + (30 + Math.random() * 30) * this.s * 0.5,
        alpha: 0, duration: 600 + Math.random() * 300, onComplete: () => r.destroy(),
      });
    }
  }
}
