import Phaser from 'phaser';
import { makeTextures } from './art';
import { ESCENARIOS } from './escenarios';

/** Genera el arte en canvas y pasa a la pantalla de título. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    makeTextures(this, ESCENARIOS);
    this.scene.start('title', {});
  }
}
