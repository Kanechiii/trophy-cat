import { expect, it } from 'vitest';
import { visitSeconds } from '../src/game/front';
import { BOARD_SECONDS, CARD_SECONDS, GOAL_SECONDS, showingAt, waitingSeconds, type Show } from '../src/game/waiting';

const name = (show: Show) => (show.kind === 'visit' ? `visit ${show.visit}` : show.kind === 'card' ? `card ${show.card}` : show.kind);

it('shows the leaderboard first, then the booth goal between two visits of the cat, then every card, and starts over', () => {
  const seen: string[] = [];
  for (let time = 0; time < waitingSeconds(3) + 1; time += 0.05) {
    const now = name(showingAt(time, 3).show);
    if (now !== seen.at(-1)) seen.push(now);
  }
  expect(seen).toEqual(['board', 'visit 0', 'goal', 'visit 1', 'card 0', 'card 1', 'card 2', 'board']);
});

it('folds each one away just before the next', () => {
  expect(showingAt(BOARD_SECONDS - 0.05, 6)).toMatchObject({ part: 0, closing: true });
  const goal = BOARD_SECONDS + visitSeconds(0);
  expect(showingAt(goal - 0.05, 6)).toMatchObject({ part: 1, closing: false });
  expect(showingAt(goal + 0.05, 6)).toMatchObject({ part: 2, closing: false });
  expect(showingAt(goal + GOAL_SECONDS - 0.05, 6)).toMatchObject({ part: 2, closing: true });
  const cards = goal + GOAL_SECONDS + visitSeconds(1);
  expect(showingAt(cards + CARD_SECONDS - 0.05, 6)).toMatchObject({ part: 4, closing: true });
});
