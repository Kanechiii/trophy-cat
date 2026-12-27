import { describe, expect, it } from 'vitest';
import { CLOCKS, FINALE_AT, LONGEST, PACE, fallSecondsAt, heatAt, moodAt, moodBy } from '../src/game/pace';
import { MOODS } from '../src/game/score';
import { clockFace } from '../src/game/clockface';

const moods = MOODS.map((_, mood) => mood);

describe('the pace', () => {
  it('fits every mood and the finale into less than three minutes', () => {
    expect(PACE.seconds).toBe(120);
    expect(LONGEST).toBe(150);
    expect(PACE.moodsBy).toHaveLength(MOODS.length);
    const starts = [...moods.map(moodBy), FINALE_AT, PACE.seconds];
    for (let i = 1; i < starts.length; i++) expect(starts[i]! - starts[i - 1]!).toBeGreaterThanOrEqual(15);
  });

  it('drops a clock in every mood after the first, worth 3, 5, 2 and 6 seconds, and none near the finale', () => {
    const worth = [0, 3, 5, 2, 6];
    for (const { at, seconds } of CLOCKS) expect(seconds).toBe(worth[moodAt(0, at)]);
    expect(new Set(CLOCKS.map(({ at }) => moodAt(0, at)))).toEqual(new Set([1, 2, 3, 4]));
    expect(CLOCKS.at(-1)!.at).toBeLessThan(FINALE_AT - 5);
  });

  it('takes the mood from the score or the time, whichever is further', () => {
    expect(moods.map((mood) => moodAt(0, moodBy(mood)))).toEqual(moods);
    expect(moodAt(0, moodBy(1) - 0.1)).toBe(0);
    expect(MOODS.map(({ from }) => moodAt(from, 0))).toEqual(moods);
    expect(moodAt(MOODS[1]!.from, moodBy(3))).toBe(3);
  });

  it('warms up inside a mood and stays between 0 and 1', () => {
    expect(heatAt(1, moodBy(1), moodBy(1))).toBe(0);
    expect(heatAt(1, moodBy(1), moodBy(2))).toBe(1);
    expect(heatAt(4, 60, FINALE_AT)).toBe(1);
    expect(heatAt(4, 60, PACE.seconds)).toBe(1);
    // A mood that starts after its successor was due must not divide by zero.
    expect(heatAt(1, 100, 100)).toBe(0);
  });

  it('only ever makes trophies fall faster', () => {
    const steps = moods.flatMap((mood) => [0, 0.5, 1].map((heat) => fallSecondsAt(mood, heat, 0)));
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeLessThanOrEqual(steps[i - 1]!);
  });

  it('dares a player on a long run, but only as Boss Cat and never beyond what a hand can do', () => {
    expect(fallSecondsAt(3, 1, 50)).toBe(fallSecondsAt(3, 1, 0));
    expect(fallSecondsAt(4, 1, 10)).toBeLessThan(fallSecondsAt(4, 1, 0));
    expect(fallSecondsAt(4, 1, 999)).toBeGreaterThanOrEqual(0.6 - 1e-9);
  });
});

describe('the face of the clock', () => {
  const read = (left: number) => clockFace(left).map(({ mark }) => (mark === 10 ? ':' : mark)).join('');

  it('shows minutes and seconds, then only seconds', () => {
    expect([150, 149.2, 90, 60.4, 60, 59.9, 59, 9.1, 0.2, 0, -1].map(read)).toEqual(['2:30', '2:30', '1:30', '1:01', '1:00', '1:00', '59', '10', '1', '0', '0']);
  });

  it('stays in the middle of the face and inside it', () => {
    for (let left = 0; left <= LONGEST; left++) {
      const half = left < 60 ? 3.5 : 2.5;
      for (const { x } of clockFace(left)) expect(Math.abs(x) + half).toBeLessThanOrEqual(11);
    }
  });
});
