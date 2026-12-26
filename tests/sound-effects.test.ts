import { describe, expect, it } from 'vitest';
import { RATE, SOUNDS, makeSound, type SoundName } from '../src/sound/effects';

const names = Object.keys(SOUNDS) as SoundName[];
const loudest = (s: Float32Array) => s.reduce((most, v) => Math.max(most, Math.abs(v)), 0);

/** Share of the energy above a frequency, from a plain Fourier sum over the loudest stretch. */
function brightness(sound: Float32Array, split: number): number {
  const size = 1024;
  let from = 0;
  sound.forEach((v, i) => { if (Math.abs(v) > Math.abs(sound[from]!)) from = i; });
  const part = Float32Array.from({ length: size }, (_, i) => (sound[from + i] ?? 0) * Math.sin((Math.PI * i) / size) ** 2);
  let low = 0;
  let high = 0;
  for (let bin = 1; bin < size / 2; bin += 2) {
    let re = 0;
    let im = 0;
    part.forEach((v, i) => { re += v * Math.cos((2 * Math.PI * bin * i) / size); im += v * Math.sin((2 * Math.PI * bin * i) / size); });
    if ((bin * RATE) / size > split) high += re * re + im * im;
    else low += re * re + im * im;
  }
  return high / (low + high);
}

describe.each(names)('%s', (name) => {
  it('can be heard, never clips, and starts and ends without a click', () => {
    for (let take = 0; take < SOUNDS[name].takes; take++) {
      const sound = makeSound(name, take);
      expect(sound.every(Number.isFinite)).toBe(true);
      expect(loudest(sound)).toBeGreaterThan(0.05);
      expect(loudest(sound)).toBeLessThanOrEqual(0.9);
      expect(Math.abs(sound[0]!)).toBeLessThan(0.02);
      expect(Math.abs(sound[sound.length - 1]!)).toBeLessThan(0.01);
      expect(sound.length / RATE).toBeLessThanOrEqual(3);
    }
  });
});

it('makes the same take every time, and different takes for repeats', () => {
  expect(makeSound('drop_metal', 0)).toEqual(makeSound('drop_metal', 0));
  expect(makeSound('drop_metal', 0)).not.toEqual(makeSound('drop_metal', 1));
});

it('reacts at once: click, catch and drop sounds peak within 30 ms', () => {
  for (const name of ['click', 'tap', 'catch_metal', 'drop_metal', 'drop_wood', 'drop_stone', 'drop_soft'] as const) {
    const sound = makeSound(name, 0);
    expect(loudest(sound.subarray(0, RATE * 0.03)), name).toBeGreaterThan(loudest(sound) * 0.5);
  }
});

it('gives metal a brighter crash than yarn', () => {
  expect(brightness(makeSound('drop_metal', 0), 1000)).toBeGreaterThan(brightness(makeSound('drop_soft', 0), 1000) + 0.2);
});
