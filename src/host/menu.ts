import Phaser from 'phaser';
import type { Accion } from '../shared/protocol';
import { cambiarAjuste, escenarioActual, leerAjustes } from './ajustes';
import { STAGE_H, STAGE_W } from './art';
import { sfx } from './audio';
import { ESCENARIOS } from './escenarios';
import type { InputState } from './input';
import { introVista } from './intro';
import { PasoInclinado, alRedimensionar, teclasDeMenu, type Flecha } from './navegacion';
import { Oficina } from './oficina';
import { phone } from './phone';
import { filaRanking, pedirRanking } from './puntaje';
import { COL, FONT, FONT_TITLE, fitText, fitWidth } from './ui';
import { hablar, hayVoces } from './voz';

type Pantalla = 'principal' | 'ajustes' | 'ranking';

interface Opcion {
  /** puede llevar un salto de línea para partirse prolijo en la tarjeta */
  titulo: string;
  /** estado actual, para las opciones que se cambian en el lugar */
  valor?: string;
  ayuda: string;
  elegir(): void;
}

interface Datos {
  pantalla?: Pantalla;
  sel?: number;
}

const TITULO: Record<Pantalla, string> = { principal: 'MENÚ', ajustes: 'AJUSTES', ranking: 'RANKING' };
/** Lo que se ignoran las acciones al cambiar de pantalla, para que el rebote de un gesto no elija solo. */
const ESPERA_MS = 400;

/**
 * Menú principal, ajustes y ranking. Se recorre inclinando el celular (sello elige, rechazo vuelve),
 * con el teclado o con el mouse.
 */
export class MenuScene extends Phaser.Scene {
  private inp!: InputState;
  private oficina!: Oficina;
  private capa?: Phaser.GameObjects.Container;
  private connT!: Phaser.GameObjects.Text;
  private paso = new PasoInclinado(0.7, 0.45);
  private pantalla: Pantalla = 'principal';
  private sel = 0;
  private desde = 0;
  private conectado = false;
  /** cambia con cada pantalla: descarta respuestas del ranking que llegan tarde */
  private pedido = 0;

  constructor() {
    super('menu');
  }

  create(datos: Datos = {}) {
    this.inp = this.registry.get('input') as InputState;
    this.capa = undefined;
    this.conectado = this.inp.connected;
    const { width: W, height: H } = this.scale;
    const u = this.escalaUI();

    const s = Math.max(1, Math.min(W / STAGE_W, H / STAGE_H));
    this.oficina = new Oficina(this, (W - STAGE_W * s) / 2, H - STAGE_H * s, s);
    this.add.rectangle(0, 0, W, H, 0x0d0c18, 0.78).setOrigin(0);

    const t = this.add
      .text(W / 2, H * 0.08, 'MESA DE ENTRADAS', { fontFamily: FONT_TITLE, color: COL.amber })
      .setOrigin(0.5)
      .setShadow(4, 4, '#000000', 0, true, true);
    fitWidth(t, W - 32, Math.min(44 * u, W * 0.045), 12);
    this.connT = this.add.text(W / 2, H - 14, '', { fontFamily: FONT, fontSize: `${Math.round(Math.max(16, 20 * u))}px`, color: COL.dim }).setOrigin(0.5, 1);

    teclasDeMenu(this, { mover: (d) => this.mover(d), accion: (a) => this.onAccion(a) });
    const baja = this.inp.onAccion((a) => this.onAccion(a));
    // V y S también cambian los ajustes (y HISTORIA se cambia en el lugar): la pantalla se tiene que enterar
    const repintar = () => this.pantalla === 'ajustes' && this.pintar();
    this.registry.events.on('changedata-ajustes', repintar);
    this.events.once('shutdown', () => {
      baja();
      this.registry.events.off('changedata-ajustes', repintar);
      this.pedido++;
    });
    alRedimensionar(this, (): Datos => ({ pantalla: this.pantalla, sel: this.sel }));

    this.ir(datos.pantalla ?? 'principal', datos.sel ?? 0);
  }

  private escalaUI() {
    return Phaser.Math.Clamp(Math.min(this.scale.width / 1280, this.scale.height / 720), 0.6, 1.8);
  }

