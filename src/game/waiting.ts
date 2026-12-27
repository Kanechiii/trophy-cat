/** The leaderboard stays this long, then the booth goal, then each card. */
export const BOARD_SECONDS = 8;
export const GOAL_SECONDS = 5;
export const CARD_SECONDS = 2.8;
/** The last moment of each, for folding away. */
export const CLOSE_SECONDS = 0.12;

/** How long the leaderboard and every card take together. */
export const waitingSeconds = (cards: number): number => BOARD_SECONDS + GOAL_SECONDS + cards * CARD_SECONDS;

/** What the waiting screen shows: 0 is the leaderboard, 1 the booth goal, 2 the first card. `age` counts the seconds since it opened. */
export type Showing = { part: number; age: number; closing: boolean };

export function showingAt(time: number, cards: number): Showing {
  const now = time % waitingSeconds(cards);
  if (now < BOARD_SECONDS) return { part: 0, age: now, closing: now >= BOARD_SECONDS - CLOSE_SECONDS };
  const goal = now - BOARD_SECONDS;
  if (goal < GOAL_SECONDS) return { part: 1, age: goal, closing: goal >= GOAL_SECONDS - CLOSE_SECONDS };
  const card = Math.min(cards - 1, Math.floor((goal - GOAL_SECONDS) / CARD_SECONDS));
  const age = goal - GOAL_SECONDS - card * CARD_SECONDS;
  return { part: 2 + card, age, closing: age >= CARD_SECONDS - CLOSE_SECONDS };
}
