import * as Phaser from 'phaser';
import { GOAL_LINE, type Track } from '../art/goal';
import { goalAt, goalFilled } from '../game/boothgoal';
import { WIDTH } from '../game/screen';

const GROW_SECONDS = 1.2;
const PIECES = 70;
const CONFETTI_SECONDS = 4;
const COLOURS = [0x00aeef, 0xffffff, 0xffd23f, 0xe35d7c];

/** What is in the bar: blue for what was there, and gold for the trophies that just came in. A `plain` one is all blue. */
export class GoalFill extends Phaser.GameObjects.Container {
  private readonly old: Phaser.GameObjects.Image;
  private readonly fresh: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private readonly track: Track, private readonly before: number, private readonly after: number, private readonly plain = false) {
    super(scene);
    const slice = (frame: string) => scene.add.image(0, track.y, 'goal_fill', frame).setOrigin(0, 0);
    this.add([this.old = slice('blue_0'), this.fresh = slice('gold_0')]);
    scene.add.existing(this);
    this.grow(0);
  }

  /** `time` counts from the first trophy that goes in. Returns the total so far. */
  grow(time: number): number {
    const share = Phaser.Math.Easing.Cubic.Out(Phaser.Math.Clamp(time / GROW_SECONDS, 0, 1));
    const now = Math.round(this.before + (this.after - this.before) * share);
    const goal = goalAt(now);
    // Nothing was in a bar that these trophies started.
    const start = goalAt(this.before);
    const blue = this.plain ? goal.share : start.goal === goal.goal ? start.share : 0;
    const { x, width, height } = this.track;
    const [from, to] = [Math.round(width * blue), Math.round(width * goal.share)];
    this.old.setPosition(x, this.old.y).setDisplaySize(from, height).setVisible(from > 0);
    this.fresh.setPosition(x + from, this.fresh.y).setDisplaySize(Math.max(1, to - from), height).setVisible(to > from);
    return now;
  }
}

/** The booth goal in one line. It fills up, and celebrates when these trophies made it full. */
export class GoalBar extends Phaser.GameObjects.Container {
  private readonly fill: GoalFill;
  private readonly number: Phaser.GameObjects.BitmapText;
  private readonly party: Phaser.GameObjects.Container;
  private readonly filled: number | null;
  readonly confetti: Phaser.GameObjects.Container;
  private seen = Infinity;

  constructor(scene: Phaser.Scene, size: keyof typeof GOAL_LINE, before: number, after: number) {
    const { sheet, x, y, track, number } = GOAL_LINE[size];
    super(scene, x, y);
    this.filled = goalFilled(before, after);
    const words = (at: number, text: string) => scene.add.bitmapText(at, -1, 'bold_ink', text).setLetterSpacing(-2);
    // A full bar stays full here. The rest counts for the next one.
    this.fill = new GoalFill(scene, track, before, this.filled ?? after);
    this.number = words(number, '').setOrigin(1, 0.5);
    this.party = scene.add.container(0, 0, [scene.add.image(0, 0, sheet, 'full_0'), words(0, `GOAL! ${(this.filled ?? 0).toLocaleString('en-US')} TROPHIES SAVED!`).setOrigin(0.5)]);
    this.add([scene.add.image(0, 0, sheet, 'still_0'), this.fill, this.number, this.party]);
    scene.add.existing(this);
    this.confetti = scene.add.container(0, 0, this.filled === null ? [] : Array.from({ length: PIECES }, (_, i) => scene.add.rectangle(0, 0, 3, i % 3 ? 3 : 5, COLOURS[i % COLOURS.length])));
    this.grow(-1);
    // Coming back from the name page is no second party.
    this.seen = Infinity;
  }

  /** `time` counts from the first trophy that goes in. True once, when the bar gets full. */
  grow(time: number): boolean {
    const now = this.fill.grow(time);
    this.number.setText(`${now.toLocaleString('en-US')}/${goalAt(now).goal.toLocaleString('en-US')}`);
    const party = time - GROW_SECONDS;
    this.party.setVisible(this.filled !== null && party >= 0);
    this.rain(party);
    const first = this.party.visible && this.seen < GROW_SECONDS;
    this.seen = time;
    return first;
  }

  /** Every piece knows its own way down, so nothing has to be made or remembered. */
  private rain(time: number) {
    this.confetti.setVisible(this.filled !== null && time >= 0 && time < CONFETTI_SECONDS);
    if (!this.confetti.visible) return;
    this.confetti.each((piece: Phaser.GameObjects.Rectangle) => {
      const i = this.confetti.getIndex(piece);
      const [across, speed, late] = [(i * 0.618) % 1, 90 + ((i * 37) % 70), ((i * 0.37) % 1) * 1.2];
      piece.setPosition(Math.round(across * (WIDTH + 60) - 30 + Math.sin(time * 3 + i) * 8), Math.round(-30 + (time - late) * speed * 1.6));
    });
  }
}
