import { HEIGHT, WIDTH, type View } from '../game/screen';

/** Everything the landing page needs. Load these first, and the page can show while the rest loads. */
export const LANDING_ART = {
  sheets: ['cursor', 'bold_ink', 'bold_white', 'bold_blue', 'title', 'puff', 'menu_play', 'menu_settings', 'menu_credits', 'menu_help', 'menu_github', 'menu_repo', 'page_credits', 'page_help', 'help_show', 'help_show_keys'],
  pictures: ['landing_sky', ...['back', 'mid', 'front'].flatMap((layer) => [`cover_${layer}`, `cover_${layer}_left`, `cover_${layer}_right`])],
};

type Spot = { x: number; y: number };
/** Middles, in game pixels. */
export const TITLE: Spot = { x: WIDTH / 2, y: 68 };
export const MENU = {
  menu_play: { x: WIDTH / 2, y: 153 },
  menu_settings: { x: WIDTH / 2, y: 191 },
  menu_credits: { x: WIDTH / 2, y: 229 },
  /** Away from the list. */
  menu_help: { x: 343, y: 229 },
} satisfies Record<string, Spot>;
/** Both pages, and the part of them that is free for words, counted from their middle. */
export const PAGE = { x: WIDTH / 2, y: HEIGHT / 2, left: -148, right: 148, top: -56, bottom: 84 };
/** The moving part of the help page. */
export const HELP_SHOW: Spot = { x: WIDTH / 2, y: 145 };
/**
 * The credits page, counted from its middle: the first line, the two GitHub buttons side by side under it, the
 * lines after that, and the disclaimer with its heading. `icon` is the middle of GitHub's own icon, 16 pixels wide,
 * counted from the middle of its button. It sits `down` pixels lower while the button is pressed.
 */
export const CREDITS = {
  first: -51,
  buttons: { menu_github: { x: -66, y: -25 }, menu_repo: { x: 66, y: -25 } },
  icon: { x: -34, y: -3, down: 2 },
  rest: 0,
  disclaimer: 33,
  step: 14,
};
export const CREDIT_LINES = ['A GAME BY KANECHIII', 'CLOUD9 X JETBRAINS HACKATHON 2026', 'RUNS ON PHASER 4, MIT LICENCE'];
export const DISCLAIMER = ['UNOFFICIAL. NOT OWNED OR ENDORSED', 'BY CLOUD9 OR JETBRAINS. NAMES AND', 'LOGOS BELONG TO THEIR OWNERS.'];
/** The messages on the waiting screen, in the same place as the signs for a tougher cat. */
export const MESSAGE: Spot = { x: WIDTH / 2, y: 220 };

/** Farthest first. `peek` is how much of an edge picture hides outside the window while the page waits. `wait` is the pause in seconds before this layer parts. */
export const CURTAIN = [
  { layer: 'back', peek: 10, wait: 0.16 },
  { layer: 'mid', peek: 34, wait: 0.08 },
  { layer: 'front', peek: 58, wait: 0 },
] as const;
/** The size of every `cover_` picture. All of them repeat downwards, and the inside tile repeats sideways too. */
export const BANK = { width: 120, height: 270 };
/** The columns of an edge picture that have no gaps, from its closed side. */
export const SOLID = 48;
/** How far the banks reach over the middle when they are closed. */
const OVERLAP = 8;

export type CurtainState = 'peek' | 'closed' | 'gone';

/** The left side of the two edge pictures of a layer. Behind each one, the inside tile fills up to the window's edge and past it. */
export function curtainX(index: number, state: CurtainState, view: Pick<View, 'left' | 'right'>): { left: number; right: number } {
  if (state === 'closed') return { left: WIDTH / 2 + OVERLAP - SOLID, right: WIDTH / 2 - OVERLAP + SOLID - BANK.width };
  const hidden = state === 'gone' ? BANK.width : CURTAIN[index]!.peek;
  return { left: view.left - hidden, right: view.right - BANK.width + hidden };
}
