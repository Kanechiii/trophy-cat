import { MOODS, moodFor } from './score';

/** The one place to change how long a round is. Everything else follows from it. */
export const PACE = {
  /** The whole round, with nothing on top. */
  seconds: 150,
  /** The end of every round: no more waiting, and up to four trophies in the air. */
  finaleSeconds: 20,
  /** When each mood starts at the latest, as a share of the round, so nobody misses one. A good score brings it sooner. */
  moodsBy: [0, 0.14, 0.31, 0.51, 0.71],
} as const;

/** When a mood starts at the latest, in seconds. */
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

export function fallSecondsAt(mood: number, heat: number, streak: number): number {
  const dare = mood === MOODS.length - 1 ? DARE * Math.min(1, streak / DARE_STREAK) : 0;
  return warm(FALLS, mood, heat) * (1 - dare);
}
