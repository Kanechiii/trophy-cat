import { expect, it } from 'vitest';
import { slices } from '../src/art/slices';

const EDGES = { left: 8, right: 8, top: 8, bottom: 8 };
const CELL = { width: 24, height: 24 };

it.each([[176, 186], [140, 28], [60, 20], [24, 24]])('covers a panel of %i by %i exactly once', (width, height) => {
  const covered = new Uint8Array(width * height);
  for (const { to } of slices(CELL, { width, height }, EDGES)) {
    for (let y = to.y; y < to.y + to.height; y++) for (let x = to.x; x < to.x + to.width; x++) covered[y * width + x]!++;
  }
  expect(covered.every((times) => times === 1)).toBe(true);
});

it('never stretches a corner', () => {
  const corners = slices(CELL, { width: 176, height: 186 }, EDGES).filter(({ from }) => from.x !== 8 && from.y !== 8);
  expect(corners).toHaveLength(4);
  for (const { from, to } of corners) expect([to.width, to.height]).toEqual([from.width, from.height]);
});

it('leaves out a middle without a size', () => {
  expect(slices(CELL, { width: 16, height: 16 }, EDGES)).toHaveLength(4);
});
