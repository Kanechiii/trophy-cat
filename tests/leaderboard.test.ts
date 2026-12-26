import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD, CARD, CAT_TOP, PAWS, cardX, rankLook, rowY } from '../src/art/leaderboard';
import { PAWS_FROM, makeName, pawsFor } from '../src/game/shelf';
import { SLOTS, WIDTH } from '../src/game/screen';

const sheet = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8')) as { cell: number[]; clips: Record<string, unknown> };

it('has the measurements of the drawn pictures', () => {
  expect(sheet('board').cell).toEqual([BOARD.width, BOARD.height]);
  expect(sheet('card').cell).toEqual([CARD.width, CARD.height]);
  expect(sheet('board_new').cell[1]).toBe(BOARD.rowHeight);
});

it('has a card and two medals for every look', () => {
  for (const look of [1, 2, 3, 4, 99].map(rankLook)) {
    expect(Object.keys(sheet('card').clips)).toEqual(expect.arrayContaining([`open_${look}`, `still_${look}`, `close_${look}`]));
    expect(Object.keys(sheet('medals').clips)).toContain(look);
    expect(Object.keys(sheet('medals_small').clips)).toContain(look);
  }
});

it('fills more paws for more points', () => {
  expect(PAWS_FROM.map(pawsFor)).toEqual([1, 2, 3, 4, 5]);
  expect(pawsFor(PAWS_FROM[1] - 1)).toBe(1);
  expect(PAWS).toBe(PAWS_FROM.length);
});

it('keeps the board above the cat and its rows inside', () => {
  expect(BOARD.y + BOARD.height / 2).toBeLessThanOrEqual(CAT_TOP);
  expect(rowY(BOARD.rows - 1) + BOARD.rowHeight / 2).toBeLessThanOrEqual(BOARD.height / 2);
});

it('has room for the longest made-up name', () => {
  // Every first word with every second word. A letter is 6 pixels wide.
  const names = Array.from({ length: 400 }, (_, n) => {
    const turns = [Math.floor(n / 20), n % 20];
    return makeName(new Set(), () => (turns.shift()! + 0.5) / 20);
  });
  expect(new Set(names).size).toBe(400);
  const longest = Math.max(...names.map((name) => name.length)) * 6;
  expect(CARD.name.x + longest).toBeLessThanOrEqual(CARD.width / 2 - 2);
  expect(BOARD.name + longest).toBeLessThanOrEqual(BOARD.paws - 4);
});

describe.each([0, 1, 2, 4, 5, 6])('the card for trophy %i', (slot) => {
  const x = cardX(slot)!;
  const [left, right] = [x - CARD.width / 2, x + CARD.width / 2];

  it('stays on the screen and off the cat', () => {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(WIDTH);
    expect(right <= SLOTS[3]! - 40 || left >= SLOTS[3]! + 40).toBe(true);
  });

  it('points at its trophy', () => {
    expect(SLOTS[slot]! - 8).toBeGreaterThan(left);
    expect(SLOTS[slot]! + 8).toBeLessThan(right);
  });
});

it('has no card for the trophy behind the cat', () => expect(cardX(3)).toBeNull());
