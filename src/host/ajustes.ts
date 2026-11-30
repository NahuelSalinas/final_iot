// Ajustes del jugador: se aplican a voz.ts y audio.ts, se publican en game.registry ('ajustes')
// y se recuerdan en el navegador.
import type Phaser from 'phaser';
import { isMuted, setMuted } from './audio';
import { activa, setVoz } from './voz';

export interface Ajustes {
  voces: boolean;
  sonido: boolean;
  // Acá van Historia (Sprint 4) y Modo chicos (Sprint 6): sumar el campo, leerlo en leerAjustes() y aplicarlo en aplicar().
}

const CLAVE = 'mesa-de-entradas:ajustes';
let registro: Phaser.Data.DataManager | undefined;

export const leerAjustes = (): Ajustes => ({ voces: activa, sonido: !isMuted() });

function guardados(): Partial<Ajustes> {
  try {
    return (JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Ajustes> | null) ?? {};
  } catch {
    return {}; // modo privado, almacenamiento bloqueado o dato roto: se usan los valores de fábrica
  }
}

function aplicar(a: Partial<Ajustes>) {
  if (typeof a.voces === 'boolean') setVoz(a.voces);
  if (typeof a.sonido === 'boolean') setMuted(!a.sonido);
}

/** Al cargar la página: lo guardado y, encima, lo que pida la URL (que vale solo para esta visita). */
export function iniciarAjustes(params: URLSearchParams) {
  aplicar(guardados());
  if (params.get('voz') === '0') setVoz(false);
  if (params.get('sonido') === '0') setMuted(true);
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
