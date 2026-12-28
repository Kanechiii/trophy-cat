import type * as Phaser from 'phaser';
import { AHEAD, FRONT, JUMP_SECONDS, VISITS, jumpAt, lookAt, nearness, sideOf, stageAt, wander, type Side, type Stage } from '../game/front';

const SHEET = 'cat_front';
/** The other sheet, for a clip that is not in the first one. */
const sheetWith = (clip: string) => (/^(tap|swat)_/.test(clip) ? `${SHEET}_paws` : clip === 'sniff' || clip === 'slide' ? `${SHEET}_glass` : SHEET);
/** Breathing is slow, and the head turns one look at a time. */
const CALM = 0.3;
const TURN_SECONDS = 0.05;
/** The eyes are back in the middle this long before the next move, which starts there. */
const SETTLE_SECONDS = 0.2;
/** A mouse that has not moved for this long is lying still. */
const STILL_SECONDS = 1.5;

/** What stays on the glass: when, from the start of a clip, and where, counted from the cat. */
type Mark = { at: number; sheet: 'glass_print' | 'glass_breath'; clip: 'fade' | 'puff'; x: number; y: number };
const print = (at: number, x: number, y: number): Mark => ({ at, sheet: 'glass_print', clip: 'fade', x, y });
const MARKS: Partial<Record<string, Mark[]>> = {
  tap_left: [print(0.9, -62, -143)],
  tap_right: [print(0.9, 62, -143)],
  sniff: [{ at: 0.35, sheet: 'glass_breath', clip: 'puff', x: 0, y: -112 }],
  slide: [print(1.65, -76, -115), print(1.65, 76, -115)],
};

/**
 * The cat close up, while nobody plays: it jumps off the desk to the glass, follows the mouse pointer and slaps at it.
 * The small cat on the desk hides as long as this one shows.
 */
export class FrontCat {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private marks: Phaser.GameObjects.Sprite[] = [];
  private stage: Stage | null = null;
  /** The clip being played and the marks it has left so far. */
  private playing = '';
  private move = -1;
  private side: Side = 'right';
  private left = 0;
  private look = AHEAD;
  private turnedAt = 0;
  private pointer = { x: FRONT.x, movedAt: -Infinity };
  private clock = 0;
  /** How near the glass a cat is that jumps back because somebody clicked. */
  private leaving: number | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly small: Phaser.GameObjects.Sprite, private readonly depth: number) {
    this.sprite = scene.add.sprite(FRONT.x, FRONT.y, SHEET).setDepth(depth).setVisible(false);
  }

  /** True while the cat is not on the desk. */
  get away() {
    return this.sprite.visible;
  }

  setTint(tint: number) {
    this.sprite.setTint(tint);
  }

  /** The mouse moved to this place. */
  follow(x: number) {
    this.pointer = { x, movedAt: this.clock };
  }

  /** Draws one moment of a visit. */
  update(visit: number, age: number, seconds: number) {
    this.clock += seconds;
    const stage = (this.stage = stageAt(visit, age));
    this.show(stage.at !== 'desk');
    if (stage.at === 'desk') this.onDesk(stage.clip);
    else if (stage.at === 'air') this.jump(stage.way, stage.near);
    else {
      this.sprite.setPosition(FRONT.x, FRONT.y);
      if (stage.clip === 'land') this.play('land');
      else if (stage.clip === 'watch') this.watch(stage.left);
      else this.act(VISITS[visit]![stage.move]!, stage.move);
      this.leaveMarks(stage.age);
    }
  }

  /** Somebody clicked. From wherever it is, the cat turns and jumps back to the desk. Returns the seconds that takes. */
  leave(): number {
    if (this.leaving === null) {
      const near = this.stage ? nearness(this.stage) : 0;
      this.stage = null;
      this.clearMarks();
      if (!near) this.show(false);
      else this.jump('back', (this.leaving = near));
    }
    return (this.leaving ?? 0) * JUMP_SECONDS;
  }

  /** Carries on with the jump back. True at the moment the cat lands on the desk. */
  land(seconds: number): boolean {
    if (this.leaving === null) return false;
    this.leaving -= seconds / JUMP_SECONDS;
    if (this.leaving > 0) {
      this.jump('back', this.leaving);
      return false;
    }
    this.clear();
    return true;
  }

  /** The cat is on the desk again, at once. */
  clear() {
    this.stage = null;
    this.leaving = null;
    this.playing = '';
    this.move = -1;
    this.look = AHEAD;
    this.clearMarks();
    this.show(false);
  }

  private show(front: boolean) {
    this.sprite.setVisible(front);
    this.small.setVisible(!front);
  }

  private onDesk(clip: 'wake' | 'arrive' | 'lie') {
    if (this.playing === clip) return;
    this.playing = clip;
    // Lying down is waking up, backwards.
    if (clip === 'lie') this.small.playReverse('cat_moods/wake').chain('cat_moods/nap');
    else this.small.play(`cat_moods/${clip}`);
  }

  /** Every size of a jump is drawn. The distance picks the frame, so a jump can start and turn round anywhere. */
  private jump(way: 'come' | 'back', near: number) {
    const { step, y } = jumpAt(near);
    this.playing = way;
    this.sprite.stop().setTexture(SHEET, `${way}_${step}`).setPosition(FRONT.x, y);
  }

  private play(clip: string, startFrame = 0) {
    if (this.playing === clip) return;
    this.playing = clip;
    this.left = 0;
    this.sprite.anims.timeScale = clip.startsWith('watch') ? CALM : 1;
    this.sprite.play({ key: `${sheetWith(clip)}/${clip}`, startFrame });
  }

  private watch(left: number) {
    const still = this.clock - this.pointer.movedAt > STILL_SECONDS;
    const goal = left < SETTLE_SECONDS ? AHEAD : still ? wander(this.clock) : lookAt(this.pointer.x);
    const watching = this.playing.startsWith('watch');
    if (!watching) this.look = AHEAD;
    else if (goal !== this.look && this.clock - this.turnedAt >= TURN_SECONDS) {
      this.look += Math.sign(goal - this.look);
      this.turnedAt = this.clock;
    }
    // All five looks breathe alike, so the next one goes on at the same frame.
    this.play(`watch_${this.look}`, watching ? this.sprite.anims.currentFrame!.index - 1 : 0);
  }

  private act(move: (typeof VISITS)[number][number], index: number) {
    if (!('aim' in move)) return this.play(move.clip);
    if (this.move !== index) {
      // The side is chosen once, or the paw would jump with the mouse.
      this.move = index;
      this.side = sideOf(move.aim, this.pointer.x);
      this.playing = '';
    }
    this.play(`${move.clip}_${this.side}`);
  }

  private leaveMarks(age: number) {
    const mark = MARKS[this.playing]?.[this.left];
    if (!mark || age < mark.at) return;
    this.left++;
    const sprite = this.scene.add.sprite(FRONT.x + mark.x, FRONT.y + mark.y, mark.sheet).setDepth(this.depth + 0.5).play(`${mark.sheet}/${mark.clip}`);
    this.marks.push(sprite);
    sprite.once('animationcomplete', () => {
      this.marks = this.marks.filter((other) => other !== sprite);
      sprite.destroy();
    });
  }

  private clearMarks() {
    this.marks.forEach((mark) => mark.destroy());
    this.marks = [];
  }
}
