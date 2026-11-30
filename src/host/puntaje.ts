import Phaser from 'phaser';
import type { Accion } from '../shared/protocol';
import type { FilaRanking, RespuestaScore, Stats } from '../shared/score';
import { escenarioActual } from './ajustes';
import { PasoInclinado, type Flecha } from './navegacion';
import { COL, FONT, FONT_TITLE } from './ui';

export async function guardarPartida(iniciales: string, stats: Stats): Promise<RespuestaScore> {
  const r = await fetch('/api/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // el ranking es global: la historia solo viaja para el aviso de Make
    body: JSON.stringify({ iniciales, stats, escenario: escenarioActual().id }),
  });
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as RespuestaScore;
}

/** Top de partidas guardadas. Falla si no hay red o el ranking no está configurado. */
export async function pedirRanking(limit: number): Promise<FilaRanking[]> {
  const r = await fetch(`/api/ranking?limit=${limit}`);
  if (!r.ok) throw new Error(String(r.status));
  const { top } = (await r.json()) as { top?: FilaRanking[] };
  if (!Array.isArray(top)) throw new Error('respuesta inesperada');
  return top;
}

/** El ranking mezcla historias (no se guarda cuál fue): cada final se nombra como en la elegida ahora. */
export const filaRanking = (x: FilaRanking, i: number) =>
  `${String(i + 1).padStart(2, '0')}  ${x.iniciales}  ${String(x.puntaje).padStart(6)}  ${escenarioActual().finales[x.final]?.titulo ?? ''}`;

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PASO = 0.3; // segundos entre cambios de letra mientras se mantiene inclinado
const PASO_RAPIDO = 0.12;
/** Al llegar a la tabla se ignoran las acciones un momento: el último golpe no tiene que elegir solo. */
const ESPERA_TABLA_MS = 900;
const PIE_TABLA = 'SELLAR (T): otra vez   ·   RECHAZAR (R): menú';

export type Salida = 'otra' | 'menu';

/**
 * Pantalla de puntaje de fin de partida, al estilo arcade: se eligen 3 iniciales inclinando el celular
 * (sello confirma, rechazo borra), se guarda la partida y se muestra la tabla. Desde ahí, sello juega
 * otra vez y rechazo vuelve al menú.
 */
export class PantallaPuntaje {
  private root: Phaser.GameObjects.Container;
  private letras: number[] = [];
  private paso = new PasoInclinado(PASO, PASO_RAPIDO);
  private fase: 'iniciales' | 'guardando' | 'tabla' | 'listo' = 'iniciales';
  private tablaDesde = 0;
  private slots: Phaser.GameObjects.Text[] = [];
  private info!: Phaser.GameObjects.Text;
  private cuerpo!: Phaser.GameObjects.Text;
  private pie!: Phaser.GameObjects.Text;

