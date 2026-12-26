import { describe, expect, it } from 'vitest';
import { Turns } from '../src/game/turns';

const PLACES = ['room', 'aquarium', 'rooftop', 'space', 'train', 'arena'];

describe('Turns', () => {
  it('never gives the same one three times in a row', () => {
    const turns = new Turns(PLACES);
    const picks = Array.from({ length: 5000 }, () => turns.next());
    expect(picks.some((p, i) => i > 1 && p === picks[i - 1] && p === picks[i - 2])).toBe(false);
  });

  it('does give the same one twice in a row, and uses them all', () => {
    const turns = new Turns(PLACES);
    const picks = Array.from({ length: 5000 }, () => turns.next());
    expect(picks.some((p, i) => i > 0 && p === picks[i - 1])).toBe(true);
    for (const place of PLACES) expect(picks.filter((p) => p === place).length).toBeGreaterThan(600);
  });

  it('moves on when the dice always say the same', () => {
    const turns = new Turns(PLACES, () => 0);
    expect([1, 2, 3, 4].map(() => turns.next())).toEqual(['room', 'room', 'aquarium', 'room']);
  });

  it('copes with one choice, a dice roll of 1, and refuses none', () => {
    const one = new Turns(['room'], () => 1);
    expect([1, 2, 3].map(() => one.next())).toEqual(['room', 'room', 'room']);
    expect(new Turns(PLACES, () => 1).next()).toBe('arena');
    expect(() => new Turns([])).toThrow();
  });
});
