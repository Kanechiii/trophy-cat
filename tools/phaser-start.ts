import type { Plugin } from 'vite';

/** Every browser that can run the game knows these blend modes, and Phaser never reads the second answer. */
const TESTS = [
  ['CanvasFeatures.supportNewBlendModes = checkBlendMode();', 'CanvasFeatures.supportNewBlendModes = true;'],
  ['CanvasFeatures.supportInverseAlpha = checkInverseAlpha();', ''],
] as const;

/**
 * Phaser tests the canvas as soon as it is loaded, by reading back a pixel that it drew. Safari on a computer that has just
 * started can freeze there for 15 seconds and then fail, and that error stopped the whole game before it began.
 */
export function withoutPixelTests(code: string): string {
  for (const [test, answer] of TESTS) {
    if (code.split(test).length !== 2) throw new Error(`This Phaser does not have "${test}". Look at its src/device/CanvasFeatures.js, then change tools/phaser-start.ts.`);
    code = code.replace(test, answer);
  }
  return code;
}

export const phaserStart = (): Plugin => ({
  name: 'phaser-start',
  apply: 'build',
  transform: {
    filter: { id: /phaser\.esm\.js$/ },
    handler: (code) => ({ code: withoutPixelTests(code), map: null }),
  },
});