  constructor(
    private scene: Phaser.Scene,
    private stats: Stats,
    puntaje: number,
    private alElegir: (salida: Salida) => void,
  ) {
    const { width: W, height: H } = scene.scale;
    const f = (px: number) => `${Math.round(px)}px`;
    const big = Math.max(24, Math.min(36, W * 0.03));
    const dim = scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.97);
    const titulo = scene.add.text(W / 2, H * 0.1, `PUNTAJE ${puntaje}`, { fontFamily: FONT_TITLE, fontSize: f(Math.max(18, W * 0.03)), color: COL.amber }).setOrigin(0.5);
    this.info = scene.add.text(W / 2, H * 0.2, 'INICIALES', { fontFamily: FONT, fontSize: f(big), color: COL.cream, align: 'center', wordWrap: { width: W * 0.85 } }).setOrigin(0.5);
    const gap = Math.max(70, W * 0.08);
    for (let i = 0; i < 3; i++) {
      this.slots.push(scene.add.text(W / 2 + (i - 1) * gap, H * 0.45, '_', { fontFamily: FONT_TITLE, fontSize: f(Math.max(40, W * 0.07)), color: COL.cream }).setOrigin(0.5));
    }
    this.cuerpo = scene.add.text(W / 2, H * 0.5, '', { fontFamily: FONT, fontSize: f(big), color: COL.cream, align: 'left', lineSpacing: 6 }).setOrigin(0.5).setVisible(false);
    this.pie = scene.add.text(W / 2, H * 0.88, '', { fontFamily: FONT, fontSize: f(Math.max(22, big * 0.8)), color: COL.amber, align: 'center', wordWrap: { width: W * 0.9 } }).setOrigin(0.5);
    this.root = scene.add.container(0, 0, [dim, titulo, this.info, ...this.slots, this.cuerpo, this.pie]).setDepth(30);
    this.letras = [0];
    this.pintar();
  }

  /** Texto para el celular según la fase. */
  celu(): { titulo: string; sub: string } {
    if (this.fase === 'iniciales') return { titulo: 'TUS INICIALES', sub: 'Inclinar elige letra · sello confirma' };
    if (this.fase === 'guardando') return { titulo: 'GUARDANDO…', sub: '' };
    return { titulo: '¿OTRA VEZ?', sub: 'Sello: otra vez · Rechazo: menú' };
  }

  update(roll: number, dt: number, flecha: Flecha) {
    if (this.fase !== 'iniciales') return;
    const dir = this.paso.update(roll, dt, flecha);
    if (!dir) return;
    const i = this.letras.length - 1;
    this.letras[i] = (this.letras[i] + dir + LETRAS.length) % LETRAS.length;
    this.pintar();
  }

  /** Devuelve true si la acción fue absorbida por esta pantalla. */
  accion(a: Accion): boolean {
    if (this.fase === 'guardando' || this.fase === 'listo') return true;
    if (this.fase === 'tabla') {
      if ((a === 'sellar' || a === 'rechazar') && performance.now() - this.tablaDesde >= ESPERA_TABLA_MS) {
        this.fase = 'listo';
        this.alElegir(a === 'sellar' ? 'otra' : 'menu');
      }
      return true;
    }
    if (a === 'sellar') {
      if (this.letras.length < 3) this.letras.push(this.letras[this.letras.length - 1]);
      else void this.guardar();
      this.pintar();
    } else if (a === 'rechazar') {
      if (this.letras.length > 1) this.letras.pop();
      else this.omitir();
      this.pintar();
    }
    return true;
  }

  destroy() {
    this.root.destroy();
  }

  private pintar() {
    if (this.fase !== 'iniciales') return;
    this.slots.forEach((s, i) => {
      const activo = i === this.letras.length - 1 && this.letras.length <= 3;
      s.setText(i < this.letras.length ? LETRAS[this.letras[i]] : '_').setColor(activo ? COL.amber : COL.cream);
    });
    this.pie.setText(
      this.letras.length === 3
        ? 'SELLAR: guardar  ·  RECHAZAR: borrar'
        : 'Inclinar (←/→): letra  ·  SELLAR: fijar  ·  RECHAZAR: borrar / omitir',
    );
  }

  private iniciales(): string {
    return this.letras.map((i) => LETRAS[i]).join('');
  }

  private omitir() {
    this.cerrar('Puntaje no guardado');
  }

  /** Pasa a la fase final: desde acá solo se elige jugar otra vez o volver al menú. */
  private cerrar(mensaje: string) {
    this.fase = 'tabla';
    this.tablaDesde = performance.now();
    this.slots.forEach((s) => s.setVisible(false));
    this.info.setText(mensaje);
    this.pie.setText(PIE_TABLA);
  }

  private async guardar() {
    this.fase = 'guardando';
    this.info.setText('Guardando…');
    this.pie.setText('');
    const iniciales = this.iniciales();
    try {
      const r = await guardarPartida(iniciales, this.stats);
      this.mostrarTabla(r, iniciales);
    } catch {
      this.cerrar('No se pudo guardar el puntaje (ranking sin conexión)');
    }
  }

  private mostrarTabla(r: RespuestaScore, iniciales: string) {
    this.cerrar(r.posicion === 1 ? '¡NUEVO RÉCORD!' : `Quedaste #${r.posicion}`);
    const mia = r.top.findIndex((x) => x.puntaje === r.puntaje && x.iniciales === iniciales);
    const lineas = r.top.map((x, i) => (i === mia ? `> ${filaRanking(x, i)}` : `  ${filaRanking(x, i)}`));
    if (mia < 0) lineas.push('  ...', `> ${String(r.posicion).padStart(2, '0')}  ${iniciales}  ${String(r.puntaje).padStart(6)}`);
    this.cuerpo.setText(lineas.join('\n')).setVisible(true).setFontFamily('ui-monospace, Menlo, monospace');
    const { width: W, height: H } = this.scene.scale;
    let size = Math.round(Math.max(18, Math.min(28, W * 0.024)));
    this.cuerpo.setFontSize(size);
    while (this.cuerpo.height > H * 0.6 && size > 12) this.cuerpo.setFontSize(--size);
  }
}
