import type { Control } from '../shared/dialogue';

// Motor de diálogos escritos. Devuelve lo mismo que el LLM (texto + bloque de control), pero eligiendo
// frases de un guion según el estado del juego. Es el modo por defecto; el LLM queda con ?llm=1.
// El motor no sabe nada de Nelly: el contenido vive en el escenario (src/host/escenarios/).

export type Nivel = 'alta' | 'media' | 'baja';

/** Todo lo que el guion necesita saber de una ventanilla. */
export interface VentanillaGuion {
  /** Dato secreto tal como lo dice el sabio (es lo que anota el pasante cuando no se equivoca). */
  dato: string;
  /** Variantes aceptadas al verificar la planilla (se normalizan: sin tildes, espacios ni signos). */
  aceptar: string[];
  /** Versiones equivocadas del dato, para cuando el pasante anota mal. Ninguna puede contener una variante aceptada. */
  errores: string[];
  /** Signos que sí cuentan al comparar (por ejemplo '/' en un topic): así "una barra de menos" es un error. */
  signos?: string;
  /** Paciencia mínima (0-100) para que el sabio suelte el dato. */
  animoMinimo: number;
  /** Si es true, con relación < 50 el mínimo sube 35 y el sabio responde en frío. */
  requiereRelacion?: boolean;
  /** Palabra que tiene que aparecer en la pregunta del pasante para que cuente como clara. */
  clave: string;
  /** Preguntas confundidas (no contienen la clave). */
  tomasVago: string[];
  /** Preguntas claras (contienen la clave). */
  tomasPreciso: string[];
  /** El pasante lee el papelito: `{papelito}` se reemplaza por la pista. Contienen la clave. */
  tomasPapelito: string[];
  /** El pasante confirma que anotó (sin repetir el dato). */
  tomasAnota: string[];
  /** Negativas del sabio ante preguntas vagas, según su paciencia: alta ≥ 60, media ≥ 30, baja < 30. */
  gerardoNo: Record<Nivel, string[]>;
  /** El sabio dice el dato (cada frase lo contiene). Si hay `giro`, se usan solo con relación < 50 (versión fría). */
  gerardoSi: string[];
  /** Giro narrativo: con relación ≥ 50 el sabio cuenta algo en varias líneas antes del dato. */
  giro?: {
    /** Líneas del sabio en orden; la última contiene el dato. */
    lineas: string[];
    /** Lo que intercala el pasante entre línea y línea: una bolsa por hueco (tomas[0] va después de lineas[0]). */
    tomas: string[][];
  };
}

/** Reacciones comunes a todas las ventanillas. */
export interface Reacciones {
  mate: string[];
  derrame: string[];
  rechazoOk: string[];
  selloMal: string[];
  rechazoMal: string[];
  /** Repetir el dato después de una decisión: `{dato}` se reemplaza. */
  repite: string[];
  /** Pregunta clara pero el sabio no tiene paciencia suficiente (pista: el mate). */
  faltaAnimo: string[];
  /** Pregunta clara, pero en una ventanilla con `requiereRelacion` la relación no alcanza. */
  faltaRelacion: string[];
}

export interface Guion {
  ventanillas: VentanillaGuion[];
  reacciones: Reacciones;
}

/**
 * Líneas del ciudadano que el motor de juego deja en el historial. El guion las usa para reaccionar
 * y el LLM las ve como contexto. Se comparan por igualdad: usar siempre estas constantes.
 */
export const MARCAS = {
  mate: '(El ciudadano le cebó un mate a Gerardo.)',
  derrame: '(Al ciudadano se le derramó el mate sobre el escritorio de Gerardo.)',
  selloMal: '(El ciudadano selló la planilla y salió rechazada: el dato estaba mal.)',
  rechazoMal: '(El ciudadano devolvió la planilla, pero el dato estaba bien.)',
  rechazoOk: '(El ciudadano devolvió la planilla: el dato estaba mal anotado.)',
} as const;

