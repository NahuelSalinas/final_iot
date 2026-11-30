// Todo lo que distingue a una historia de otra. El motor (conversation.ts, scene.ts y las pantallas)
// no sabe nada de Nelly: lee lo que le da el escenario elegido en Ajustes.
//
// Para agregar una historia: copiar nelly.ts, cambiar el contenido y sumarla a ESCENARIOS (index.ts).
//
// Roles: 'gerardo' es el SABIO (sabe el dato, a la derecha, usa el recurso) y 'tomas' el PASANTE
// (pregunta y anota, a la izquierda, recibe los papelitos). Son ids internos: en pantalla va `nombre`.

import type { FinalId } from '../../shared/score';
import type { PersonaSpec } from '../art';
import type { Guion, VentanillaGuion } from '../guion';
import type { PerfilVoz } from '../voz';

/** Toda partida tiene exactamente cinco tramos: el puntaje y el servidor cuentan con eso (TRAMOS_TOTAL). */
export type Cinco<T> = [T, T, T, T, T];

export interface Dificultad {
  /** paciencia que pierde el sabio por segundo */
  decay: number;
  /** probabilidad de que el pasante se equivoque en su primera anotación */
  errorProb: number;
  /** papelitos disponibles */
  papelitos: number;
  /** usos del recurso disponibles (en Nelly, cebadas de mate) */
  cebadas: number;
}

/** Parte pública de cada tramo (el dato y las frases van en `guion`). */
export interface CasoCliente {
  titulo: string;
  /** Lo que el jugador tiene que lograr, en sus palabras. */
  pedido: string;
  /** Primera frase del pasante: presenta el tramo. */
  apertura: string;
  animoInicial: number;
  claridadInicial: number;
  /** Papelitos que el jugador puede lanzar, en orden. */
  pistas: string[];
  dif: Dificultad;
  /** Consejo que aparece al arrancar el tramo. */
  consejo: string;
}

export interface Final {
  titulo: string;
  texto: string;
  color: string;
}

export interface Personaje {
  /** Como se lo nombra en pantalla ("Gerardo"). En etiquetas y diálogo se muestra en mayúsculas. */
  nombre: string;
  /** Color de sus líneas de diálogo y de su indicador. */
  color: string;
  /** Colores y rasgos del sprite. */
  sprite: PersonaSpec;
  /** Voz propia (por ejemplo, una sabia). Sin esto usa la del rol (voz.ts). */
  voz?: PerfilVoz;
}

/** Lo que se le sirve al sabio inclinando el celular para recuperar paciencia (en Nelly, el mate). */
export interface Recurso {
  /** en minúscula, para enumeraciones: "Efectos de sonido: sello, mate, aciertos." */
  nombre: string;
  /** indicador de arriba y nombre de la acción: "MATE" */
  etiqueta: string;
  /** botón del celular: "SERVIR MATE" */
  boton: string;
  /** instrucción grande del celular cuando conviene usarlo: "SERVÍ MATE" */
  celu: string;
  /** consejo cuando el sabio está por irse */
  consejo: string;
  toasts: {
    servido: string;
    derramado: string;
    /** no quedan usos en este tramo */
    sinStock: string;
  };
  /** paso de la capacitación que enseña el gesto */
  capacitacion: { titulo: string; texto: string };
  /** Sprite del recurso sobre el mostrador, en un canvas de MATE_W × MATE_H (art.ts). */
  dibujar(c: CanvasRenderingContext2D): void;
  /** Color de los contadores y de las salpicaduras; `pajita` agrega un palito a cada contador. */
  color: number;
  pajita?: number;
}

/** Textos sueltos que nombran el lugar o a los personajes. */
export interface Textos {
  /** bajo el título del juego: "Municipalidad de Villa Expediente" */
  lugar: string;
  /** cartel de la pared durante la partida (corto: unas 20 letras) */
  cartel: string;
  /** cómo se llama cada tramo: "Ventanilla" → "VENTANILLA 2/5" */
  tramo: string;
  /** plural, para el resumen final: "Ventanillas: 3/5" */
  tramos: string;
  /** aviso al sellar bien */
  superado: string;
  /** ayuda de JUGAR en el menú */
  jugar: string;
  /** encabezado de lo que anota el pasante: "PLANILLA" */
  planilla: string;
  /** resultado sobre la planilla */
  sellado: string;
  rechazado: string;
  /** cierre de la capacitación: "Golpeá hacia abajo (…) para ___" */
  empezar: string;
  /** el mismo momento en el celular: "¡A LA VENTANILLA!" */
  empezarCelu: string;
  /** pasos de la capacitación que nombran personajes (el del recurso está en `recurso`) */
  capacitacion: {
    papelito: string;
    sellar: string;
    rechazar: string;
    /** pantalla de "Capacitación completa" */
    resumen: string;
  };
}

/**
 * Versión simple para el modo chicos: mismos datos y mismo sentido, con frases de 12 palabras como máximo.
 * Se usa en lugar de consejos, mate y capacitación cuando Ajustes → Modo chicos está activo.
 */
export interface Simple {
  consejos: Cinco<string>;
  recursoConsejo: string;
  recursoCapacitacion: string;
  capacitacion: { papelito: string; sellar: string; rechazar: string; resumen: string };
}

export interface Escenario {
  /** minúsculas, números y guiones: va en ?escenario=<id>, en las texturas y en el aviso de Make */
  id: string;
  /** nombre en Ajustes → Historia (corto) */
  titulo: string;
  /** una línea para el menú */
  descripcion: string;
  /** tarjetas que se leen antes de la primera partida */
  historia: string[];
  finales: Record<FinalId, Final>;
  sabio: Personaje;
  pasante: Personaje;
  recurso: Recurso;
  textos: Textos;
  /** Textos en versión simple para el modo chicos. */
  simple: Simple;
  casos: Cinco<CasoCliente>;
  /** Diálogos escritos, un tramo por cada caso y en el mismo orden. */
  guion: Guion & { ventanillas: Cinco<VentanillaGuion> };
  /** Solo si api/ conoce esta historia: habilita ?llm=1. Hoy, solo Nelly. */
  llm?: boolean;
}
