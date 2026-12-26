import * as Phaser from 'phaser';
import { PUSH_REACH, SHELF_Y, SLOTS, TROPHY_Y, WIDTH } from '../game/screen';

const WINDOW_CENTRES = [94, 386];
const TROPHIES = ['trophy_silver_cup', 'trophy_star', 'trophy_yarn', 'trophy_fish', 'trophy_silver_cup', 'trophy_star', 'trophy_yarn'];

/** The room with a sleeping cat. There is no game here yet: it proves the art loads and lines up. */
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

    this.add.sprite(WIDTH / 2 + PUSH_REACH / 2, SHELF_Y, 'cat_moods').play('cat_moods/nap');
    SLOTS.forEach((x, i) => this.add.sprite(x, TROPHY_Y, TROPHIES[i]!, 'still_0'));

    this.add.nineslice(WIDTH / 2, 216, 'panels', 'white_0', 300, 28);
    this.add.bitmapText(WIDTH / 2, 216, 'letters_ink', "SAVE THE TROPHIES. DON'T TRUST THE CAT.").setLetterSpacing(-2).setOrigin(0.5);
  }

  override update(_time: number, delta: number) {
    for (const cloud of this.clouds) {
      cloud.x += (cloud.getData('speed') * delta) / 1000;
      const home = cloud.x < WIDTH / 2 + 40 ? WINDOW_CENTRES[0]! : WINDOW_CENTRES[1]!;
      if (cloud.x > home + 74) cloud.x = home - 74;
    }
  }
}
