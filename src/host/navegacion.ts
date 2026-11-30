// Cómo se recorren los menús: inclinando el celular o con el teclado.
import type Phaser from 'phaser';

export const UMBRAL = 25; // grados de inclinación para empezar a moverse
export const UMBRAL_SALIDA = 18; // y hasta acá se sigue considerando inclinado (histéresis)

export type Flecha = -1 | 0 | 1;

/** Convierte la inclinación sostenida en pasos de a uno; mientras se mantiene, repite. */
export class PasoInclinado {
  private dir: Flecha = 0;
  private espera = 0;
  private alCentro = false;

  /** @param lento segundos entre pasos con poca inclinación · @param rapido pasando los 50° */
  constructor(
    private lento: number,
    private rapido: number,
  ) {}

  /** Un celular que ya venía inclinado no mueve nada hasta volver al centro. */
  rearmar() {
    this.alCentro = true;
    this.dir = 0;
    this.espera = 0;
  }

  /** Devuelve hacia dónde moverse en este cuadro (0: quieto). Una flecha del teclado mueve enseguida. */
  update(roll: number, dt: number, flecha: Flecha = 0): Flecha {
    if (this.alCentro) {
      if (Math.abs(roll) > UMBRAL_SALIDA) return flecha;
      this.alCentro = false;
    }
    this.espera = Math.max(0, this.espera - dt);
    const mantiene = this.dir === 1 ? roll > UMBRAL_SALIDA : this.dir === -1 ? roll < -UMBRAL_SALIDA : false;
    if (!mantiene) this.dir = roll > UMBRAL ? 1 : roll < -UMBRAL ? -1 : 0;
    const d = flecha || this.dir;
    if (!d) {
      this.espera = 0;
      return 0;
    }
    if (!flecha && this.espera > 0) return 0;
    this.espera = Math.abs(roll) > 50 ? this.rapido : this.lento;
    return d;
  }
}

/** Teclado de los menús: ←/→ eligen, Enter/T/Espacio aceptan (sellar), R/Esc vuelven (rechazar). */
export function teclasDeMenu(scene: Phaser.Scene, h: { mover(d: -1 | 1): void; accion(a: 'sellar' | 'rechazar'): void }) {
  const k = scene.input.keyboard!.addKeys('LEFT,RIGHT,ENTER,ESC,T,SPACE,R') as Record<string, Phaser.Input.Keyboard.Key>;
  const on = (nombres: string[], fn: () => void) =>
    nombres.forEach((n) => k[n].on('down', (_: unknown, e: KeyboardEvent) => !e.repeat && fn()));
  on(['LEFT'], () => h.mover(-1));
  on(['RIGHT'], () => h.mover(1));
  on(['ENTER', 'T', 'SPACE'], () => h.accion('sellar'));
  on(['ESC', 'R'], () => h.accion('rechazar'));
}

/** Rehace la escena cuando cambia el tamaño de la ventana (por ejemplo, al pasar a pantalla completa). */
export function alRedimensionar(scene: Phaser.Scene, datos: () => object) {
  const { width, height } = scene.scale;
  let espera: number | undefined;
  const cambio = () => {
    clearTimeout(espera);
    espera = window.setTimeout(() => {
      if (scene.scale.width !== width || scene.scale.height !== height) scene.scene.restart(datos());
    }, 200);
  };
  scene.scale.on('resize', cambio);
  scene.events.once('shutdown', () => {
    clearTimeout(espera);
    scene.scale.off('resize', cambio);
  });
}