  private opciones(): Opcion[] {
    if (this.pantalla === 'principal') {
      return [
        {
          titulo: 'JUGAR',
          ayuda: escenarioActual().textos.jugar,
          elegir: () => this.salir(() => this.scene.start(introVista(this.registry) ? 'desk' : 'intro', { modo: 'jugar' })),
        },
        {
          titulo: 'CÓMO SE\nJUEGA',
          ayuda: 'La capacitación: cada gesto se aprende haciéndolo.',
          elegir: () => this.salir(() => this.scene.start('intro', { modo: 'ayuda' })),
        },
        { titulo: 'AJUSTES', ayuda: 'Voces, sonido e historia.', elegir: () => this.ir('ajustes') },
        { titulo: 'RANKING', ayuda: 'Las mejores partidas.', elegir: () => this.ir('ranking') },
      ];
    }
    if (this.pantalla === 'ranking') return [];
    const a = leerAjustes();
    const historia = escenarioActual();
    const siNo = (v: boolean) => (v ? 'SÍ' : 'NO');
    const sinClic = !(navigator.userActivation?.hasBeenActive ?? true);
    const falta = sinClic ? ' Para escuchar, hacé un clic o apretá una tecla en la PC.' : '';
    return [
      {
        titulo: 'VOCES',
        valor: siNo(a.voces),
        ayuda: a.chicos
          ? 'Con modo chicos las voces quedan siempre activadas.'
          : (a.voces && !hayVoces() ? 'Este navegador no tiene voces en español.' : 'Los personajes leen en voz alta.') + falta,
        elegir: () => {
          if (a.chicos) return;
          cambiarAjuste('voces', !a.voces);
          void hablar('Voces activadas.', 'narrador'); // no suena si se acaban de apagar
        },
      },
      {
        titulo: 'SONIDO',
        valor: siNo(a.sonido),
        ayuda: `Efectos de sonido: sello, ${historia.recurso.nombre}, aciertos.` + falta,
        elegir: () => {
          cambiarAjuste('sonido', !a.sonido);
          sfx('ok');
        },
      },
      {
        titulo: 'HISTORIA',
        valor: historia.titulo,
        ayuda: historia.descripcion,
        // sellar pasa a la siguiente
        elegir: () => {
          cambiarAjuste('historia', ESCENARIOS[(ESCENARIOS.indexOf(historia) + 1) % ESCENARIOS.length].id);
        },
      },
      {
        titulo: 'MODO\nCHICOS',
        valor: siNo(a.chicos),
        ayuda: `Texto grande, voces fijas y frases simples. Sugerido: ${ESCENARIOS.find((e) => e.id === 'veterinaria')?.titulo ?? 'la historia para chicos'}.` + falta,
        elegir: () => {
          cambiarAjuste('chicos', !a.chicos);
          if (!a.chicos) void hablar('Modo chicos activado. Las voces quedan prendidas.', 'narrador');
        },
      },
      { titulo: 'VOLVER', ayuda: 'Al menú principal.', elegir: () => this.volver() },
    ];
  }

  private ir(pantalla: Pantalla, sel = 0) {
    this.pantalla = pantalla;
    this.sel = sel;
    this.desde = performance.now();
    this.pedido++;
    this.paso.rearmar();
    this.pintar();
  }

  private volver() {
    if (this.pantalla === 'principal') this.salir(() => this.scene.start('title', { desdeMenu: true }));
    else this.ir('principal', this.pantalla === 'ajustes' ? 2 : 3);
  }

  /** Cambia de escena una sola vez. */
  private salir(cambio: () => void) {
    this.desde = Infinity;
    cambio();
  }

  private mover(d: -1 | 1) {
    const n = this.opciones().length;
    if (!n || this.desde === Infinity) return;
    this.sel = (this.sel + d + n) % n;
    sfx('hablar');
    this.pintar();
  }

  private onAccion(a: Accion) {
    if (performance.now() - this.desde < ESPERA_MS) return;
    if (a === 'rechazar') {
      sfx('rechazar');
      phone.buzz(40);
      this.volver();
    } else if (a === 'sellar') {
      sfx('sellar');
      phone.buzz(60);
      if (this.pantalla === 'ranking') this.volver();
      else this.opciones()[this.sel].elegir();
    }
  }

