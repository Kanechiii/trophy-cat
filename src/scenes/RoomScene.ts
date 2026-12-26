import * as Phaser from 'phaser';
import { SHELF_Y, WIDTH } from '../game/screen';

const WINDOW_CENTRES = [94, 386];

/** The room behind everything: sky, clouds, wall, bunting and shelf. It runs underneath the play scene. */
export class RoomScene extends Phaser.Scene {
  private clouds: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('room');
  }

  create() {
    this.add.image(0, 0, 'room_1_sky').setOrigin(0);
    this.clouds = WINDOW_CENTRES.flatMap((x, i) => [
      this.add.image(x - 20, 70, 'clouds', 'large_0').setData('speed', 3 + i),
      this.add.image(x + 30, 100, 'clouds', 'small_0').setData('speed', 5 + i),
    ]);
    this.add.image(0, 0, 'room_2_wall').setOrigin(0);
    this.add.sprite(0, 0, 'bunting').play('bunting/sway');
    this.add.image(20, SHELF_Y - 1, 'room_3_shelf').setOrigin(0);
    this.scene.launch('play');
    this.scene.launch('sound');
  }

  override update(_time: number, delta: number) {
    for (const cloud of this.clouds) {
      cloud.x += (cloud.getData('speed') * delta) / 1000;
      const home = cloud.x < WIDTH / 2 + 40 ? WINDOW_CENTRES[0]! : WINDOW_CENTRES[1]!;
      if (cloud.x > home + 74) cloud.x = home - 74;
    }
  }
}
