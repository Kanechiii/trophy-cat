import { describe, expect, it } from 'vitest';
import { HEIGHT, PUSH_REACH, SLOTS, WIDTH, fitView, wholeZoom } from '../src/game/screen';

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

describe('fitView', () => {
  const sizes = [[1280, 720], [1366, 768], [1366, 650], [1440, 900], [1536, 730], [1600, 900], [1920, 950], [1920, 1080], [1920, 1200], [2560, 1440], [3440, 1440], [3840, 2160], [1024, 768], [800, 600], [500, 300], [300, 900], [0, 0]] as const;

  it('covers the whole window and always holds the whole game', () => {
    for (const [w, h] of sizes) {
      for (const ratio of [1, 1.25, 1.5, 2]) {
        const v = fitView(w, h, ratio);
        expect(v.width * v.zoom).toBeGreaterThanOrEqual(w - 0.01);
        expect(v.height * v.zoom).toBeGreaterThanOrEqual(h - 0.01);
        expect(v.left).toBeLessThanOrEqual(0);
        expect(v.top).toBeLessThanOrEqual(0);
        expect(v.right).toBeGreaterThanOrEqual(WIDTH);
        expect(v.bottom).toBeGreaterThanOrEqual(HEIGHT);
        for (const n of [v.width, v.height, v.left, v.top]) expect(Number.isInteger(n)).toBe(true);
      }
    }
  });

  it('keeps every game pixel a whole number of screen pixels', () => {
    for (const [w, h] of sizes.filter(([w, h]) => w >= 500 && h >= 300)) {
      for (const ratio of [1, 1.25, 1.5, 2]) expect(fitView(w, h, ratio).zoom * ratio).toBeCloseTo(Math.round(fitView(w, h, ratio).zoom * ratio));
    }
  });

  it('adds nothing at exact sizes', () => {
    expect(fitView(1920, 1080)).toEqual({ zoom: 4, width: 480, height: 270, left: 0, top: 0, right: 480, bottom: 270, edge: 0 });
  });

  it('never asks for a giant canvas', () => {
    for (const [w, h] of [[1, 5000], [5000, 1], [0, 0]] as const) {
      expect(Math.max(fitView(w, h).width, fitView(w, h).height)).toBeLessThanOrEqual(2400);
    }
  });
});
