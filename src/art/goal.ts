import { RESULT_BOARD, RESULT_CARD, CROWD_BOARD, CROWD_LINE } from './leaderboard';

/** The inside of an empty bar. `x` and `y` are its left and top, counted from the middle of its picture. */
export type Track = { x: number; y: number; width: number; height: number };

/** One line with the booth goal. `x` and `y` are its middle on the screen. */
export const GOAL_LINE = {
  /** On the result, as wide as the two cards above it. */
  wide: { sheet: 'goal_bar', x: (RESULT_CARD.x - RESULT_CARD.width / 2 + RESULT_BOARD.x + RESULT_BOARD.width / 2) / 2, y: 228, width: 432, track: { x: -105, y: -5, width: 198, height: 9 }, number: 209 },
  /** On the second screen, below its board. */
  small: { sheet: 'goal_bar_small', x: CROWD_BOARD.x, y: CROWD_LINE, width: 312, track: { x: -95, y: -5, width: 138, height: 9 }, number: 150 },
} as const;

/** The panel of the waiting screen, as big as its leaderboard. */
export const GOAL_PANEL = { line: -11, bar: { x: -138, y: 2, width: 276, height: 12 }, call: 25 };
