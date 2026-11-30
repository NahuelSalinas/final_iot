import { streamDialogue, type Control } from '../shared/dialogue';
import type { Accion } from '../shared/protocol';
import type { Stats } from '../shared/score';
import type { FinalId } from '../shared/score';
import type { Escenario } from './escenarios';
import { MARCAS, MotorGuion } from './guion';
import { RELOJ } from './reloj';
import type { Sfx } from './audio';
import { modoChicos } from './ajustes';
import { fijos } from './textos';
import { cancelar, type Rol } from './voz';

export type Quien = 'gerardo' | 'tomas';
export type Tono = 'info' | 'ok' | 'warn';

export interface Hooks {
  /** `final` es false mientras el texto llega en streaming. `revela` marca la línea donde Gerardo dijo el dato. */
  speak(who: Quien, text: string, final: boolean, revela?: boolean): void;
  thinking(who: Quien): void;
  /** Dice el texto en voz alta; se cumple al terminar de sonar (enseguida si no hay voz). */
  voz(rol: Rol, text: string): Promise<void>;
  planilla(text: string | null, status: 'pendiente' | 'ok' | 'mal'): void;
  tramo(i: number): void;
  toast(msg: string, tono?: Tono): void;
  fx(name: Sfx): void;
  end(r: FinalId): void;
}

// Balance. Se concentra acá para poder afinar la dificultad en un solo lugar.
const BUSY_DECAY = 0.4; // mientras se espera al LLM la paciencia baja más lento
const READING_DECAY = 0.5; // y también mientras se lee: no se castiga leer
const MATE_SECS = 25;
const MATE_PATIENCE = 12;
const PAPELITO_COST = 3;
const SELLO_MAL_COST = 15;
const RECHAZO_MAL_COST = 10;
const SPILL_COST = 5;
const PAUSA_MS = 100; // cada cuánto se mira si terminó la pausa
const MEMORIA = 7; // líneas de charla que se le pasan al LLM (tope del servidor: 8)
const ERROR_DECAY = 0.3; // después de cada anotación Tomás se equivoca menos
/** Los diálogos escritos son el modo principal; el LLM (Groq) queda como opción con ?llm=1. */
// Modo chicos: la paciencia baja más lento, hay un poco más de yerba y papelitos, y las penalidades son la mitad.
const CHICOS_DECAY = 0.6;
const CHICOS_CEBADAS = 2;
const CHICOS_PAPELITOS = 1;
const CHICOS_PENALIDAD = 0.5;
const LLM_PEDIDO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('llm') === '1';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Decision = 'sellar' | 'rechazar';

/**
 * Motor de la conversación. Decide de quién es el turno, qué estado se le pasa al guion (o al LLM)
 * y qué pasa con la respuesta. Las reglas viven acá; las palabras y los nombres, en el escenario.
 */
export class Conversation {
  tramo = 0;
  patience = 70;
  claridad = 35;
  relacion = 50;
  cebadas = 3;
  papelitos = 3;
  mate = 0; // segundos restantes del efecto
  elapsed = 0; // segundos de juego (alimenta el reloj de la pared)
  /** true: diálogos escritos. false: LLM (solo con ?llm=1; si el LLM falla, vuelve al guion). */
  usandoGuion: boolean;
  ended = false;
  busy = false;
  reading = false;
  awaitingDecision = false;
  /** En pausa no corre nada: ni reloj, ni paciencia, ni turnos, ni voz. */
  pausada = false;
  /** cuántas pausas hubo: sirve para saber si una pausa cortó la voz de una línea */
  private pausas = 0;
  /** La planilla está sobre la mesa (decidiendo, verificando o mostrando el resultado): no se cebe mate ni se pasan papelitos. */
  planillaAbierta = false;
  /** Modo chicos de esta partida (se toma al empezarla: el ajuste no cambia a mitad de juego). */
  private chicos = false;
  /** Apertura de la primera conversación: los gestos que lleguen todavía son ruido (celular recién conectado, restos del menú). */
  arrancando = false;
  /** Contadores de la partida completa (no se reinician entre ventanillas). */
  completados = 0;
  private cont = { sellosMal: 0, rechazosOk: 0, rechazosMal: 0, mates: 0, derrames: 0, papelitos: 0 };

