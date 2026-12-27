import * as Phaser from 'phaser';
import { tumbleFrame } from '../art/sprites';
import { GRAVITY, JUMPS, flight } from '../game/aftermath';
import { decoyPath, DECOYS, swingAt, type DecoyKind } from '../game/decoys';
import type { RoundState } from '../game/round';
import { FLOOR_Y, HEIGHT, SHELF_Y, WIDTH } from '../game/screen';

/** What it says over a wrong click. */
const WORDS: Record<DecoyKind, string> = {
  yarn: 'JUST YARN!', glass: 'NOT THE GLASS!', cactus: 'OUCH! PRICKLY!', fishbowl: 'SPLASH!', papers: 'NOT THE PAPERS!', alarm: 'WRONG CLOCK!', cardboard: 'JUST CARDBOARD!',
};
/** After a click, sheets sail down from the stack, and near the two sides, clear of the middle of the desk. */
const SHEETS = { stack: 5, each: 4, reach: 74, speed: 215, slow: 78, apart: 0.05, sway: 20, swing: 5.2 };
/** The cat gets bigger for a moment. */
const PUFF = { scale: 1.12, milliseconds: 130, hold: 420 };
/** Seconds the yarn ball stays pressed flat after a bounce. */
const PRESSED = 0.09;
/** The clock shakes on the floor for this long before it falls apart. */
const LAST_RING = 0.45;
/** The toy fish flops on the spot, and is gone after this many seconds. */
const FISH_RESTS = 0.6;
const TURN = Math.PI * 2;

type Depths = { thing: number; over: number; floor: number };
type Sprite = Phaser.GameObjects.Sprite;
/** Moves one loose piece. `age` is in seconds. False when it is done. */
type Move = (sprite: Sprite, age: number, seconds: number) => boolean;
type Piece = { sprite: Sprite; move: Move; age: number };

const frameOf = (clip: string, turn: number) => `${clip}_${(((Math.floor((turn / TURN) * 16) % 16) + 16) % 16)}`;

/** Draws the one thing that is in the air to trick people, and what happens when somebody clicks it or it lands. */
export class Distractions {
  private readonly thing: Sprite;
  private pieces: Piece[] = [];
  private readonly clips = new Set<Sprite>();

  constructor(private readonly scene: Phaser.Scene, private readonly depths: Depths, private readonly cat: Sprite) {
    this.thing = scene.add.sprite(0, 0, 'glass', 'still_0').setDepth(depths.thing).setVisible(false);
  }

  setTint(tint: number) {
    this.thing.setTint(tint);
  }

  draw(decoy: RoundState['decoy'], seconds: number) {
    this.thing.setVisible(!!decoy);
    if (decoy) this.thing.setTexture(decoy.kind, this.frame(decoy)).setPosition(Math.round(decoy.x), Math.round(decoy.y));
    // Pieces may add others while they move.
    for (const piece of [...this.pieces]) {
      piece.age += seconds;
      if (piece.age >= 0 && !piece.move(piece.sprite.setVisible(true), piece.age, seconds)) this.remove(piece);
    }
  }

  /** Somebody clicked it. Returns the words for it. */
  hit(kind: DecoyKind, x: number, y: number): string {
    if (kind === 'yarn') this.bounce(x, y);
    else if (kind === 'glass') {
      this.once('effects', 'effects/splash', x, y - 8);
      this.pour(x, y, 9);
      this.wet('small', x, flight(y));
    } else if (kind === 'cactus') {
      this.once('boom', 'boom/out', x, y);
      this.puff();
    } else if (kind === 'fishbowl') {
      this.once('pops', 'pops/fishbowl', x, y);
      this.once('wave', 'wave/out', x, SHELF_Y);
      this.pour(x, y, 14);
      this.wet('large', x, flight(y));
      this.fish(x, y);
    } else if (kind === 'papers') this.scatter(x, y);
    else this.once('pops', `pops/${kind}`, x, y);
    return WORDS[kind];
  }

