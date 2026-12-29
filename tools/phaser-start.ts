import type { Plugin } from 'vite';

const CHANGES = [
  // Every browser that can run the game knows these blend modes, and Phaser never uses the second answer.
  ['CanvasFeatures.supportNewBlendModes = checkBlendMode();', 'CanvasFeatures.supportNewBlendModes = true;'],
  ['CanvasFeatures.supportInverseAlpha = checkInverseAlpha();', ''],
  // A copy of a canvas that is still empty.
  ['this.imageData = this.context.getImageData(0, 0, width, height);', 'this.imageData = this.context.createImageData(width, height);'],
] as const;

/**
 * Phaser tests the canvas as soon as it is loaded, by reading back a pixel that it drew. Safari on a computer that has just
 * started can freeze there for 15 seconds and then fail, and that error stopped the whole game before it began. Phaser also
 * reads back every canvas that it makes, such as the paper of the mood popup. The game needs none of this.
 */
export function withoutReadingPixels(code: string): string {
  for (const [old, now] of CHANGES) {
    if (code.split(old).length !== 2) throw new Error(`This Phaser does not have "${old}". Look for getImageData in it, then change tools/phaser-start.ts.`);
    code = code.replace(old, now);
  }
  return code;
}

export const phaserStart = (): Plugin => ({
  name: 'phaser-start',
  apply: 'build',
  transform: {
    filter: { id: /phaser\.esm\.js$/ },
    handler: (code) => ({ code: withoutReadingPixels(code), map: null }),
  },
});