  private papelito: string | null = null;
  private pistaIdx = 0;
  private history: { who: Quien | 'ciudadano'; text: string }[] = [];
  private pendingAnota: string | null = null;
  private decide?: (d: Decision) => void;
  private errarChance = 0;
  private errarProx = false;
  private runId = 0;
  private guion: MotorGuion;
  /** Se pidió el LLM y la historia es una que api/ conoce. */
  private llm: boolean;

  constructor(
    private h: Hooks,
    private esc: Escenario,
  ) {
    this.guion = new MotorGuion(esc.guion);
    this.llm = LLM_PEDIDO && !!esc.llm;
    this.usandoGuion = !this.llm;
  }

  /** Etiqueta del modo de diálogo para el HUD: vacía con el guion, que es lo normal. */
  get etiquetaModo() {
    if (!this.llm) return '';
    return this.usandoGuion ? '[LLM caído: guion]' : '[LLM]';
  }

  /** Tope de cebadas y papelitos del tramo actual (para dibujar los contadores). */
  get maxCebadas() {
    return this.esc.casos[this.tramo].dif.cebadas + (this.chicos ? CHICOS_CEBADAS : 0);
  }

  get maxPapelitos() {
    return this.esc.casos[this.tramo].dif.papelitos + (this.chicos ? CHICOS_PAPELITOS : 0);
  }

  get bloqueado() {
    return this.awaitingDecision || this.planillaAbierta || this.arrancando;
  }

  /** Minutos del día en el reloj de la pared. */
  hora(): number {
    return RELOJ.inicioMin + (this.elapsed * (RELOJ.cierreMin - RELOJ.inicioMin)) / RELOJ.segundosReales;
  }

  newGame() {
    this.elapsed = 0;
    this.relacion = 50;
    this.completados = 0;
    this.cont = { sellosMal: 0, rechazosOk: 0, rechazosMal: 0, mates: 0, derrames: 0, papelitos: 0 };
    this.usandoGuion = !this.llm;
    this.chicos = modoChicos();
    this.guion.nuevaPartida();
    this.arrancando = true;
    this.start(0);
  }

  start(tramo: number) {
    cancelar();
    this.runId++;
    this.ended = false;
    this.tramo = tramo;
    const c = this.esc.casos[tramo];
    this.patience = c.animoInicial;
    this.claridad = c.claridadInicial;
    this.cebadas = this.maxCebadas;
    this.papelitos = this.maxPapelitos;
    this.mate = 0;
    this.papelito = null;
    this.pistaIdx = 0;
    this.pendingAnota = null;
    this.awaitingDecision = false;
    this.planillaAbierta = false;
    this.errarChance = c.dif.errorProb;
    this.errarProx = Math.random() < this.errarChance;
    this.history = [];
    this.busy = false;
    this.h.planilla(null, 'pendiente');
    void this.loop(this.runId);
  }

  addPatience(d: number) {
    if (this.ended) return;
    this.patience = clamp(this.patience + d, 0, 100);
    if (this.patience <= 0) this.finish('persiana');
  }

  addRelacion(d: number) {
    this.relacion = clamp(this.relacion + d, 0, 100);
  }

  /** El jugador terminó de servir el mate. */
  servirMate() {
    if (this.ended || this.pausada) return;
    if (this.cebadas <= 0) {
      this.h.toast(this.esc.recurso.toasts.sinStock, 'warn');
      return;
    }
    this.cebadas--;
    this.cont.mates++;
    this.mate = MATE_SECS;
    this.addPatience(MATE_PATIENCE);
    this.addRelacion(4);
    this.history.push({ who: 'ciudadano', text: MARCAS.mate });
    this.h.fx('mate');
    this.h.toast(this.esc.recurso.toasts.servido, 'ok');
  }