export interface PedidoTurno {
  tramo: number;
  who: 'gerardo' | 'tomas';
  estado: { animo: number; claridad: number; relacion: number; mate: boolean; papelito: string | null; errar: boolean };
  history: { who: string; text: string }[];
}

/** Minúsculas, sin tildes, espacios ni signos (salvo los de `conservar`). */
export const normalizar = (s: string, conservar = '') =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\s\S]/g, (c) =>(/[a-z0-9]/.test(c) || conservar.includes(c) ? c : ''));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function barajar<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const nivel = (animo: number): Nivel => (animo >= 60 ? 'alta' : animo >= 30 ? 'media' : 'baja');

export class MotorGuion {
  /** Bolsas barajadas: no se repite una frase hasta agotar su bolsa. */
  private bolsas = new Map<string, string[]>();
  /** Frases ya dichas en la ventanilla actual: al rellenar una bolsa compartida, van al fondo. */
  private usadasTramo = new Set<string>();
  private tramoActual = -1;
  /** Frases del sabio que dijeron el dato: el pasante anota si la última línea del sabio es una de estas. */
  private reveladas = new Set<string>();
  /** Por ventanilla: cuántas líneas del giro ya se dijeron. */
  private giroPaso = new Map<number, number>();

  constructor(private g: Guion) {}

  get cantidad() {
    return this.g.ventanillas.length;
  }

  nuevaPartida() {
    this.bolsas.clear();
    this.usadasTramo.clear();
    this.reveladas.clear();
    this.giroPaso.clear();
    this.tramoActual = -1;
  }

  /** ¿Lo anotado coincide con el dato? Comparación normalizada, como el servidor. */
  check(tramo: number, anotado: string): boolean {
    const { aceptar, signos } = this.g.ventanillas[tramo];
    const n = normalizar(anotado, signos);
    return aceptar.some((a) => n.includes(normalizar(a, signos)));
  }

  async turno(b: PedidoTurno, onText: (t: string) => void): Promise<{ texto: string; control: Control }> {
    if (b.tramo !== this.tramoActual) {
      this.tramoActual = b.tramo;
      this.usadasTramo.clear();
    }
    const r = b.who === 'gerardo' ? this.gerardo(b) : this.tomas(b);
    // Una pausa corta de "pensar": el ritmo lo da la máquina de escribir de la escena.
    await sleep((b.who === 'gerardo' ? 450 : 300) + Math.random() * 300);
    onText(r.texto);
    return r;
  }

  // --- personajes ---------------------------------------------------------

  private gerardo(b: PedidoTurno) {
    const v = this.g.ventanillas[b.tramo];
    const R = this.g.reacciones;
    const { animo, relacion } = b.estado;
    const h = b.history;

    // Lo que hizo el ciudadano desde la última vez que habló el sabio.
    const desde = h.map((x) => x.who).lastIndexOf('gerardo') + 1;
    const eventos = new Set(h.slice(desde).filter((x) => x.who === 'ciudadano').map((x) => x.text));

    // Después de una decisión sobre la planilla: reacción y repite el dato.
    const decision = eventos.has(MARCAS.rechazoOk)
      ? { k: 'rechazoOk' as const, animo: 0 }
      : eventos.has(MARCAS.selloMal)
        ? { k: 'selloMal' as const, animo: -2 }
        : eventos.has(MARCAS.rechazoMal)
          ? { k: 'rechazoMal' as const, animo: -3 }
          : null;
    if (decision) {
      const repite = this.sacar('r:repite', R.repite).replace('{dato}', v.dato);
      return this.revela(`${this.sacar(`r:${decision.k}`, R[decision.k])} ${repite}`, decision.animo);
    }

    // Giro narrativo en curso: sigue aunque la pregunta no sea clara.
    const paso = this.giroPaso.get(b.tramo) ?? 0;
    if (v.giro && paso > 0 && paso < v.giro.lineas.length) return this.lineaGiro(b.tramo, v.giro.lineas, paso);

    if (eventos.has(MARCAS.derrame)) return this.dice(this.sacar('r:derrame', R.derrame), 0);

    // La apertura de la ventanilla no cuenta como pregunta: es la presentación del pasante.
    const ultimaT = [...h].reverse().find((x) => x.who === 'tomas');
    const esApertura = !!ultimaT && ultimaT === h[0];
    const preciso = !!ultimaT && !esApertura && normalizar(ultimaT.text).includes(normalizar(v.clave));
    const frio = !!v.requiereRelacion && relacion < 50;
    const minimo = v.animoMinimo + (frio ? 35 : 0);

    if (preciso && animo >= minimo) {
      if (v.giro && !frio && paso === 0) return this.lineaGiro(b.tramo, v.giro.lineas, 0);
      return this.revela(this.sacar(`${b.tramo}:si`, v.gerardoSi), -2);
    }
    if (eventos.has(MARCAS.mate) && b.estado.mate) return this.dice(this.sacar('r:mate', R.mate), 1);
    if (preciso) {
      const porRelacion = frio && animo >= v.animoMinimo;
      return this.dice(porRelacion ? this.sacar('r:faltaRelacion', R.faltaRelacion) : this.sacar('r:faltaAnimo', R.faltaAnimo), -3);
    }
    const n = nivel(animo);
    return this.dice(this.sacar(`${b.tramo}:no:${n}`, v.gerardoNo[n]), -6);
  }

