import { describe, expect, it } from 'vitest';
import { MOODS } from '../src/game/score';
import { LEVELS, SONG_STEPS, STEPS_IN_BAR, musicLevel, notesAt, stepSeconds, type Level } from '../src/sound/song';

const levels = Array.from({ length: LEVELS }, (_, i) => i);
const song = (level: Level) => Array.from({ length: SONG_STEPS }, (_, step) => notesAt(level, step));

describe('the level', () => {
  it('rises at every mood, once more when it is half warm, and for the finale', () => {
    const climb = MOODS.flatMap((_, mood) => [0, 0.49, 0.5, 1].map((heat) => musicLevel({ mood, heat, finale: false })));
    expect(climb).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 8]);
    expect(musicLevel({ mood: 4, heat: 1, finale: true })).toBe(LEVELS - 1);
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
