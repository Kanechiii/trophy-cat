import { describe, expect, it } from 'vitest';
import { HEIGHT, PUSH_REACH, SLOTS, WIDTH, wholeZoom } from '../src/game/screen';

describe('wholeZoom', () => {
  it('uses whole numbers so every pixel is the same size', () => {
    expect(wholeZoom(1920, 1080)).toBe(4);
    expect(wholeZoom(1919, 1080)).toBe(3);
    expect(wholeZoom(WIDTH, HEIGHT)).toBe(1);
  });
  it('counts real screen pixels on scaled displays', () => {
    expect(wholeZoom(1280, 720, 1.5)).toBeCloseTo(4 / 1.5);
  });
  it('shrinks to fit a screen smaller than the game', () => {
    expect(wholeZoom(240, 400)).toBe(0.5);
  });
});

it('keeps the seven trophies one push apart and on the shelf', () => {
  expect(SLOTS).toHaveLength(7);
  SLOTS.slice(1).forEach((x, i) => expect(x - SLOTS[i]!).toBe(PUSH_REACH));
  expect(SLOTS[0]).toBeGreaterThan(20 + 32);
  expect(SLOTS[6]).toBeLessThan(460 - 32);
});
