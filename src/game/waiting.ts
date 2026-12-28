import { VISITS, visitSeconds } from './front';

/** The leaderboard stays this long, then the booth goal, then each card. The cat plays at the glass before and after the goal. */
export const BOARD_SECONDS = 8;
export const GOAL_SECONDS = 5;
export const CARD_SECONDS = 2.8;
/** The last moment of each, for folding away. */
export const CLOSE_SECONDS = 0.12;

export type Show = { kind: 'board' | 'goal' } | { kind: 'visit'; visit: number } | { kind: 'card'; card: number };
/** What the waiting screen shows. `part` counts from 0, and `age` counts the seconds since it opened. */
export type Showing = { part: number; show: Show; age: number; closing: boolean };

const parts = (cards: number): { show: Show; seconds: number }[] => [
  { show: { kind: 'board' }, seconds: BOARD_SECONDS },
  { show: { kind: 'visit', visit: 0 }, seconds: visitSeconds(0) },
  { show: { kind: 'goal' }, seconds: GOAL_SECONDS },
  { show: { kind: 'visit', visit: VISITS.length - 1 }, seconds: visitSeconds(VISITS.length - 1) },
  ...Array.from({ length: cards }, (_, card) => ({ show: { kind: 'card', card } as const, seconds: CARD_SECONDS })),
];

/** How long all of it takes together. */
export const waitingSeconds = (cards: number): number => parts(cards).reduce((sum, { seconds }) => sum + seconds, 0);

export function showingAt(time: number, cards: number): Showing {
  const all = parts(cards);
  let age = time % waitingSeconds(cards);
  let part = 0;
  while (part < all.length - 1 && age >= all[part]!.seconds) age -= all[part++]!.seconds;
  const { show, seconds } = all[part]!;
  return { part, show, age, closing: show.kind !== 'visit' && age >= seconds - CLOSE_SECONDS };
}
