import { SHELF_Y, SLOTS, WIDTH } from '../game/screen';

/** Colours of the card and its medal. */
export type Rank = 'gold' | 'silver' | 'bronze' | 'plain';
export const rankLook = (rank: number): Rank => (['gold', 'silver', 'bronze'] as const)[rank - 1] ?? 'plain';

/** Paws on every line and card. `pawsFor` in `game/shelf.ts` says how many are filled in. */
export const PAWS = 5;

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

/** After a round: the player's own card. `x` and `y` are its middle on the screen, and the numbers count from there. */
export const RESULT_CARD = {
  x: 134, y: 114, width: 196, height: 204,
  award: -90, trophy: { x: 0, y: -40 }, medal: { x: 68, y: -44 }, rank: { x: 68, y: -49 },
  name: 0, paws: { y: 13, step: 16 }, points: 36, word: 61,
  /** Three fields, side by side. */
  field: { x: [-63, 0, 63], number: 74, word: 88 },
};
/** The other side of that card. It turns over after a while. Rows of a word, a number and a bar, then the title. */
export const RESULT_REPORT = { head: -90, row: { first: -60, height: 29, bar: 9 }, left: -90, right: 91, barWidth: 180, small: 57, title: 77 };
/** Today's best beside it, with more room than on the waiting screen. */
export const RESULT_BOARD = { x: 354, y: 114, width: 232, height: 204, rows: 6, firstRow: -62, rowHeight: 29, medal: -100, name: -86, points: 108 };

/** The gold ribbon that covers the heading of today's best: its left and top edge on the board, and the middle of its words. */
export const RESULT_GOAL = { x: -114, y: -100, width: 228, words: -90 };

/** Under the result: enter a name, take the card home, or make room for the next player. Middles, on the screen. */
export const RESULT_BUTTONS = [{ x: 113, y: 254, width: 150, height: 26 }, { x: 271, y: 254, width: 150, height: 26 }, { x: 412, y: 254, width: 116, height: 26 }];
/**
 * Take it home, in the place of today's best and with the same size and middle. `code` is the middle of the white field for the
 * QR code, how wide the field is, and how many pixels one dot has. The words are two lines on the gold strip.
 */
export const TAKE_HOME = { code: { x: -39, y: 0, size: 147, dot: 3 }, phone: { x: 74, y: 0 }, words: [84, 94] };

/** The second screen. `x` and `y` are the middles of the pictures on the screen, and all other numbers count from there. */
export const CROWD_BOARD = { x: 318, y: 124, width: 312, height: 232, rows: 8, firstRow: -76.5, rowHeight: 25, medal: -140, name: -126, paws: 34, pawStep: 10, points: 146 };
export const CROWD_CARD = { x: 82, y: 219, width: 150, height: 90, trophy: { x: -45, y: 0 }, head: { x: 30, y: -34 }, name: { x: 30, y: -15 }, points: 8, rank: 31 };
/** The cat sits on the shelf between what it says and the newest player. */
export const CROWD_CAT = { x: 82, title: 42 };
export const CROWD_LINE = 255;
