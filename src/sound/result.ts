import type { Cue } from './director';

/** Seconds after the round: the trophy, the points counting up, and the lines of the leaderboard one after the other. */
export const AT = { board: 0.12, trophy: 0.28, name: 0.4, paws: 0.5, points: 0.5, counted: 1.1, fields: 0.8, rows: 0.4 };
/** The card turns over once, and then the skill report fills in. */
export const TURN = { at: 5, seconds: 0.36, rows: 0.1, every: 0.3, bar: 0.5, title: 1.6 };
/** The ribbon with the next place, once the points have been counted. */
export const GOAL = { at: 2, seconds: 0.35 };
/** The player's trophies go into the shared bar. */
export const SHARE_AT = 3;
const SHARE_SECONDS = 1.2;
/** Ticks while the points count, and at most this many trophies heard going into the bar. */
const TICKS = 9;
const MOST = 8;

export type TimedCue = { at: number; cue: Cue };

/** Everything the result screen sounds like, in order, so the sounds always fit what is shown. */
export function resultCues({ score, saved, lines, first }: { score: number; saved: number; lines: number; first: boolean }): TimedCue[] {
  const cues: TimedCue[] = [{ at: AT.board, cue: { sound: 'flip', volume: 0.7 } }, { at: AT.trophy, cue: { sound: 'stamp', volume: 0.6 } }];
  const add = (at: number, cue: Cue) => cues.push({ at, cue });
  if (score) for (let i = 0; i < TICKS; i++) add(AT.points + ((AT.counted - AT.points) * i) / TICKS, { sound: 'count', rate: score > 0 ? 1 + i * 0.08 : 1 - i * 0.05 });
  if (score) add(AT.counted, { sound: score > 0 ? 'combo' : 'lose' });
  add(GOAL.at, { sound: 'ribbon' });
  if (first) add(GOAL.at + GOAL.seconds, { sound: 'fanfare', volume: 0.8 });
  const many = Math.min(saved, MOST);
  for (let i = 0; i < many; i++) add(SHARE_AT + (SHARE_SECONDS * 0.7 * i) / many, { sound: 'blip', rate: 2 ** ((i * 2) / 12), volume: 0.7 });
  add(TURN.at, { sound: 'flip' });
  const start = TURN.at + TURN.seconds + TURN.rows;
  for (let i = 0; i < lines; i++) add(start + i * TURN.every, { sound: 'key', rate: 1 + i * 0.12, volume: 1.2 });
  add(start + TURN.title, { sound: 'stamp' });
  add(start + TURN.title + 0.08, { sound: 'combo', rate: 0.8 });
  return cues;
}

/** The ones between the last look and now. */
export const cuesBetween = (cues: readonly TimedCue[], before: number, now: number): Cue[] =>
  cues.filter(({ at }) => at > before && at <= now).map(({ cue }) => cue);