  /** Se derramó: castigo y se pierde la cebada. */
  derramar() {
    if (this.ended || this.pausada) return;
    this.h.fx('derrame');
    this.cont.derrames++;
    this.addPatience(-SPILL_COST);
    this.addRelacion(-4);
    this.cebadas = Math.max(0, this.cebadas - 1);
    this.history.push({ who: 'ciudadano', text: MARCAS.derrame });
    this.h.toast(this.esc.recurso.toasts.derramado, 'warn');
  }

  /** Corta la partida al salir de la ventanilla: nada de lo que quede pendiente puede tocar la escena. */
  detener() {
    this.ended = true;
    this.pausada = false;
    this.runId++;
    this.decide?.('rechazar');
    this.decide = undefined;
    cancelar();
  }

  /** Frena la partida donde está y calla la voz (la línea cortada se repite al seguir). */
  pausar() {
    this.pausas++;
    this.pausada = true;
    cancelar();
  }

  seguir() {
    this.pausada = false;
  }

  /** Reacciones locales a las acciones: no esperan al LLM. */
  accion(a: Accion) {
    if (this.ended || this.pausada) return;
    // con el formulario sobre la mesa sólo se sella o se rechaza: nada de mates ni papelitos de fondo
    if (this.bloqueado && (a === 'mate' || a === 'papelito')) return;
    if (a === 'mate') return this.servirMate();

    if (a === 'sellar' || a === 'rechazar') {
      if (this.decide) this.decide(a);
      else this.h.toast(a === 'sellar' ? 'Todavía no hay nada para sellar' : 'Todavía no hay nada para rechazar', 'warn');
      return;
    }

    // papelito
    // en modo chicos puede haber un papelito más que pistas: se repite la última
    const pistas = this.esc.casos[this.tramo].pistas;
    const pista = pistas[Math.min(this.pistaIdx, pistas.length - 1)];
    if (this.papelitos <= 0 || !pista) {
      this.h.toast(fijos().sinPapelitos, 'warn');
      return;
    }
    this.papelitos--;
    this.cont.papelitos++;
    this.pistaIdx++;
    this.papelito = pista;
    this.claridad = clamp(this.claridad + 25, 0, 100);
    this.addPatience(-PAPELITO_COST);
    this.h.fx('papelito');
    this.h.toast(`Papelito para ${this.esc.pasante.nombre}: "${pista}"`, 'info');
  }

  tick(dt: number) {
    if (this.ended || this.pausada) return;
    this.elapsed += dt;
    this.mate = Math.max(0, this.mate - dt);
    const decay = this.esc.casos[this.tramo].dif.decay * (this.chicos ? CHICOS_DECAY : 1);
    this.addPatience(-decay * dt * (this.busy ? BUSY_DECAY : this.reading ? READING_DECAY : 1));
    if (this.hora() >= RELOJ.cierreMin) this.finish('cierre');
  }

  // --- bucle de turnos -------------------------------------------------

  private alive(id: number) {
    return !this.ended && id === this.runId;
  }

