// Textos fijos del motor (barra de consejo, avisos, ayudas de la capacitación). Cada uno tiene dos
// versiones: la normal y la del modo chicos (frases de 12 palabras como máximo). Lo que depende de la
// historia (consejos, mate, capacitación de cada personaje) va en `Escenario.simple`.
import { modoChicos } from './ajustes';

const NORMAL = {
  sinSellar: 'Todavía no hay nada para sellar',
  sinRechazar: 'Todavía no hay nada para rechazar',
  sinPapelitos: 'No te quedan papelitos',
  sellarMal: '¡Sellaste un dato incorrecto! −paciencia',
  estabaBien: (sabio: string) => `¡Estaba bien! ${sabio} odia que le hagan perder el tiempo`,
  bienVisto: (pasante: string) => `Bien visto: ${pasante} lo anotó mal. Lo intenta de nuevo`,
  perdido: (pasante: string) => `${pasante} está perdido. Un PAPELITO lo encamina: empujá el celular hacia adelante.`,
  decidir: (pasante: string, sabio: string) => `DECIDÍ: ¿lo que anotó ${pasante} coincide con lo que dijo ${sabio}?   SELLAR = golpe ↓   ·   RECHAZAR = sacudir`,
  escuchar: (sabio: string, pasante: string) => `Escuchá: cuando ${sabio} diga el dato (★), ${pasante} lo va a anotar. Ahí decidís.`,
  planilla: (sabio: string) => `¿Coincide con lo que dijo ${sabio}?\nSELLAR (golpe ↓) si está bien · RECHAZAR (sacudir) si no`,
  seguir: 'Golpeá hacia abajo (o T / Espacio) para seguir  ·  RECHAZAR: menú',
  teclado: (etiqueta: string, teclas: string) => `Si no te sale, usá el botón "${etiqueta}" del celular.\nTeclado: ${teclas}`,
  anotar: 'Golpeá hacia abajo (o tecla T / Espacio) para anotar tu puntaje',
  entrar: (para: string) => `Golpeá hacia abajo (o tecla T / Espacio) para ${para}`,
};

const CHICOS: typeof NORMAL = {
  sinSellar: 'Todavía no hay nada para sellar',
  sinRechazar: 'Todavía no hay nada para rechazar',
  sinPapelitos: 'No te quedan papelitos',
  sellarMal: '¡Ese dato está mal! −paciencia',
  estabaBien: () => '¡Estaba bien! No hacía falta rechazar',
  bienVisto: (pasante: string) => `¡Bien visto! ${pasante} lo anotó mal.`,
  perdido: (pasante: string) => `${pasante} está perdido. Mandale un PAPELITO: empujá el celular.`,
  decidir: (pasante: string) => `¿Anotó bien ${pasante}?   SELLAR = golpe ↓   ·   RECHAZAR = sacudir`,
  escuchar: (sabio: string, pasante: string) => `Escuchá. Cuando ${sabio} diga el dato (★), ${pasante} lo anota.`,
  planilla: () => '🟢 ✔ SELLAR (golpe ↓) si está bien\n🔴 ✘ RECHAZAR (sacudir) si no',
  seguir: 'Golpeá hacia abajo para seguir  ·  RECHAZAR: menú',
  teclado: (etiqueta: string, teclas: string) => `Si no sale, usá el botón "${etiqueta}".\nTeclado: ${teclas}`,
  anotar: 'Golpeá hacia abajo para anotar tu puntaje',
  entrar: (para: string) => `Golpeá hacia abajo para ${para}`,
};

export type Fijos = typeof NORMAL;

/** Los textos fijos de la versión que corresponde al ajuste actual. */
export const fijos = (): Fijos => (modoChicos() ? CHICOS : NORMAL);
