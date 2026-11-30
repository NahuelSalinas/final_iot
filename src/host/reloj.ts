import { SEGUNDOS_PARTIDA } from '../shared/score';

/** Reloj de la pared: arranca a las 11:00 y se cierra a las 13:00, en todas las historias. */
export const RELOJ = { inicioMin: 11 * 60, cierreMin: 13 * 60, segundosReales: SEGUNDOS_PARTIDA };
