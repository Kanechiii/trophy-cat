import type { Hand } from '../phone';

const WORDS = { mouse: 'CLICK!', keys: 'SPACE!', touch: 'TAP!' } as const;
/** The first falls spell it out. After that a "!" is enough. */
const SPELLED_OUT = 2;

/**
 * The word above a falling trophy, or null for none. Only the first mood gets help, because after it the
 * player knows the game. The demo always shows it, since it is there to teach.
 */
export function fallCue(mood: number, fallsBefore: number, demo: boolean, hand: Hand = 'mouse'): 'CLICK!' | 'SPACE!' | 'TAP!' | '!' | null {
  if (mood > 0 && !demo) return null;
  return fallsBefore < SPELLED_OUT ? WORDS[hand] : '!';
}
