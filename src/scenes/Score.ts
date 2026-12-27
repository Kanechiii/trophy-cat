import * as Phaser from 'phaser';
import { Points, pointsText } from './Points';

/** The number runs to the new score in this many seconds. */
const RUN = 0.35;
/** After points were lost, the number stays red this long. Below zero it is always red. */
const RED_SECONDS = 0.7;

/** The points at the top left. They run up with a hop, and down with a shake. */
export class Score {
  readonly box: Phaser.GameObjects.Container;
  private readonly number: Points;
  private readonly times: Points;
  private from = 0;
  private to = 0;
  private age = RUN;
  private red = 0;
  private lastTimes = 'X1';

  constructor(private readonly scene: Phaser.Scene, x: number, y: number, depth: number) {
    this.number = new Points(scene, 0, 0, '*0', 'gold');
    this.times = new Points(scene, 100, 0, 'X1', 'blue');
    this.box = scene.add.container(x, y, [this.number, this.times]).setDepth(depth);
  }

  /** A new round starts from nothing. */
  reset() {
    [this.from, this.to, this.age, this.red] = [0, 0, RUN, 0];
    this.lastTimes = 'X1';
    this.scene.tweens.killTweensOf([this.number, this.times]);
    this.number.setPosition(0, 0).write('*0', 'gold');
    this.times.setPosition(this.times.x, 0).write('X1');
  }

  update(seconds: number, score: number, times: number) {
    if (score !== this.to) this.change(score);
    this.age += seconds;
    this.red -= seconds;
    const share = Phaser.Math.Easing.Cubic.Out(Math.min(1, this.age / RUN));
    const shown = Math.round(Phaser.Math.Linear(this.from, this.to, share));
    const text = `*${pointsText(shown)}`;
    this.number.write(text, shown < 0 || this.red > 0 ? 'red' : 'gold');
    // Beside the number, however long it gets.
    this.times.x = Math.max(76, text.length * 9 + 14);
    const worth = `X${times}`;
    if (worth === this.lastTimes) return;
    this.lastTimes = worth;
    this.times.write(worth);
    this.hop(this.times, 6);
  }

  private change(score: number) {
    const down = score < this.to;
    // From what is on the screen now, so points that come quickly never make it jump.
    this.from = Phaser.Math.Linear(this.from, this.to, Phaser.Math.Easing.Cubic.Out(Math.min(1, this.age / RUN)));
    this.to = score;
    this.age = 0;
    this.scene.tweens.killTweensOf(this.number);
    this.number.setPosition(0, 0);
    this.red = down ? RED_SECONDS : 0;
    if (!down) return this.hop(this.number, 4);
    this.scene.tweens.add({ targets: this.number, x: { from: -4, to: 4 }, duration: 55, yoyo: true, repeat: 3, onComplete: () => this.number.setX(0) });
  }

  private hop(target: Points, height: number) {
    this.scene.tweens.add({ targets: target, y: { from: -height, to: 0 }, duration: 260, ease: 'Bounce.easeOut' });
  }
}
