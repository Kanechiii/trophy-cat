import type * as Phaser from 'phaser';
import { WIDTH } from '../game/screen';

/** The most repeating pictures on screen: two looks of a place, each with its backs, its strips and its floor. */
const MOST_TILES = 10;

/**
 * Phaser has a drawing program for every number of pictures in one batch, and makes each the first time it is needed.
 * That stopped the game for a tenth of a second or more when a new look arrived in the first round. So each program
 * is used once behind the loading page: one picture in the first frame, two in the next, and so on. Pictures that
 * repeat have programs of their own.
 */
export class WarmUp {
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite)[];
  private drawn = 0;

  /** `depth` must be behind something that covers the whole screen. */
  constructor(scene: Phaser.Scene, depth: number) {
    // Without WebGL there are no programs to make.
    const { renderNodes } = scene.game.renderer as Partial<Phaser.Renderer.WebGL.WebGLRenderer>;
    const most = renderNodes?.maxParallelTextureUnits ?? 0;
    // Every picture must be another one, or the batch would hold fewer.
    const pictures = scene.textures.getTextureKeys().slice(0, most);
    const x = (i: number) => WIDTH / 2 + i * 4;
    this.parts = [
      ...pictures.map((key, i) => scene.add.image(x(i), 20, key, '__BASE').setDisplaySize(2, 2)),
      ...pictures.slice(0, MOST_TILES).map((key, i) => scene.add.tileSprite(x(i), 30, 2, 2, key, '__BASE')),
    ];
    for (const part of this.parts) part.setDepth(depth).setVisible(false);
  }

  /** Call this once a frame. True when everything is ready. */
  step(): boolean {
    const next = this.parts[this.drawn++];
    if (next) next.setVisible(true);
    else this.parts.forEach((part) => part.destroy());
    return !next;
  }
}
