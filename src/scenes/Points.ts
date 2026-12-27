import * as Phaser from 'phaser';

export type PointsLook = 'gold' | 'red' | 'blue';
/** Each number is 9 pixels after the one before it, so their edges run together. */
const STEP = 9;
const CELL = 15;
/** Points as the player reads them everywhere. */
export const pointsText = (points: number) => points.toLocaleString('en-US');
/** Fewer than none is a dark red on white paper. */
export const RED_INK = 0xa82238;

/** A chunky number with a thick coloured edge. Two layers, so no number covers a part of the one before it. */
export class Points extends Phaser.GameObjects.Container {
  private readonly layers: Phaser.GameObjects.BitmapText[];
  private look: PointsLook;

  /** `side` is where x is: 0 for the left end, 0.5 for the middle and 1 for the right end. */
  constructor(scene: Phaser.Scene, x: number, y: number, text: string, look: PointsLook, private readonly side = 0) {
    super(scene, x, y);
    this.look = look;
    this.layers = ['edge', look].map((name) => scene.add.bitmapText(0, -9, `points_${name}`, '').setLetterSpacing(STEP - CELL));
    this.add(this.layers);
    this.write(text);
    scene.add.existing(this);
  }

  write(text: string, look = this.look) {
    if (look !== this.look) this.layers[1]!.setFont(`points_${look}`);
    this.look = look;
    if (text === this.layers[0]!.text) return this;
    const width = text.length * STEP + CELL - STEP;
    for (const layer of this.layers) layer.setText(text).setX(Math.round(-width * this.side));
    return this;
  }
}
