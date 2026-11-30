// Ajustes del jugador: se aplican a voz.ts, audio.ts y el celular, se publican en game.registry
// ('ajustes') y se recuerdan en el navegador.
import type Phaser from 'phaser';
import { isMuted, setMuted } from './audio';
import { ESCENARIOS, buscarEscenario, type Escenario } from './escenarios';
import { phone } from './phone';
import { activa, setPerfiles, setVoz } from './voz';

export interface Ajustes {
  voces: boolean;
  sonido: boolean;
  /** id del escenario elegido */
  historia: string;
  // Acá va Modo chicos (Sprint 6): sumar el campo, leerlo en leerAjustes() y aplicarlo en aplicar().
}

const CLAVE = 'mesa-de-entradas:ajustes';
let registro: Phaser.Data.DataManager | undefined;
let escenario: Escenario = ESCENARIOS[0];

/** La historia elegida: de acá sacan las pantallas los nombres, textos y arte. */
export const escenarioActual = () => escenario;

export const leerAjustes = (): Ajustes => ({ voces: activa, sonido: !isMuted(), historia: escenario.id });

function guardados(): Partial<Ajustes> {
  try {
    return (JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Ajustes> | null) ?? {};
  } catch {
    return {}; // modo privado, almacenamiento bloqueado o dato roto: se usan los valores de fábrica
  }
}

function usarEscenario(e: Escenario) {
  escenario = e;
  setPerfiles({ gerardo: e.sabio.voz, tomas: e.pasante.voz });
  phone.recurso(e.recurso.boton);
}

function aplicar(a: Partial<Ajustes>) {
  if (typeof a.voces === 'boolean') setVoz(a.voces);
  if (typeof a.sonido === 'boolean') setMuted(!a.sonido);
  // un id que ya no existe (guardado de otra versión, ?escenario= mal escrito) se ignora
  const e = typeof a.historia === 'string' ? buscarEscenario(a.historia) : undefined;
  if (e) usarEscenario(e);
}

/** Al cargar la página: lo guardado y, encima, lo que pida la URL (que vale solo para esta visita). */
export function iniciarAjustes(params: URLSearchParams) {
  usarEscenario(escenario);
  aplicar(guardados());
  if (params.get('voz') === '0') setVoz(false);
  if (params.get('sonido') === '0') setMuted(true);
  aplicar({ historia: params.get('escenario') ?? undefined });
}

export function publicarAjustes(r: Phaser.Data.DataManager) {
  registro = r;
  r.set('ajustes', leerAjustes());
}

export function cambiarAjuste<K extends keyof Ajustes>(k: K, v: Ajustes[K]) {
  aplicar({ [k]: v });
  try {
    // se guarda solo lo que se tocó: un ?voz=0 de la URL no queda fijado
    localStorage.setItem(CLAVE, JSON.stringify({ ...guardados(), [k]: v }));
  } catch {
    /* sin almacenamiento el ajuste dura hasta recargar */
  }
  registro?.set('ajustes', leerAjustes());
}
