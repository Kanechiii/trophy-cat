import * as Phaser from 'phaser';
import { HEIGHT, SHELF_Y, WIDTH, type View } from '../game/screen';
import { followView } from './view';

const WINDOW_CENTRES = [94, 386];
/** Where the wallpaper has only stripes, and where the floor begins, in the wall picture. */
const STRIPES = 20;
const FLOOR = 254;

/** The room behind everything: sky, clouds, wall, bunting and shelf. It repeats sideways to fill any window. */
export class RoomScene extends Phaser.Scene {
  private clouds: Phaser.GameObjects.Image[] = [];
  private walls = new Map<number, Phaser.GameObjects.GameObject[]>();
  private above!: Phaser.GameObjects.TileSprite;
  private below!: Phaser.GameObjects.TileSprite;

  constructor() {
    super('room');
  }

  create() {
    this.clouds = [];
    this.walls.clear();
    const wall = this.textures.get('room_2_wall');
    if (!wall.has('stripes')) {
      wall.add('stripes', 0, 0, 0, WIDTH, STRIPES);
      wall.add('floor', 0, 0, FLOOR, WIDTH, HEIGHT - FLOOR);
    }
    this.above = this.add.tileSprite(0, 0, WIDTH, STRIPES, 'room_2_wall', 'stripes').setOrigin(0, 1).setDepth(3);
    this.below = this.add.tileSprite(0, HEIGHT, WIDTH, HEIGHT - FLOOR, 'room_2_wall', 'floor').setOrigin(0).setDepth(3);
    this.add.image(20, SHELF_Y - 1, 'room_3_shelf').setOrigin(0).setDepth(5);
    followView(this, (view) => this.fill(view));
    this.scene.launch('play');
    this.scene.launch('sound');
  }

  /** Adds copies of the room until both sides of the window are covered. */
  private fill(view: View) {
    const [from, to] = [Math.floor(view.left / WIDTH), Math.ceil(view.right / WIDTH) - 1];
    for (let i = from; i <= to; i++) if (!this.walls.has(i)) this.walls.set(i, this.addWall(i * WIDTH));
    const start = from * WIDTH;
    const width = (to - from + 1) * WIDTH;
    this.above.setPosition(start, 0).setSize(width, Math.max(1, -view.top)).setVisible(view.top < 0);
    this.below.setPosition(start, HEIGHT).setSize(width, Math.max(1, view.bottom - HEIGHT)).setVisible(view.bottom > HEIGHT);
  }

  private addWall(x: number): Phaser.GameObjects.GameObject[] {
    const clouds = WINDOW_CENTRES.flatMap((centre, i) => {
      const home = x + centre;
      return [
        this.add.image(home - 20, 70, 'clouds', 'large_0').setDepth(1).setData({ home, speed: 3 + i }),
        this.add.image(home + 30, 100, 'clouds', 'small_0').setDepth(1).setData({ home, speed: 5 + i }),
      ];
    });
    this.clouds.push(...clouds);
    return [
      this.add.image(x, 0, 'room_1_sky').setOrigin(0),
      ...clouds,
      // Named, because Phaser would otherwise pick one of the strips cut from this picture.
      this.add.image(x, 0, 'room_2_wall', '__BASE').setOrigin(0).setDepth(2),
      this.add.sprite(x, 0, 'bunting').setDepth(4).play('bunting/sway'),
    ];
  }

  override update(_time: number, delta: number) {
    for (const cloud of this.clouds) {
      cloud.x += (cloud.getData('speed') * delta) / 1000;
      const home = cloud.getData('home') as number;
      if (cloud.x > home + 74) cloud.x = home - 74;
    }
  }
}
