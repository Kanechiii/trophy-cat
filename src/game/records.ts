import { typicalReaction } from './award';
import type { Controls } from './controls';
import { skillTitle } from './report';
import type { RoundState } from './round';
import { pawsFor, type Entry } from './shelf';

/** One finished round, with the column names of the booth database in `booth/schema.sql`. */
export type RoundRecord = {
  round_id: string;
  day: string;
  started_at: string;
  ended_at: string;
  player_name: string;
  made_up_name: string;
  score: number;
  paws: number;
  trophy: string;
  award: string;
  skill_title: string;
  trophies_saved: number;
  trophies_dropped: number;
  best_combo: number;
  early_clicks: number;
  bluffs_seen: number;
  bluffs_spotted: number;
  tries: number;
  hits: number;
  fastest_ms: number | null;
  typical_ms: number | null;
  seconds_played: number;
  seconds_won: number;
  controls: Controls;
  place: string;
};

export type Change =
  | { kind: 'round'; round: RoundRecord }
  /** `typed` is false for a made-up name that staff gave. */
  | { kind: 'name'; round_id: string; name: string; typed: boolean }
  | { kind: 'clear'; day: string; at: string };

/** The booth computer's own time, such as 2026-12-27 21:05:09. */
export function clockText(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
}

const thousandths = (seconds: number | null) => (seconds === null ? null : Math.round(seconds * 1000));
const tenths = (seconds: number) => Math.round(seconds * 10) / 10;

export function recordOf(state: RoundState, player: Entry, { started, ended, controls, place }: { started: Date; ended: Date; controls: Controls; place: string }): RoundRecord {
  const started_at = clockText(started);
  return {
    round_id: player.id, day: started_at.slice(0, 10), started_at, ended_at: clockText(ended),
    player_name: player.name, made_up_name: player.name,
    score: state.score, paws: pawsFor(state.score), trophy: player.trophy, award: player.award, skill_title: skillTitle(state),
    trophies_saved: state.saved, trophies_dropped: state.dropped, best_combo: state.bestStreak,
    early_clicks: state.falseClicks, bluffs_seen: state.bluffs, bluffs_spotted: state.bluffsResisted, tries: state.tries, hits: state.hits,
    fastest_ms: state.reactions.length ? thousandths(Math.min(...state.reactions)) : null, typical_ms: thousandths(typicalReaction(state.reactions)),
    seconds_played: tenths(state.time), seconds_won: tenths(state.added),
    controls, place,
  };
}
