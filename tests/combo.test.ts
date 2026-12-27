import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RESULT_BOARD, RESULT_CARD } from '../src/art/leaderboard';
import { comboLook } from '../src/game/combo';
import { WIDTH } from '../src/game/screen';

const sheet = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8')) as { cell: [number, number]; clips: Record<string, { frames: number }> };

it('starts a combo at three saves and gets hotter', () => {
  expect([0, 1, 2, 3, 7, 8, 14, 15, 24, 25, 120].map(comboLook)).toEqual([null, null, null, 'blue', 'blue', 'pink', 'pink', 'red', 'red', 'gold', 'gold']);
});

it('has a cloud and ten numbers in every colour', () => {
  for (const look of ['blue', 'pink', 'red', 'gold']) {
    for (const clip of ['pop', 'hold', 'gone']) expect(sheet('combo').clips[`${clip}_${look}`]!.frames).toBeGreaterThan(1);
    expect(sheet('combo_digits').clips[look]!.frames).toBe(10);
  }
});

it('keeps the result card and the board apart and on the screen', () => {
  expect(sheet('result_card').cell).toEqual([RESULT_CARD.width, RESULT_CARD.height]);
  expect(sheet('result_board').cell).toEqual([RESULT_BOARD.width, RESULT_BOARD.height]);
  const right = RESULT_CARD.x + RESULT_CARD.width / 2;
  const left = RESULT_BOARD.x - RESULT_BOARD.width / 2;
  expect(left).toBeGreaterThan(right + 4);
  expect(RESULT_BOARD.x + RESULT_BOARD.width / 2).toBeLessThanOrEqual(WIDTH - 6);
});

it('has room for a long made-up name beside the most points', () => {
  // Heavy letters are 8 pixels apart.
  const name = RESULT_BOARD.name + 'FEARLESS DUMPLING'.length * 8;
  expect(name).toBeLessThanOrEqual(RESULT_BOARD.points - '99,999'.length * 8);
});
