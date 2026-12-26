import { MOODS } from '../game/score';

/** The sheet with the sign for this mood. The cat starts out curious, so the first mood has none. */
export const signFor = (mood: number): string => `sign_${MOODS[mood]!.name.split(' ')[0]!.toLowerCase()}`;

/** Bursts in for the last seconds of every round. */
export const FINALE_SIGN = 'sign_finale';
