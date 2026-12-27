import { describe, expect, it } from 'vitest';
import { MOODS, moodFor, savePoints } from '../src/game/score';

describe('MOODS', () => {
  it('uses the moods and values from the design', () => {
    expect(MOODS).toEqual([
      { name: 'Curious', from: 0, points: 1, fallSeconds: 1.5 },
      { name: 'Cheeky', from: 600, points: 2, fallSeconds: 1.2 },
      { name: 'Scheming', from: 2100, points: 3, fallSeconds: 1.05 },
      { name: 'Zoomies', from: 5600, points: 4, fallSeconds: 0.95 },
      { name: 'Boss Cat', from: 11500, points: 5, fallSeconds: 0.9 },
    ]);
  });
});

describe('moodFor', () => {
  it('returns the mood index at the score thresholds', () => {
    expect(moodFor(599)).toBe(0);
    expect(moodFor(600)).toBe(1);
    expect(moodFor(2099)).toBe(1);
    expect(moodFor(2100)).toBe(2);
    expect(moodFor(5599)).toBe(2);
    expect(moodFor(5600)).toBe(3);
    expect(moodFor(11500)).toBe(4);
  });
});

describe('savePoints', () => {
  it('uses elapsed fall progress to calculate how much fall remains', () => {
    expect(savePoints({ fallShare: 0.5, streak: 0, mood: 0, gold: false })).toBe(100);
  });

  it('caps the streak bonus at 40 points', () => {
    const points = (streak: number) => savePoints({ fallShare: 0.5, streak, mood: 0, gold: false });
    expect(points(10)).toBe(140);
    expect(points(50)).toBe(points(10));
  });

  it('multiplies points by the mood and rounds the result', () => {
    expect(savePoints({ fallShare: 0.333, streak: 0, mood: 1, gold: false })).toBe(233);
  });

  it('doubles points for a gold trophy', () => {
    expect(savePoints({ fallShare: 0.5, streak: 0, mood: 0, gold: true })).toBe(200);
  });
});