  private tomas(b: PedidoTurno) {
    const v = this.g.ventanillas[b.tramo];
    const h = b.history;
    const ultimaG = [...h].reverse().find((x) => x.who === 'gerardo');

    if (ultimaG && this.reveladas.has(ultimaG.text)) {
      const anota = b.estado.errar ? this.sacar(`${b.tramo}:error`, v.errores) : v.dato;
      return { texto: this.sacar(`${b.tramo}:anota`, v.tomasAnota), control: { animo: 0, revela: false, anota } };
    }
    const paso = this.giroPaso.get(b.tramo) ?? 0;
    if (v.giro && paso > 0 && paso < v.giro.lineas.length) {
      const bolsa = v.giro.tomas[Math.min(paso, v.giro.tomas.length) - 1];
      return this.dice(this.sacar(`${b.tramo}:giro:${paso}`, bolsa), 0);
    }
    if (b.estado.papelito) return this.dice(this.sacar(`${b.tramo}:papelito`, v.tomasPapelito).replace('{papelito}', b.estado.papelito), 0);
    if (b.estado.claridad >= 55) return this.dice(this.sacar(`${b.tramo}:preciso`, v.tomasPreciso), 0);
    return this.dice(this.sacar(`${b.tramo}:vago`, v.tomasVago), 0);
  }

  // --- utilidades --------------------------------------------------------------

  private lineaGiro(tramo: number, lineas: string[], paso: number) {
    this.giroPaso.set(tramo, paso + 1);
    const texto = lineas[paso];
    return paso === lineas.length - 1 ? this.revela(texto, 0) : this.dice(texto, 2);
  }

  private revela(texto: string, animo: number) {
    this.reveladas.add(texto);
    return { texto, control: { animo, revela: true, anota: '' } };
  }

  private dice(texto: string, animo: number) {
    return { texto, control: { animo, revela: false, anota: '' } };
  }

  /** Saca la próxima frase de una bolsa barajada; al vaciarse se vuelve a barajar. */
  private sacar(key: string, items: string[]): string {
    let bolsa = this.bolsas.get(key);
    if (!bolsa?.length) {
      // Se saca del final: lo ya dicho en esta ventanilla queda al principio, para el último.
      const nuevas = barajar(items);
      bolsa = [...nuevas.filter((s) => this.usadasTramo.has(s)), ...nuevas.filter((s) => !this.usadasTramo.has(s))];
      this.bolsas.set(key, bolsa);
    }
    const s = bolsa.pop()!;
    this.usadasTramo.add(s);
    return s;
  }
}
