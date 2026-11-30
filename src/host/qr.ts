import type Phaser from 'phaser';
import QRCode from 'qrcode';

const MARGEN = 2;

/**
 * QR de la sala centrado en (x, y), de hasta `lado` píxeles. Los módulos miden un número entero de
 * píxeles: así se escanea mejor desde lejos. `listo` recibe la imagen (la primera vez tarda un instante).
 */
export function ponerQr(scene: Phaser.Scene, url: string, x: number, y: number, lado: number, listo: (img: Phaser.GameObjects.Image) => void) {
  const modulos = QRCode.create(url).modules.size + MARGEN * 2;
  const escala = Math.max(2, Math.floor(lado / modulos));
  const clave = `qr_${escala}`;
  const poner = () => listo(scene.add.image(Math.round(x), Math.round(y), clave));
  if (scene.textures.exists(clave)) return poner();
  const lienzo = document.createElement('canvas');
  void QRCode.toCanvas(lienzo, url, { margin: MARGEN, scale: escala }).then(() => {
    if (!scene.textures.exists(clave)) scene.textures.addCanvas(clave, lienzo);
    if (scene.sys.isActive()) poner();
  });
}