  private async loop(id: number) {
    const caso = this.esc.casos[this.tramo];
    this.h.tramo(this.tramo);
    this.say('tomas', caso.apertura);
    await this.leer('tomas', caso.apertura);
    if (id === this.runId) this.arrancando = false;

    while (this.alive(id)) {
      const g = await this.turn('gerardo', id);
      if (!this.alive(id)) return;
      await this.leer('gerardo', g);

      const t = await this.turn('tomas', id);
      if (!this.alive(id)) return;
      await this.leer('tomas', t);

      if (this.pendingAnota) {
        const anotado = this.pendingAnota;
        this.planillaAbierta = true;
        this.h.planilla(anotado, 'pendiente');
        this.h.fx('paso');
        const decision = new Promise<Decision>((r) => {
          this.awaitingDecision = true;
          this.decide = r;
        });
        // el narrador lee la planilla; se puede decidir sin esperar a que termine
        this.reading = true;
        void this.decir('narrador', `${this.esc.pasante.nombre} anotó: ${anotado}. ¿Sellás o rechazás?`, id).then(() => {
          if (this.alive(id)) this.reading = false;
        });
        const d = await decision;
        this.awaitingDecision = false;
        this.decide = undefined;
        if (!this.alive(id)) return;
        cancelar();

        const ok = await this.verificar(anotado);
        await this.libre();
        if (!this.alive(id)) return;
        if (d === 'sellar' && ok) return void (await this.avanzar(id, anotado));

        if (d === 'sellar') {
          // Sellaste algo mal anotado.
          this.h.fx('mal');
          this.h.planilla(anotado, 'mal');
          this.h.toast(fijos().sellarMal, 'warn');
          this.cont.sellosMal++;
          this.addPatience(-SELLO_MAL_COST * this.penalidad());
          this.addRelacion(-8);
          this.history.push({ who: 'ciudadano', text: MARCAS.selloMal });
        } else if (ok) {
          // Rechazaste algo que estaba bien.
          this.h.fx('mal');
          this.h.toast(fijos().estabaBien(this.esc.sabio.nombre), 'warn');
          this.cont.rechazosMal++;
          this.addPatience(-RECHAZO_MAL_COST * this.penalidad());
          this.addRelacion(-5);
          this.history.push({ who: 'ciudadano', text: MARCAS.rechazoMal });
        } else {
          // Rechazaste algo mal anotado: bien visto.
          this.h.fx('rechazar');
          this.h.toast(fijos().bienVisto(this.esc.pasante.nombre), 'ok');
          this.cont.rechazosOk++;
          this.addRelacion(3);
          this.claridad = clamp(this.claridad + 10, 0, 100);
          this.history.push({ who: 'ciudadano', text: MARCAS.rechazoOk });
        }
        this.pendingAnota = null;
        // La primera ventanilla enseña la mecánica: después del primer error, Tomás anota bien.
        this.errarChance = this.tramo === 0 ? 0 : this.errarChance * ERROR_DECAY;
        this.errarProx = Math.random() < this.errarChance;
        await this.espera(1400, id);
        if (!this.alive(id)) return;
        this.planillaAbierta = false;
        this.h.planilla(null, 'pendiente');
      }
    }
  }

  private penalidad() {
    return this.chicos ? CHICOS_PENALIDAD : 1;
  }

  private async avanzar(id: number, anotado: string) {
    this.h.planilla(anotado, 'ok');
    this.h.fx('ok');
    this.h.toast(`¡Dato correcto! ${this.esc.textos.superado}`, 'ok');
    this.completados++;
    this.addRelacion(2);
    await this.espera(1800, id);
    if (!this.alive(id)) return;
    if (this.tramo + 1 < this.esc.casos.length) this.start(this.tramo + 1);
    else this.finish(this.relacion >= 50 ? 'bueno' : 'justo');
  }

  /** Pausa para que la línea suene y se pueda leer: el turno siguiente espera a las dos cosas. */
  private async leer(who: Quien, text: string) {
    const id = this.runId;
    this.reading = true;
    await Promise.all([this.decir(who, text, id), this.espera(readTime(text), id)]);
    if (id === this.runId) this.reading = false;
  }

  /** Dice la línea entera: si una pausa la corta, la repite al seguir. */
  private async decir(rol: Rol, text: string, id: number) {
    for (;;) {
      await this.libre();
      if (!this.alive(id)) return;
      const antes = this.pausas;
      await this.h.voz(rol, text);
      if (antes === this.pausas) return;
    }
  }

  /** Se cumple enseguida si se está jugando; en pausa, al seguir (o al salir de la partida). */
  private async libre() {
    while (this.pausada) await sleep(PAUSA_MS);
  }

