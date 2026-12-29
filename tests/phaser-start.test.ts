import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { withoutPixelTests } from '../tools/phaser-start';

const phaser = readFileSync('node_modules/phaser/dist/phaser.esm.js', 'utf8');

it('starts Phaser without reading pixels back, which can freeze Safari for 15 seconds and then stop the game', () => {
  const code = withoutPixelTests(phaser);
  // Only the two functions themselves are left, and nobody calls them.
  for (const test of ['checkBlendMode', 'checkInverseAlpha']) {
    expect(phaser.split(test)).toHaveLength(3);
    expect(code.split(test)).toHaveLength(2);
  }
  expect(code).toContain('CanvasFeatures.supportNewBlendModes = true;');
});

it('stops the build when a newer Phaser looks different, so the fix cannot get lost unseen', () => {
  expect(() => withoutPixelTests('something else')).toThrow('tools/phaser-start.ts');
});
