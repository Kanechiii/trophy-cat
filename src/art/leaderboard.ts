import { SHELF_Y, SLOTS, WIDTH } from '../game/screen';

/** Colours of the card and its medal. */
export type Rank = 'gold' | 'silver' | 'bronze' | 'plain';
export const rankLook = (rank: number): Rank => (['gold', 'silver', 'bronze'] as const)[rank - 1] ?? 'plain';

/** The cat's five moods, as paws. */
export const PAWS = 5;
/** Paws that are filled in for a player who reached this mood, from 0 for Curious. */
export const pawsFor = (mood: number): number => Math.min(PAWS, mood + 1);

/**
 * Today's best, above the sleeping cat. Everything is in game pixels.
 * `x` and `y` are the middle of the `board` picture. All other numbers count from there.
 */
export const BOARD = {
  x: WIDTH / 2, y: 44, width: 300, height: 84,
  rows: 5, firstRow: -20, rowHeight: 13,
  /** Middles, for pictures and for the rank inside its small medal. */
  medal: -137, paws: -11, pawStep: 9,
  /** The name starts here. The two numbers end here. */
  name: -126, saved: 86, points: 143,
};

/** The middle of a row, counted from the middle of the board. The strip behind the newest player goes here too. */
export const rowY = (row: number): number => BOARD.firstRow + row * BOARD.rowHeight;

/** The card beside a trophy. `y` is the middle of the `card` picture, and the numbers count from its middle. */
export const CARD = {
  y: 88, width: 148, height: 50,
  medal: { x: -58, y: 1 }, rank: { x: -58, y: -4 },
  /** The name starts here, above the line. */
  name: { x: -38, y: -15 },
  /** Two rows: a picture, then its number and word. */
  icon: -34, text: -23, points: 1, saved: 14,
  paws: 34, pawStep: 8,
  /** The middle of the pointer, on the screen. It goes above the card. */
  tail: 116,
};

/** The sleeping cat sits here, so this trophy has no card. */
const CAT_SLOT = 3;
/** Free space beside the cat's whiskers, and at the edge of the screen. */
const BESIDE_CAT = 44;
const EDGE = 6;

/** The middle of the card for a trophy, moved aside so that it never covers the cat. */
export function cardX(slot: number): number | null {
  if (slot === CAT_SLOT) return null;
  const half = CARD.width / 2;
  const cat = SLOTS[CAT_SLOT]!;
  const [from, to] = slot < CAT_SLOT ? [EDGE + half, cat - BESIDE_CAT - half] : [cat + BESIDE_CAT + half, WIDTH - EDGE - half];
  return Math.min(to, Math.max(from, SLOTS[slot]!));
}

/** Where the sleeping cat's ears end. Nothing on the waiting screen goes lower than this in the middle. */
export const CAT_TOP = SHELF_Y - 79;
