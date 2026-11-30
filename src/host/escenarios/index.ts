// Registro de historias. La primera es la que sale por defecto.
import { NELLY } from './nelly';
import type { Escenario } from './tipos';

export type { Escenario } from './tipos';

export const ESCENARIOS: [Escenario, ...Escenario[]] = [NELLY];

export const buscarEscenario = (id: string) => ESCENARIOS.find((e) => e.id === id);
