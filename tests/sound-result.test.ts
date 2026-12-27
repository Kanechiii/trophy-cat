import { describe, expect, it } from 'vitest';
import { AT, GOAL, SHARE_AT, TURN, cuesBetween, resultCues } from '../src/sound/result';
import { SOUNDS } from '../src/sound/effects';

const player = { score: 12_000, saved: 30, lines: 4, first: false };
const names = (facts: Partial<typeof player> = {}) => resultCues({ ...player, ...facts }).map(({ cue }) => cue.sound);

describe('the sounds of the result', () => {
  it('only uses sounds that exist, and all of them come before the next player', () => {
    for (const { at, cue } of resultCues({ ...player, first: true })) {
      expect(SOUNDS[cue.sound]).toBeDefined();
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(9);
    }
  });

  it('ticks while the points count, and says at the end if that was good', () => {
    const ticks = resultCues(player).filter(({ cue }) => cue.sound === 'count');
    expect(ticks[0]!.at).toBe(AT.points);
    expect(ticks.at(-1)!.at).toBeLessThan(AT.counted);
    expect(names({ score: -200 })).toContain('lose');
    expect(names()).not.toContain('lose');
    expect(names({ score: 0 })).not.toContain('count');
  });

  it('keeps the fanfare for the first place', () => {
    expect(names()).not.toContain('fanfare');
    expect(resultCues({ ...player, first: true }).find(({ cue }) => cue.sound === 'fanfare')!.at).toBe(GOAL.at + GOAL.seconds);
  });

  it('fills the booth goal with a few notes, never one for every trophy', () => {
    const notes = resultCues(player).filter(({ cue }) => cue.sound === 'blip');
    expect(notes).toHaveLength(8);
    expect(notes[0]!.at).toBe(SHARE_AT);
    expect(names({ saved: 0 })).not.toContain('blip');
  });

  it('turns the card, writes every line of the report and stamps the title', () => {
    const later = resultCues(player).filter(({ at }) => at >= TURN.at).map(({ cue }) => cue.sound);
    expect(later).toEqual(['flip', 'key', 'key', 'key', 'key', 'stamp', 'combo']);
  });

  it('plays each one once, whatever the frame rate, and none again after the name page', () => {
    const cues = resultCues(player);
    let heard = 0;
    for (let t = 0, before = 0; t < 10; before = t, t += 0.037) heard += cuesBetween(cues, before, t).length;
    expect(heard).toBe(cues.length);
    expect(cuesBetween(cues, 10, 16)).toEqual([]);
  });
});
