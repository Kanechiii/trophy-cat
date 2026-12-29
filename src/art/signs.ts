import type { Hand } from '../phone';
import { MOODS } from '../game/score';

/** The sheet with the word on the manga page for this mood. The cat starts out curious, so the first mood has none. */
export const signFor = (mood: number): string => `sign_${MOODS[mood]!.name.split(' ')[0]!.toLowerCase()}`;

/** The word for the last seconds of every round. */
export const FINALE_SIGN = 'sign_finale';

/** The round is over. */
export const TIME_SIGN = 'sign_time';

/** Over the cat that plays by itself. */
export const DEMO_SIGNS: Record<Hand, string> = { mouse: 'sign_demo', keys: 'sign_demo', touch: 'sign_demo_touch' };

/** What to do, for the chosen controls: before a round, and as it begins. */
export const START_SIGNS: Record<Hand, string> = { mouse: 'sign_start', keys: 'sign_start_keys', touch: 'sign_start_touch' };
export const FALL_SIGNS: Record<Hand, string> = { mouse: 'sign_fall', keys: 'sign_fall_keys', touch: 'sign_fall_touch' };
