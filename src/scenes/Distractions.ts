import * as Phaser from 'phaser';
import { tumbleFrame } from '../art/sprites';
import type { DecoyKind } from '../game/decoys';
import type { RoundState } from '../game/round';
import { FLOOR_Y, HEIGHT, SHELF_Y, WIDTH } from '../game/screen';

/** What it says over a wrong click. */
const WORDS: Record<DecoyKind, string> = {
  yarn: 'JUST YARN!', glass: 'NOT THE GLASS!', cactus: 'OUCH! PRICKLY!', fishbowl: 'SPLASH!', papers: 'NOT THE PAPERS!', alarm: 'WRONG CLOCK!', cardboard: 'JUST CARDBOARD!',
};
/** Loose sheets sail down near the two sides, clear of the middle of the desk. */
const SHEETS = { each: 4, reach: 74, seconds: 1.1, apart: 0.09 };
/** The cat gets bigger for a moment. */
const PUFF = { scale: 1.12, milliseconds: 130, hold: 420 };

/** Draws the one thing that is in the air to trick people, and what a click on it does. */
export class Distractions {
  private readonly thing: Phaser.GameObjects.Sprite;
  private readonly loose = new Set<Phaser.GameObjects.Sprite>();

  constructor(private readonly scene: Phaser.Scene, depth: number, private readonly over: number, private readonly cat: Phaser.GameObjects.Sprite) {
    this.thing = scene.add.sprite(0, 0, 'glass', 'still_0').setDepth(depth).setVisible(false);
  }

  setTint(tint: number) {
    this.thing.setTint(tint);
  }

  draw(decoy: RoundState['decoy']) {
    this.thing.setVisible(!!decoy);
    if (decoy) this.thing.setTexture(decoy.kind, tumbleFrame(decoy.time * 3)).setPosition(Math.round(decoy.x), Math.round(decoy.y));
  }

  /** Somebody clicked it. Returns the words for it. */
  hit(kind: DecoyKind, x: number, y: number): string {
    this.pop(kind, x, y);
    if (kind === 'cactus') this.puff();
    if (kind === 'fishbowl') this.once('wave', 'wave/out', x, SHELF_Y);
    if (kind === 'papers') this.scatter();
    return WORDS[kind];
  }

  /** It reached the floor by itself. */
  landed(kind: DecoyKind, x: number) {
    this.pop(kind, x, FLOOR_Y);
  }

  clear() {
    this.thing.setVisible(false);
    for (const sprite of this.loose) sprite.destroy();
    this.loose.clear();
    this.scene.tweens.killTweensOf(this.cat);
    this.cat.setScale(1);
  }

  private pop(kind: DecoyKind, x: number, y: number) {
    if (kind === 'glass') this.once('effects', 'effects/splash', x, y - 8);
    else this.once('pops', `pops/${kind}`, x, y);
  }

  /** Plays a clip and goes. */
  private once(sheet: string, clip: string, x: number, y: number) {
    const sprite = this.keep(this.scene.add.sprite(Math.round(x), Math.round(y), sheet)).play(clip);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.drop(sprite));
  }

  private puff() {
    this.scene.tweens.killTweensOf(this.cat);
    this.cat.setScale(1);
    this.scene.tweens.add({ targets: this.cat, scale: PUFF.scale, duration: PUFF.milliseconds, hold: PUFF.hold, yoyo: true, ease: 'Back.easeOut', onComplete: () => this.cat.setScale(1) });
  }

  private scatter() {
    for (let i = 0; i < SHEETS.each * 2; i++) {
      const left = i % 2 === 0;
      const x = Phaser.Math.Between(10, SHEETS.reach);
      const sheet = this.keep(this.scene.add.sprite(left ? x : WIDTH - x, -20, 'paper')).setFlipX(!left).play({ key: 'paper/sail', startFrame: i % 8 });
      this.scene.tweens.add({
        targets: sheet, y: HEIGHT + 20, x: sheet.x + (left ? 22 : -22), delay: i * SHEETS.apart * 1000 / 2, duration: SHEETS.seconds * 1000,
        onComplete: () => this.drop(sheet),
      });
    }
  }

  private keep(sprite: Phaser.GameObjects.Sprite) {
    this.loose.add(sprite);
    return sprite.setDepth(this.over);
  }

  private drop(sprite: Phaser.GameObjects.Sprite) {
    this.loose.delete(sprite);
    sprite.destroy();
  }
}
