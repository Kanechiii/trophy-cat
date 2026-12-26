/** The leaderboard stays this long, then each card this long. */
export const BOARD_SECONDS = 8;
export const CARD_SECONDS = 2.8;
/** The last moment of each, for folding away. */
export const CLOSE_SECONDS = 0.12;

/** How long the leaderboard and every card take together. */
export const waitingSeconds = (cards: number): number => BOARD_SECONDS + cards * CARD_SECONDS;

/** What the waiting screen shows: 0 is the leaderboard, 1 the first card. `age` counts the seconds since it opened. */
export type Showing = { part: number; age: number; closing: boolean };

export function showingAt(time: number, cards: number): Showing {
  const now = time % waitingSeconds(cards);
  const part = now < BOARD_SECONDS ? 0 : 1 + Math.min(cards - 1, Math.floor((now - BOARD_SECONDS) / CARD_SECONDS));
  const age = part ? now - BOARD_SECONDS - (part - 1) * CARD_SECONDS : now;
  return { part, age, closing: age >= (part ? CARD_SECONDS : BOARD_SECONDS) - CLOSE_SECONDS };
}
