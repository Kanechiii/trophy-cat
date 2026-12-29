import { MOODS, moodFor } from './score';

/** The one place to change how long a round is. Everything else follows from it. */
export const PACE = {
  /** A round without a single clock caught. */
  seconds: 120,
  /** The end of every round: no more waiting, and up to four trophies in the air. */
  finaleSeconds: 20,
  /** When each mood starts at the latest, as a share of the round, so nobody misses one. A good score brings it sooner. */
  moodsBy: [0, 0.13, 0.3, 0.5, 0.7],
} as const;

/**
 * The clocks the cat knocks down: when, at the earliest, and how many seconds a catch adds. The mood on their share of
 * the round decides: 3 for Cheeky, 5 for Scheming, 2 for Zoomies and 6 for Boss Cat.
 */
export const CLOCKS: readonly { at: number; seconds: number }[] = [
  { at: 22, seconds: 3 }, { at: 31, seconds: 3 },
  { at: 40, seconds: 5 }, { at: 51, seconds: 5 },
  { at: 68, seconds: 2 },
  { at: 85, seconds: 6 }, { at: 92, seconds: 6 },
];
/** The golden trophy comes once in a round, somewhere between these two, so nobody can wait for it. Scheming has begun by then, and the clocks of Boss Cat come later. */
export const GOLDEN_BETWEEN = [40, 84] as const;
/** Catching every clock makes a round this long, and nothing makes it longer. */
export const LONGEST = PACE.seconds + CLOCKS.reduce((sum, { seconds }) => sum + seconds, 0);

/** When a mood starts at the latest, in seconds. Seconds won from a clock don't count: they make the mood they are won in longer. */
export const moodBy = (mood: number): number => PACE.moodsBy[mood]! * PACE.seconds;
export const FINALE_AT = PACE.seconds - PACE.finaleSeconds;

/** The mood that a score and the time have earned. Whichever is further along counts. */
export function moodAt(score: number, seconds: number): number {
  let byTime = 0;
  while (byTime + 1 < MOODS.length && seconds >= moodBy(byTime + 1) - 1e-9) byTime++;
  return Math.max(byTime, moodFor(score));
}

/** How far a mood has warmed up, from 0 where it began to 1 where the next one is due. Boss Cat warms up until the finale. */
export function heatAt(mood: number, since: number, seconds: number): number {
  const until = mood + 1 < MOODS.length ? moodBy(mood + 1) : FINALE_AT;
  return Math.min(1, Math.max(0, (seconds - since) / Math.max(1, until - since)));
}

/** Reads a list with one number for each mood and a last one for the finale, so nothing jumps from mood to mood. */
export function warm(list: readonly number[], mood: number, heat: number): number {
  return list[mood]! + (list[mood + 1]! - list[mood]!) * heat;
}

/** Fall times slide from each mood's own to the next, and end here. */
const LAST_FALL_SECONDS = 0.8;
const FALLS = [...MOODS.map((mood) => mood.fallSeconds), LAST_FALL_SECONDS];
/** Boss Cat drops trophies up to this much faster for a player on a long run of saves. One miss, and it is gentle again. */
const DARE = 0.25;
const DARE_STREAK = 25;

/** Trophies that start to fall at the same moment take this much longer for each extra one, so a hand can reach them all. */
const TOGETHER = 0.16;

export function fallSecondsAt(mood: number, heat: number, streak: number, together = 1): number {
  const dare = mood === MOODS.length - 1 ? DARE * Math.min(1, streak / DARE_STREAK) : 0;
  return warm(FALLS, mood, heat) * (1 - dare) * (1 + TOGETHER * (together - 1));
}
