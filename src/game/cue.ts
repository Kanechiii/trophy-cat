import type { Controls } from './controls';

const WORDS = { mouse: 'CLICK!', keys: 'SPACE!' } as const;
/** The first falls spell it out. After that a "!" is enough. */
const SPELLED_OUT = 2;

/**
 * The word above a falling trophy, or null for none. Only the first mood gets help, because after it the
 * player knows the game. The demo always shows it, since it is there to teach.
 */
export function fallCue(mood: number, fallsBefore: number, demo: boolean, controls: Controls = 'mouse'): 'CLICK!' | 'SPACE!' | '!' | null {
  if (mood > 0 && !demo) return null;
  return fallsBefore < SPELLED_OUT ? WORDS[controls] : '!';
}
