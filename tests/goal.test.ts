import { describe, expect, it } from 'vitest';
import { RESULT_GOAL } from '../src/art/leaderboard';
import { goalText, ordinal } from '../src/game/goal';
import { Shelf, type Entry } from '../src/game/shelf';

const player = (id: string, score: number): Entry => ({ id, name: id, award: 'Best Dive', trophy: 'trophy_star', score, saved: 1, survived: 0, drops: 0, sample: false });
const shelfWith = (...scores: number[]) => {
  const kept = new Map<string, string>();
  const shelf = new Shelf(() => ({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) }), '2027-01-01');
  const players = scores.map((score, i) => player(`P${i}`, score));
  players.forEach((p) => shelf.add(p));
  return { shelf, last: players.at(-1)! };
};
const say = (...scores: number[]) => { const { shelf, last } = shelfWith(...scores); return goalText(shelf, last); };

describe('the next place', () => {
  it('counts to the closest player above', () => {
    expect(say(9000, 5000, 7000, 5800)).toBe('1,200 MORE FOR 2ND PLACE');
    expect(say(9000, 7000, 5800, 5000)).toBe('800 MORE FOR 3RD PLACE');
    expect(say(300, -150)).toBe('450 MORE FOR 1ST PLACE');
  });

  it('takes the shared place when players above have the same score', () => {
    const { shelf, last } = shelfWith(9000, 7000, 7000, 5000);
    expect(shelf.next(last)).toEqual({ points: 2000, rank: 2 });
    // Exactly that many points do reach it.
    last.score += 2000;
    expect(shelf.rank(last)).toBe(2);
  });

  it('cheers at the top, and never counts the samples', () => {
    expect(say(100)).toBe('FIRST SCORE OF THE DAY!');
    expect(say(100, 200)).toBe('YOU ARE IN 1ST PLACE!');
    expect(say(200, 200)).toBe('YOU ARE IN 1ST PLACE!');
  });

  it('writes places the way people say them', () => {
    expect([1, 2, 3, 4, 10, 11, 12, 13, 21, 22, 103, 111, 1000].map(ordinal)).toEqual(['1ST', '2ND', '3RD', '4TH', '10TH', '11TH', '12TH', '13TH', '21ST', '22ND', '103RD', '111TH', '1000TH']);
  });

  it('fits on the ribbon with the longest numbers', () => expect('99,999 MORE FOR 999TH PLACE'.length * 8).toBeLessThanOrEqual(RESULT_GOAL.width));
});
