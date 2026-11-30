import Phaser from 'phaser';
import { escenarioActual } from './ajustes';
import { PAL, STAGE_H, STAGE_W, dibujarAgujas, personaKey, recursoKey, type Estado } from './art';
import { RELOJ } from './reloj';

/** Minutos de la oficina que pasan por segundo en el decorado: se tiene que notar que el reloj anda. */
const MINUTOS_POR_SEGUNDO = 4;

type Quien = 'tomas' | 'gerardo';
interface Actor {
  img: Phaser.GameObjects.Image;
  animo: Estado['animo'];
  /** hasta cuándo dura lo que está haciendo (ms) */
  hasta: number;
  /** true: mueve la boca como si hablara; false: la deja abierta (bostezo) */
  charla: boolean;
}

/**
 * La ventanilla como decorado vivo (título y menú): el sabio y el pasante respiran y gesticulan y el reloj anda.
 * Si en Ajustes cambia la historia, cambian los personajes y el recurso en el acto.
 * La pared y el mostrador se extienden a los costados para cubrir cualquier forma de pantalla.
 */
export class Oficina {
  private agujas: Phaser.GameObjects.Graphics;
  private actores: Record<Quien, Actor>;
  private recurso: Phaser.GameObjects.Image;
  private t = 0;
  private proximo = 900;

  constructor(
    scene: Phaser.Scene,
    private sx: number,
    private sy: number,
    private s: number,
  ) {
    const { width: W, height: H } = scene.scale;
    const color = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
    const g = scene.add.graphics();
    const banda = (c: string, desde: number, hasta: number) => {
      const y = Math.floor(sy + desde * s);
      g.fillStyle(color(c)).fillRect(0, y, W, Math.ceil(sy + hasta * s) - y);
    };
    banda(PAL.wallUp, -sy / s, 70);
    banda(PAL.wallLow, 70, (H - sy) / s);
    banda(PAL.trim, 67, 70);
    banda(PAL.wallLowDark, 70, 72);
    for (let x = sx % (32 * s); x < W; x += 32 * s) g.fillStyle(color(PAL.wallLowDark)).fillRect(x, sy + 72 * s, s, H);
    banda(PAL.woodLight, 104, 106);
    banda(PAL.wood, 106, 111);
    banda(PAL.woodDark, 111, 140);
    banda(PAL.woodDarker, 140, Math.max(144, (H - sy) / s));

    const P = (x: number, y: number) => ({ x: sx + x * s, y: sy + y * s });
    scene.add.image(sx, sy, 'bg').setOrigin(0).setScale(s);
    const persona = (quien: Quien, x: number): Actor => {
      const p = P(x, 108);
      const img = scene.add.image(p.x, p.y, personaKey(escenarioActual().id, quien, { animo: 0, boca: 0 })).setOrigin(0.5, 1).setScale(s * 1.35);
      return { img, animo: 0, hasta: 0, charla: true };
    };
    this.actores = { tomas: persona('tomas', STAGE_W * 0.275), gerardo: persona('gerardo', STAGE_W * 0.725) };
    // respiran: suben y bajan un píxel del juego, cada uno a su ritmo (el mostrador tapa el borde)
    scene.tweens.add({ targets: this.actores.tomas.img, y: P(0, STAGE_H * 0.74).y, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: this.actores.gerardo.img, y: P(0, STAGE_H * 0.76).y, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.add.image(sx, sy, 'counter').setOrigin(0).setScale(s);
    const m = P(206, 112);
    this.recurso = scene.add.image(m.x, m.y, recursoKey(escenarioActual().id)).setOrigin(0.5, 0.86).setScale(s * 1.7);
    this.agujas = scene.add.graphics();
    this.update(0);
  }

  update(dtMs: number) {
    this.t += dtMs;
    if (this.t >= this.proximo) {
      this.proximo = this.t + 1800 + Math.random() * 1800;
      this.gesto();
    }
    const { id } = escenarioActual();
    this.recurso.setTexture(recursoKey(id));
    (Object.keys(this.actores) as Quien[]).forEach((quien) => {
      const a = this.actores[quien];
      const activo = this.t < a.hasta;
      const boca = activo && (!a.charla || Math.floor(this.t / 130) % 2 === 0) ? 1 : 0;
      a.img.setTexture(personaKey(id, quien, { animo: activo ? a.animo : 0, boca: a.animo === 1 && !a.charla ? 0 : boca }));
    });
    const dia = RELOJ.cierreMin - RELOJ.inicioMin;
    const min = RELOJ.inicioMin + (((this.t / 1000) * MINUTOS_POR_SEGUNDO) % dia);
    dibujarAgujas(this.agujas.clear(), this.sx, this.sy, this.s, min);
  }

  /** Algo para que no parezcan una foto. */
  private gesto() {
    const { tomas, gerardo } = this.actores;
    const hacer = (a: Actor, animo: Estado['animo'], ms: number, charla = true) => Object.assign(a, { animo, charla, hasta: this.t + ms });
    const opciones = [
      () => hacer(tomas, 0, 1400), // pregunta algo
      () => hacer(tomas, 1, 1800, false), // se pierde
      () => hacer(gerardo, 0, 700), // contesta con monosílabos
      () => hacer(gerardo, 0, 1000, false), // bosteza
      () => hacer(gerardo, 2, 1800, false), // piensa en el mate
    ];
    opciones[Math.floor(Math.random() * opciones.length)]();
  }
}
