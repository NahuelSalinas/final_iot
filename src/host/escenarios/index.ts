// Registro de historias. La primera es la que sale por defecto.
import { CASAVIVA } from './casaviva';
import { NELLY } from './nelly';
import type { Escenario } from './tipos';
import { VETERINARIA } from './veterinaria';

export type { Escenario } from './tipos';

export const ESCENARIOS: [Escenario, ...Escenario[]] = [NELLY, CASAVIVA, VETERINARIA];

export const buscarEscenario = (id: string) => ESCENARIOS.find((e) => e.id === id);
