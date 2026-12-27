import { expect, it } from 'vitest';
import { BOARD_SECONDS, CARD_SECONDS, GOAL_SECONDS, showingAt, waitingSeconds } from '../src/game/waiting';

it('shows the leaderboard first, then the booth goal and every card, then starts over', () => {
  const parts: number[] = [];
  for (let time = 0; time < waitingSeconds(6) + 1; time += 0.05) {
    const { part } = showingAt(time, 6);
    if (part !== parts.at(-1)) parts.push(part);
  }
  expect(parts).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0]);
});

it('folds each one away just before the next', () => {
  expect(showingAt(BOARD_SECONDS - 0.05, 6)).toMatchObject({ part: 0, closing: true });
  expect(showingAt(BOARD_SECONDS + 0.05, 6)).toMatchObject({ part: 1, closing: false });
  const cards = BOARD_SECONDS + GOAL_SECONDS;
  expect(showingAt(cards - 0.05, 6)).toMatchObject({ part: 1, closing: true });
  expect(showingAt(cards + CARD_SECONDS - 0.05, 6)).toMatchObject({ part: 2, closing: true });
});
