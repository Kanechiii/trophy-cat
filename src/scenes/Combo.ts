import * as Phaser from 'phaser';
import { comboLook, type ComboLook } from '../game/combo';

/** The cloud goes by itself after this long without another save. */
const SECONDS = 1.3;
/** From the middle of the cloud to the middle of the number. The digits climb like the word does. */
const NUMBER = { x: 44, y: -2, step: 13 };

/** Saves in a row: a small comic cloud under the score. It pops up with a save and soon goes. */
export class Combo {
  readonly box: Phaser.GameObjects.Container;
  private readonly cloud: Phaser.GameObjects.Sprite;
  private readonly number: Phaser.GameObjects.Container;
  private look: ComboLook | null = null;
  private left = 0;

  constructor(private readonly scene: Phaser.Scene, x: number, y: number, depth: number) {
    this.cloud = scene.add.sprite(0, 0, 'combo').setVisible(false);
    this.number = scene.add.container(NUMBER.x, NUMBER.y).setVisible(false);
    this.box = scene.add.container(x, y, [this.cloud, this.number]).setDepth(depth);
  }

  show(saves: number) {
    const look = comboLook(saves);
    if (!look) return;
    // A cloud that is still there only changes its number, so it does not flicker while the player looks for the next trophy.
    if (look !== this.look) this.cloud.setVisible(true).play(`combo/pop_${look}`).chain(`combo/hold_${look}`);
    this.look = look;
    this.left = SECONDS;
    const digits = [...String(saves)];
    this.number.removeAll(true);
    this.number.add(digits.map((digit, i) => {
      const x = (i - (digits.length - 1) / 2) * NUMBER.step;
      return this.scene.add.image(Math.round(x), Math.round(-x * 0.08), 'combo_digits', `${look}_${digit}`);
    }));
    this.number.setVisible(true).setY(NUMBER.y - 5);
    this.scene.tweens.killTweensOf(this.number);
    this.scene.tweens.add({ targets: this.number, y: NUMBER.y, duration: 180, ease: 'Bounce.easeOut' });
  }

  update(seconds: number) {
    if (this.look && (this.left -= seconds) <= 0) this.end();
  }

  /** The cloud blows away. */
  end() {
    if (!this.look) return;
    this.cloud.play(`combo/gone_${this.look}`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.look || this.cloud.setVisible(false));
    this.look = null;
    this.number.setVisible(false);
  }

  clear() {
    this.look = null;
    this.cloud.stop().setVisible(false);
    this.number.setVisible(false);
  }
}
