import { WIDTH } from './screen';

/**
 * The manga page that slams in below the shelf when the cat gets tougher, in seconds. The round comes with it only when
 * nothing is in the air, and waits until it has gone. Picture and sound both read these times.
 */
export const CUT_IN = {
  /** A slash runs across it, and the page opens out of it. */
  open: 0.05,
  /** The page is there, and the word hits it. */
  slam: 0.15,
  /** A second slash cuts the page in two, and the halves fly off. */
  cut: 0.92,
  /** The round goes on. */
  end: 1.1,
} as const;

/** Its size and its middle, in game pixels: half as wide as the game, on the floor in front of the desk, clear of every trophy. */
export const PAGE = { width: 252, height: 96, x: WIDTH / 2, y: 220 };

/** The pages in the order they come. Each hits harder than the one before, and the finale hardest. */
export type Force = 1 | 2 | 3 | 4 | 5;
export const FINALE_FORCE: Force = 5;
export const forceOf = (mood: number): Force => Math.min(4, Math.max(1, mood)) as Force;

/** Where the hit throws the page, step by step: down, and back past its place. More swings would make the picture flicker. */
const SWINGS = [1, 0.6, -0.4];
const SWING_SECONDS = 0.045;
export const SHAKE_MOST = 4;
export function shakeAt(seconds: number, force: Force): { x: number; y: number } {
  const swing = SWINGS[Math.floor((seconds - CUT_IN.slam) / SWING_SECONDS)] ?? 0;
  const size = (1 + force * 0.6) * swing;
  return { x: Math.round(size * 0.5) || 0, y: Math.round(size) || 0 };
}

/** Which drawn frame of the word shows, or null while there is none. */
export function wordAt(seconds: number, frames: { pop: number; hold: number; gone: number }): string | null {
  const FRAME = 0.04;
  if (seconds < CUT_IN.slam) return null;
  if (seconds >= CUT_IN.cut) {
    const i = Math.floor((seconds - CUT_IN.cut) / FRAME);
    return i < frames.gone ? `gone_${i}` : null;
  }
  const i = Math.floor((seconds - CUT_IN.slam) / FRAME);
  if (i < frames.pop) return `pop_${i}`;
  // The light runs over the letters once, in the middle of its stay.
  const glint = Math.floor((seconds - CUT_IN.slam - 0.32) / FRAME);
  return `hold_${glint > 0 && glint < frames.hold ? glint : 0}`;
}
