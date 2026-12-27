import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GOAL_LINE, GOAL_PANEL } from '../src/art/goal';
import { BOARD, RESULT_CARD } from '../src/art/leaderboard';
import { BOOTH_GOAL, goalAt, goalFilled } from '../src/game/boothgoal';
import { HEIGHT, WIDTH } from '../src/game/screen';
import { Shelf, type Entry } from '../src/game/shelf';

const player = (id: string, saved: number | null): Entry => ({ id, name: id, award: 'Best Dive', trophy: 'trophy_star', score: 100, saved, survived: 0, drops: 0, sample: false });

describe('the booth goal', () => {
  it('fills one bar, and then the next', () => {
    expect(goalAt(0)).toEqual({ total: 0, goal: BOOTH_GOAL, share: 0 });
    expect(goalAt(250)).toEqual({ total: 250, goal: 1000, share: 0.25 });
    expect(goalAt(1000)).toEqual({ total: 1000, goal: 1000, share: 1 });
    expect(goalAt(1340)).toEqual({ total: 1340, goal: 2000, share: 0.34 });
  });

  it('is filled once for every thousand', () => {
    expect(goalFilled(940, 999)).toBeNull();
    expect(goalFilled(940, 1000)).toBe(1000);
    expect(goalFilled(1000, 1060)).toBeNull();
    expect(goalFilled(1960, 2030)).toBe(2000);
  });

  it('adds what every player of the day saved, and starts again after a clear or a new day', () => {
    let kept: string | null = null;
    const shelf = new Shelf(() => ({ getItem: () => kept, setItem: (_, value) => void (kept = value) }), '2027-01-01');
    expect(shelf.saved).toBe(0);
    for (const [id, saved] of [['a', 40], ['b', 0], ['c', null], ['d', 61]] as const) shelf.add(player(id, saved));
    expect(shelf.saved).toBe(101);
    shelf.clear();
    expect(shelf.saved).toBe(0);
    shelf.add(player('e', 5));
    shelf.openDay('2027-01-02');
    expect(shelf.saved).toBe(0);
  });
});

it('draws the bars where the pictures have room for them', () => {
  const cell = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8')).cell;
  for (const { sheet, x, y, width, track, number } of Object.values(GOAL_LINE)) {
    expect(cell(sheet)[0]).toBe(width);
    expect(x - width / 2).toBeGreaterThanOrEqual(0);
    expect(x + width / 2).toBeLessThanOrEqual(WIDTH);
    expect(y + cell(sheet)[1] / 2).toBeLessThanOrEqual(HEIGHT);
    // The longest number of a very good day.
    expect(number - '12,345/13,000'.length * 8).toBeGreaterThanOrEqual(track.x + track.width);
  }
  expect(GOAL_LINE.wide.y - 10).toBeGreaterThanOrEqual(RESULT_CARD.y + RESULT_CARD.height / 2);
  expect(cell('goal')).toEqual([BOARD.width, BOARD.height]);
  expect(GOAL_PANEL.bar.x + GOAL_PANEL.bar.width).toBeLessThanOrEqual(BOARD.width / 2);
});
