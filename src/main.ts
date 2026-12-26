import * as Phaser from 'phaser';
import { HEIGHT, WIDTH, wholeZoom } from './game/screen';
import { LoadScene } from './scenes/LoadScene';
import { RoomScene } from './scenes/RoomScene';

const zoom = () => wholeZoom(window.innerWidth, window.innerHeight, window.devicePixelRatio);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#04121c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: zoom() },
  scene: [LoadScene, RoomScene],
});

window.addEventListener('resize', () => game.scale.setZoom(zoom()));
