/**
 * The manga page that slams in when the cat gets tougher, in seconds. The round stands still behind it, so nobody
 * loses a trophy they could not see. Picture and sound both read these times.
 */
export const CUT_IN = {
  /** A slash runs across the window, and the page opens out of it. */
  open: 0.05,
  /** The page is there, and the word hits it. */
  slam: 0.15,
  /** A second slash cuts the page in two, and the halves fly off. */
  cut: 0.92,
  /** The round goes on. */
  end: 1.1,
} as const;

/** The pages in the order they come. Each hits harder than the one before, and the finale hardest. */
export type Force = 1 | 2 | 3 | 4 | 5;
export const FINALE_FORCE: Force = 5;
export const forceOf = (mood: number): Force => Math.min(4, Math.max(1, mood)) as Force;

/** Where the hit throws the page, step by step: down, and back past its place. More swings would make the picture flicker. */
const SWINGS = [1, 0.6, -0.4];
const SWING_SECONDS = 0.045;
export const SHAKE_MOST = 7;
export function shakeAt(seconds: number, force: Force): { x: number; y: number } {
  const swing = SWINGS[Math.floor((seconds - CUT_IN.slam) / SWING_SECONDS)] ?? 0;
  const size = (2 + force) * swing;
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
