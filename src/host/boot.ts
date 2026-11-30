import Phaser from 'phaser';
import { makeTextures } from './art';

/** Genera el arte en canvas y pasa a la pantalla de título. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    makeTextures(this);
    this.scene.start('title', {});
  }
}