  /** It reached the floor by itself. */
  landed(kind: DecoyKind, x: number) {
    if (kind === 'yarn') this.bounce(x, FLOOR_Y);
    else if (kind === 'glass') {
      this.once('effects', 'effects/splash', x, FLOOR_Y - 10);
      this.wet('small', x);
    } else if (kind === 'cactus') this.once('pops', 'pops/cactus', x, FLOOR_Y);
    else if (kind === 'fishbowl') {
      this.once('pops', 'pops/fishbowl', x, FLOOR_Y);
      this.wet('large', x);
      this.fish(x, FLOOR_Y);
    } else if (kind === 'papers') for (let i = 0; i < 3; i++) this.settle(x + (i - 1) * 15, i * 0.05, (i - 1) * 46);
    else if (kind === 'alarm') this.lastRing(x);
    else this.once('pops', `pops/${kind}`, x, FLOOR_Y);
  }

  clear() {
    this.thing.setVisible(false);
    for (const piece of [...this.pieces]) this.remove(piece);
    for (const clip of this.clips) clip.destroy();
    this.clips.clear();
    this.scene.tweens.killTweensOf(this.cat);
    this.cat.setScale(1);
  }

  private frame({ kind, time }: { kind: DecoyKind; time: number }): string {
    const share = time / DECOYS[kind].seconds;
    if (kind === 'papers') return frameOf('tumble', swingAt(share));
    // It shakes 24 times a second and never spins, so it is clear that it rings.
    if (kind === 'alarm') return `tumble_${Math.floor(time * 24) % 16}`;
    const { touch } = decoyPath(kind, share);
    // Flat where it touches the shelf, and long as it leaves.
    if (touch !== undefined && touch < 0.05) return touch < 0.018 ? 'squash_1' : touch < 0.034 ? 'squash_0' : 'stretch_0';
    return tumbleFrame(time * 3);
  }

  // ---- what happens afterwards ----

  /** The ball jumps away over the floor, flatter and lower each time, and comes undone. */
  private bounce(x: number, y: number) {
    const { first, again } = JUMPS.yarn!;
    const way = x < WIDTH / 2 ? 1 : -1;
    let [up, landed, since] = [first, 0, Infinity];
    this.add('yarn', 'still_0', x, y, this.depths.over, (ball, age, seconds) => {
      since += seconds;
      up -= GRAVITY * seconds;
      ball.x += way * 42 * seconds;
      ball.y -= up * seconds;
      if (ball.y >= FLOOR_Y && up < 0) {
        ball.y = FLOOR_Y;
        if (landed === again.length) {
          this.once('pops', 'pops/yarn', ball.x, FLOOR_Y);
          return false;
        }
        up = again[landed++]!;
        since = 0;
      }
      ball.setFrame(since < PRESSED / 2 ? 'squash_1' : since < PRESSED ? 'squash_2' : since < PRESSED * 1.6 ? 'stretch_0' : frameOf('tumble', way * age * 9));
      return true;
    });
  }

  /** Water falls out of the broken glass. */
  private pour(x: number, y: number, many: number) {
    for (let i = 0; i < many; i++) {
      const across = Phaser.Math.Between(-46, 46);
      let up = Phaser.Math.Between(-10, 70);
      this.add('drops', `fall_${i % 3}`, x + Phaser.Math.Between(-7, 7), y + Phaser.Math.Between(-6, 6), this.depths.over, (drop, _age, seconds) => {
        up -= GRAVITY * seconds;
        drop.x += across * seconds;
        drop.y -= up * seconds;
        return drop.y < FLOOR_Y;
      });
    }
  }

  /** The splash on the floor, and a puddle that dries. It lies behind the trophies that fall. */
  private wet(size: 'small' | 'large', x: number, wait = 0) {
    this.add('splat', `${size}_0`, x, FLOOR_Y, this.depths.floor, (sprite) => {
      this.once('splat', `splat/${size}`, sprite.x, FLOOR_Y, this.depths.floor);
      return false;
    }, wait);
  }

  /** The wind-up fish jumps out, flops over the floor with its key turning, and hops off. */
  private fish(x: number, y: number) {
    const { first, again } = JUMPS.fishbowl!;
    const way = x < WIDTH / 2 ? 1 : -1;
    let [up, landed, rested] = [first, 0, 0];
    this.add('toy_fish', 'flop_0', x, y - 6, this.depths.over, (fish, age, seconds) => {
      fish.setFrame(`flop_${Math.floor(age * 16) % 8}`).setFlipX(way < 0);
      if (rested) {
        rested += seconds;
        fish.setAlpha(Phaser.Math.Clamp((FISH_RESTS - rested) / 0.2, 0, 1));
        return rested < FISH_RESTS;
      }
      up -= GRAVITY * seconds;
      fish.x += way * 48 * seconds;
      fish.y -= up * seconds;
      if (fish.y >= FLOOR_Y && up < 0) {
        fish.y = FLOOR_Y;
        if (landed < again.length) up = again[landed++]!;
        else rested = seconds;
      }
      return true;
    });
  }