  /** Como sleep, pero el tiempo en pausa no cuenta. */
  private async espera(ms: number, id: number) {
    let antes = performance.now();
    for (let falta = ms; falta > 0 && id === this.runId; ) {
      await sleep(Math.min(falta, PAUSA_MS));
      const ahora = performance.now();
      if (!this.pausada) falta -= ahora - antes;
      antes = ahora;
    }
    await this.libre();
  }

  private say(who: Quien, text: string) {
    this.history.push({ who, text });
    this.h.speak(who, text, true);
  }

  private async turn(who: Quien, id: number): Promise<string> {
    // una partida vieja que esperaba su turno no puede dejar un "…" en la nueva
    if (!this.alive(id)) return '';
    this.busy = true;
    this.h.thinking(who);
    const body = {
      tramo: this.tramo,
      who,
      estado: {
        animo: Math.round(this.patience),
        claridad: this.claridad,
        relacion: Math.round(this.relacion),
        mate: this.mate > 0,
        papelito: this.papelito,
        errar: this.errarProx,
      },
      history: this.memoria(),
    };
    const onText = (t: string) => this.alive(id) && !this.pausada && this.h.speak(who, t, false);

    let res: { texto: string; control: Control };
    try {
      res = this.usandoGuion ? await this.guion.turno(body, onText) : await streamDialogue(body, onText);
    } catch {
      if (!this.alive(id)) return '';
      if (!this.usandoGuion) this.h.toast('No hay conexión con el LLM: se usan los diálogos escritos', 'warn');
      this.usandoGuion = true;
      res = await this.guion.turno(body, onText);
    }
    // una respuesta que llega en pausa espera: todavía no puede mover la paciencia ni aparecer
    await this.libre();
    if (!this.alive(id)) return '';
    this.busy = false;

    const { texto, control } = res;
    this.history.push({ who, text: texto });
    this.h.speak(who, texto, true, who === 'gerardo' && control.revela);
    if (who === 'gerardo') {
      this.addPatience(clamp(control.animo, -15, 10));
    } else {
      this.papelito = null;
      if (control.anota) this.pendingAnota = control.anota;
    }
    return texto;
  }

  /**
   * Lo que recuerda el LLM: la apertura del trámite (fija, para no perder el tema) y las últimas
   * líneas. Una charla más larga empuja a los modelos a repetirse y a arrastrar errores viejos.
   */
  private memoria() {
    const h = this.history;
    return h.length > MEMORIA ? [h[0], ...h.slice(-(MEMORIA - 1))] : h;
  }

  private async verificar(anotado: string): Promise<boolean> {
    if (this.usandoGuion) return this.guion.check(this.tramo, anotado);
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tramo: this.tramo, anotado }),
      });
      if (!r.ok) throw new Error(String(r.status));
      return ((await r.json()) as { correcto: boolean }).correcto;
    } catch {
      this.usandoGuion = true;
      return this.guion.check(this.tramo, anotado);
    }
  }

  /** Estadísticas de la partida para el puntaje. */
  stats(final: FinalId): Stats {
    return { final, tramos: this.completados, relacion: Math.round(this.relacion), segundos: Math.round(this.elapsed), ...this.cont };
  }

  private finish(r: FinalId) {
    if (this.ended) return;
    this.ended = true;
    this.pausada = false;
    cancelar();
    this.decide?.('rechazar');
    this.h.fx(r === 'bueno' || r === 'justo' ? 'ganar' : 'perder');
    this.h.end(r);
  }
}

/** Caracteres por segundo con que se escribe cada línea en pantalla. */
export const CPS = 34;

/** Lo que tarda en escribirse la línea más una pausa de lectura proporcional a su largo. */
function readTime(text: string): number {
  const escritura = (text.length / CPS) * 1000;
  const lectura = Math.max(2000, 1200 + text.length * 30);
  return escritura + lectura;
}
