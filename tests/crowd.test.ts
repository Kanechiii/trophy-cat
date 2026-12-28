import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CROWD_BOARD, CROWD_CARD } from '../src/art/leaderboard';
import { crowdAddress, crowdLook, crowdScore, isCrowdScreen } from '../src/game/crowd';
import { HEIGHT, WIDTH } from '../src/game/screen';
import { Shelf, type Entry } from '../src/game/shelf';

const DAY = '2026-12-27';
const player = (id: string, score: number): Entry => ({ id, name: id, award: 'Best Dive', trophy: 'trophy_star', score, saved: 3, survived: 0, drops: 0, sample: false });
const twoWindows = () => {
  let saved: string | null = null;
  const store = () => ({ getItem: () => saved, setItem: (_: string, value: string) => void (saved = value) });
  return [new Shelf(store, DAY), new Shelf(store, DAY)] as const;
};

it('opens the same page for the second screen, on a website and from the offline file', () => {
  expect(crowdAddress('https://example.com/cat/?place=space#x')).toBe('https://example.com/cat/?screen=leaderboard');
  expect(crowdAddress('file:///D:/booth/trophy-cat-offline.html')).toBe('file:///D:/booth/trophy-cat-offline.html?screen=leaderboard');
  expect(isCrowdScreen(new URL(crowdAddress('file:///a.html')).search)).toBe(true);
  for (const search of ['', '?place=space', '?screen=game']) expect(isCrowdScreen(search)).toBe(false);
});

it('changes when a player is added, renamed or cleared, and not in between', () => {
  const [game, crowd] = twoWindows();
  const look = () => {
    crowd.refresh();
    return crowdLook(crowd, CROWD_BOARD.rows);
  };
  const seen = [look()];
  expect(look()).toBe(seen[0]);
  const ace = player('ace', 5000);
  game.add(ace);
  seen.push(look());
  game.rename(ace, 'KITTY');
  seen.push(look());
  expect(look()).toBe(seen[2]);
  game.add(player('low', -900));
  seen.push(look());
  expect(new Set(seen).size).toBe(4);
  expect(crowd.board(CROWD_BOARD.rows).map(({ id }) => id)).toContain('low');
});

it('shows the queue what a player saved, and never a score below zero', () => {
  expect(crowdScore(player('good', 12345))).toBe('12,345');
  expect(crowdScore(player('none', 0))).toBe('0');
  expect(crowdScore(player('low', -900))).toBe('3 SAVED');
  // From before saves were counted.
  expect(crowdScore({ ...player('old', -900), saved: null })).toBe('0 SAVED');
});

it('fits its pictures on the screen, and the rows on the board', () => {
  const cell = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8')).cell;
  for (const [name, { x, y, width, height }] of [['crowd_board', CROWD_BOARD], ['crowd_card', CROWD_CARD]] as const) {
    expect(cell(name)).toEqual([width, height]);
    expect(x - width / 2).toBeGreaterThanOrEqual(0);
    expect(x + width / 2).toBeLessThanOrEqual(WIDTH);
    expect(y + height / 2).toBeLessThanOrEqual(HEIGHT);
  }
  expect(cell('crowd_row')[1]).toBe(CROWD_BOARD.rowHeight);
});