  /** The stack comes apart, and more sheets sail down at both sides. */
  private scatter(x: number, y: number) {
    for (let i = 0; i < SHEETS.stack; i++) this.sail(x + (i - 2) * 9, y - Math.abs(i - 2) * 4, i * 1.3, SHEETS.slow, 0, (i - 2) * 26);
    for (let i = 0; i < SHEETS.each * 2; i++) {
      const at = Phaser.Math.Between(16, SHEETS.reach);
      this.sail(i % 2 ? WIDTH - at : at, -22, i * 1.7, SHEETS.speed, i * SHEETS.apart);
    }
  }

  /** A sheet falls like paper: it swings from side to side, leans into every swing and hangs at its ends. Every third one turns over too. */
  private sail(x: number, y: number, phase: number, speed: number, wait: number, across = 0) {
    const clip = Math.round(phase * 10) % 3 ? 'sail' : 'turn';
    const start = Math.sin(phase);
    this.add('paper', `${clip}_0`, x, y, this.depths.over, (sheet, age, seconds) => {
      const angle = phase + age * SHEETS.swing;
      sheet.x = x + across * Math.min(age, 1) + SHEETS.sway * (Math.sin(angle) - start);
      sheet.y += speed * (1 + 0.75 * Math.cos(2 * angle)) * seconds;
      sheet.setFrame(frameOf(clip, angle));
      // The slow ones end on the floor, and the others leave the screen.
      if (speed === SHEETS.slow && sheet.y >= FLOOR_Y) {
        this.settle(sheet.x, 0, 0);
        return false;
      }
      return sheet.y < HEIGHT + 24;
    }, wait);
  }

  /** A sheet slides over the floor and lies there for a moment. */
  private settle(x: number, wait: number, slide: number) {
    this.add('paper', 'flat_0', x, FLOOR_Y - 8, this.depths.floor, (sheet, age) => {
      sheet.x = x + slide * Phaser.Math.Easing.Cubic.Out(Math.min(1, age / 0.4));
      sheet.setAlpha(Phaser.Math.Clamp((1.1 - age) / 0.25, 0, 1));
      return age < 1.1;
    }, wait);
  }

  /** The clock keeps ringing on the floor, hops about, and falls apart. */
  private lastRing(x: number) {
    this.add('alarm', 'tumble_0', x, FLOOR_Y, this.depths.over, (clock, age) => {
      clock.setFrame(`tumble_${Math.floor(age * 28) % 16}`).setPosition(x + (Math.floor(age * 28) % 2 ? 1 : -1), FLOOR_Y - Math.round(Math.abs(Math.sin(age * 21)) * 5));
      if (age < LAST_RING) return true;
      this.once('pops', 'pops/alarm', x, FLOOR_Y);
      return false;
    });
  }

  private puff() {
    this.scene.tweens.killTweensOf(this.cat);
    this.cat.setScale(1);
    this.scene.tweens.add({ targets: this.cat, scale: PUFF.scale, duration: PUFF.milliseconds, hold: PUFF.hold, yoyo: true, ease: 'Back.easeOut', onComplete: () => this.cat.setScale(1) });
  }

  // ---- loose sprites ----

  private add(sheet: string, frame: string, x: number, y: number, depth: number, move: Move, wait = 0) {
    this.pieces.push({ sprite: this.scene.add.sprite(x, y, sheet, frame).setDepth(depth).setVisible(false), move, age: -wait });
  }

  private remove(piece: Piece) {
    this.pieces = this.pieces.filter((other) => other !== piece);
    piece.sprite.destroy();
  }

  /** Plays a clip and goes. */
  private once(sheet: string, clip: string, x: number, y: number, depth = this.depths.over) {
    const sprite = this.scene.add.sprite(Math.round(x), Math.round(y), sheet).setDepth(depth).play(clip);
    this.clips.add(sprite);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.clips.delete(sprite);
      sprite.destroy();
    });
  }
}
