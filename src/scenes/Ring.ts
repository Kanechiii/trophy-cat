import type * as Phaser from 'phaser';
import type { Spot } from '../game/focus';

export type Box = Spot & { width: number; height: number };

const ARM = 7;
const [INK, WHITE] = [0x04121c, 0xffffff];

/** Whether the player last used the keys. The mouse shows by itself where it points, so then no corners are needed. */
export const input = { keys: false };

/** Four corners around the button or the trophy that the keys would press. They breathe by one pixel. */
export class Ring {
  private readonly drawing: Phaser.GameObjects.Graphics;
  private drawn = '';

  constructor(scene: Phaser.Scene, depth: number) {
    this.drawing = scene.add.graphics().setDepth(depth);
  }

  destroy() {
    this.drawing.destroy();
  }

  /** Call this every frame. `null` is nothing to press. `always` also shows it after the mouse has moved. */
  show(box: Box | null, seconds: number, always = false) {
    if (!box || !(always || input.keys)) return void this.drawing.setVisible(false);
    const out = Math.floor(seconds * 2.5) % 2;
    this.drawing.setVisible(true).setPosition(Math.round(box.x), Math.round(box.y));
    const look = `${box.width} ${box.height} ${out}`;
    if (look === this.drawn) return;
    this.drawn = look;
    this.drawing.clear();
    const [w, h] = [Math.round(box.width / 2) + 2 + out, Math.round(box.height / 2) + 2 + out];
    // The dark edge keeps the corners clear on a light wall and on a dark one.
    for (const [colour, edge] of [[INK, 1], [WHITE, 0]] as const) {
      this.drawing.fillStyle(colour);
      for (const x of [-1, 1]) for (const y of [-1, 1]) {
        const bar = (width: number, height: number) =>
          this.drawing.fillRect((x < 0 ? -w : w - width) - edge, (y < 0 ? -h : h - height) - edge, width + 2 * edge, height + 2 * edge);
        bar(ARM, 2);
        bar(2, ARM);
      }
    }
  }
}
