import { describe, expect, it } from 'vitest';
import { MOODS, moodFor } from '../src/game/score';
import { LEVELS, SONG_STEPS, STEPS_IN_BAR, musicLevel, notesAt, stepSeconds, type Level } from '../src/sound/song';

const levels = Array.from({ length: LEVELS }, (_, i) => i);
const song = (level: Level) => Array.from({ length: SONG_STEPS }, (_, step) => notesAt(level, step));

describe('the level', () => {
  it('rises at every mood and once more halfway to the next', () => {
    expect([0, 249, 250, 499, 500, 1000, 1500, 2500, 3500, 4750, 5999, 6000, 99999].map(musicLevel)).toEqual([0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 7, 8, 8]);
    MOODS.forEach((mood) => expect(musicLevel(mood.from)).toBe(moodFor(mood.from) * 2));
  });

  it('gets faster and busier every time', () => {
    for (const level of levels.slice(1)) {
      expect(stepSeconds(level)).toBeLessThan(stepSeconds(level - 1));
      expect(song(level).flat().length).toBeGreaterThan(song(level - 1).flat().length);
    }
  });

  it('is slowest and quietest while the cat naps, with no drums', () => {
    expect(stepSeconds('nap')).toBeGreaterThan(stepSeconds(0));
    const nap = song('nap').flat();
    expect(nap.length).toBeGreaterThan(0);
    expect(nap.length).toBeLessThan(song(0).flat().length);
    expect(nap.some((n) => ['kick', 'snare', 'hat'].includes(n.voice))).toBe(false);
  });
});

describe.each([...levels, 'nap'] as Level[])('level %s', (level) => {
  it('loops, never leaves a bar empty, and keeps every note in a range speakers can play', () => {
    expect(notesAt(level, SONG_STEPS)).toEqual(notesAt(level, 0));
    const steps = song(level);
    for (let bar = 0; bar < SONG_STEPS; bar += STEPS_IN_BAR) expect(steps.slice(bar, bar + STEPS_IN_BAR).flat().length).toBeGreaterThan(0);
    for (const note of steps.flat()) {
      expect(note.midi).toBeGreaterThanOrEqual(33);
      expect(note.midi).toBeLessThanOrEqual(96);
      expect(note.steps).toBeGreaterThan(0);
      expect(note.volume).toBeGreaterThan(0);
    }
  });
});