  private pintar() {
    this.capa?.destroy();
    this.capa = this.add.container(0, 0);
    const { width: W, height: H } = this.scale;
    const u = this.escalaUI();
    const px = (n: number) => `${Math.round(n)}px`;
    const sub = this.add.text(W / 2, H * 0.19, TITULO[this.pantalla], { fontFamily: FONT, fontSize: px(36 * u), color: COL.cream }).setOrigin(0.5);
    const teclas = this.add.text(W / 2, H * 0.86, '', { fontFamily: FONT, color: COL.dim, align: 'center' }).setOrigin(0.5);
    this.capa.add([sub, teclas]);

    if (this.pantalla === 'ranking') {
      teclas.setText('SELLAR o RECHAZAR (T · R · Esc): volver');
      fitWidth(teclas, W - 24, Math.max(20, 24 * u), 12);
      this.pintarRanking();
      phone.say('RANKING', 'Sello o rechazo para volver', 'info');
      return;
    }
    teclas.setText('Inclinar el celular (o ←/→): elegir  ·  SELLAR (Enter): aceptar  ·  RECHAZAR (R / Esc): volver');
    fitWidth(teclas, W - 24, Math.max(20, 24 * u), 12);

    const opciones = this.opciones();
    const n = opciones.length;
    const hueco = Math.max(14, 28 * u);
    const margen = Math.max(24, 40 * u); // lugar para las flechas de las puntas
    const cw = Math.min(300 * u, (W - margen * 2 - hueco * (n - 1)) / n);
    const ch = Math.min(200 * u, H * 0.32);
    const y = H * 0.46;
    opciones.forEach((o, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * (cw + hueco);
      const activa = i === this.sel;
      const esc = activa ? 1.06 : 1;
      const fondo = this.add
        .rectangle(x, y, cw * esc, ch * esc, activa ? 0x2a2848 : 0x12111f, 0.97)
        .setStrokeStyle(activa ? 6 : 3, activa ? 0xe0a030 : 0x3b3a5c)
        .setInteractive({ useHandCursor: true });
      fondo.on('pointermove', () => {
        if (this.sel === i) return;
        this.sel = i;
        this.pintar();
      });
      fondo.on('pointerdown', () => {
        this.sel = i;
        this.onAccion('sellar');
      });
      const nombre = this.add
        .text(x, o.valor ? y - ch * 0.2 : y, o.titulo, { fontFamily: FONT, color: activa ? COL.amber : COL.cream, align: 'center' })
        .setOrigin(0.5);
      // la palabra más larga tiene que entrar entera
      const largo = Math.max(...o.titulo.split(/\s/).map((p) => p.length));
      fitText(nombre, cw - 16, ch * (o.valor ? 0.4 : 0.8), Math.min(52 * u, (cw - 16) / (largo * 0.52)), 12);
      this.capa!.add([fondo, nombre]);
      if (o.valor) {
        const valor = this.add
          .text(x, y + ch * 0.22, o.valor, { fontFamily: FONT, color: o.valor === 'NO' ? COL.dim : COL.greenLight, align: 'center' })
          .setOrigin(0.5);
        // "SÍ" y "NO" van grandes; el nombre de una historia se parte en renglones y se achica
        fitText(valor, cw - 16, ch * 0.46, Math.min(68 * u, cw * 0.4), 12);
        this.capa!.add(valor);
      }
      if (activa) {
        for (const lado of [-1, 1]) {
          const flecha = this.add
            .text(x + lado * ((cw * esc) / 2 + margen * 0.4), y, lado < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: px(Math.max(22, 32 * u)), color: COL.amber })
            .setOrigin(0.5);
          this.capa!.add(flecha);
        }
      }
    });

    const actual = opciones[this.sel];
    const ayuda = this.add
      .text(W / 2, y + ch / 2 + H * 0.1, actual.ayuda, { fontFamily: FONT, fontSize: px(Math.max(22, 32 * u)), color: COL.cream, align: 'center', wordWrap: { width: W * 0.8 } })
      .setOrigin(0.5);
    this.capa.add(ayuda);
    phone.say(`◀ ${actual.titulo.replace('\n', ' ')}${actual.valor ? `: ${actual.valor}` : ''} ▶`, 'Inclinar elige · sello acepta · rechazo vuelve', 'info');
  }

  private pintarRanking() {
    const { width: W, height: H } = this.scale;
    const u = this.escalaUI();
    const alto = H * 0.56;
    const y = H * 0.52;
    const fondo = this.add.rectangle(W / 2, y, Math.min(W - 24, 760 * u), alto, 0x12111f, 0.97).setStrokeStyle(3, 0x3b3a5c);
    const cuerpo = this.add
      .text(W / 2, y, 'Cargando…', { fontFamily: 'ui-monospace, Menlo, monospace', fontSize: `${Math.round(26 * u)}px`, color: COL.cream, lineSpacing: 6 })
      .setOrigin(0.5);
    this.capa!.add([fondo, cuerpo]);
    const pedido = this.pedido;
    const mostrar = (texto: string) => {
      if (pedido !== this.pedido || !cuerpo.active) return;
      cuerpo.setText(texto);
      let size = Math.round(26 * u);
      cuerpo.setFontSize(size);
      while ((cuerpo.height > alto - 24 || cuerpo.width > fondo.width - 24) && size > 10) cuerpo.setFontSize(--size);
    };
    void pedirRanking(10)
      .then((top) => mostrar(top.length ? top.map(filaRanking).join('\n') : 'Todavía no hay partidas. ¡Sé el primero!'))
      .catch(() => mostrar('Ranking no disponible por ahora.'));
  }

  update(_t: number, dtMs: number) {
    this.oficina.update(dtMs);
    this.connT.setText((this.registry.get('conn') as string | undefined) ?? '');
    const inp = this.inp;
    if (this.conectado && !inp.connected) {
      // se cortó el celular: el título tiene el QR para volver a entrar
      this.conectado = false;
      if (this.desde !== Infinity) this.salir(() => this.scene.start('title', {}));
      return;
    }
    if (!this.conectado && inp.connected) {
      this.conectado = true;
      this.paso.rearmar();
      this.pintar();
    }
    // sin celular las flechas mueven de a un paso (teclasDeMenu); la inclinación no cuenta
    const d: Flecha = inp.connected ? this.paso.update(inp.roll, dtMs / 1000) : ((inp.roll = 0), 0);
    if (d) this.mover(d);
  }
}
