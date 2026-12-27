import type { Database } from './database.ts';

/** Which rounds a report is about. No day means the whole event. */
export type Scope = { day: string | null; /** Shows the made-up name of a player who typed a nickname. */ madeUp: boolean };
export type Leader = { place: number; name: string; score: number; paws: number; saved: number; combo: number; accuracy: number | null; reaction: number | null };
export type Best = { what: 'accuracy' | 'reaction' | 'combo' | 'saved'; value: number; names: string[] };
export type Part = { label: string; rounds: number };
export type Report = {
  day: string | null;
  madeUp: boolean;
  /** Every day with a round, the newest first. */
  days: { day: string; rounds: number; best: number; average: number; accuracy: number | null; saved: number }[];
  total: {
    rounds: number; first: string; last: string; best: number; average: number; accuracy: number | null; tries: number; hits: number;
    saved: number; dropped: number; early: number; bluffs: number; spotted: number; reaction: number | null; minutes: number;
    nicknames: number; cleared: number; samples: number;
  };
  /** Rounds on the leaderboard, of which `leaders` are the first. */
  ranked: number;
  leaders: Leader[];
  bests: Best[];
  bands: Part[];
  hours: { hour: number; rounds: number }[];
  paws: Part[];
  awards: Part[];
  controls: { controls: 'mouse' | 'keys'; rounds: number; accuracy: number | null; average: number }[];
};

export const LEADERS = 10;
/** Fewer tries than this say little about how exact a player is. */
const ENOUGH_TRIES = 10;
const ACCURACY = 'round(100.0 * sum(hits) / nullif(sum(tries), 0), 1)';
const BANDS: [label: string, from: number][] = [['95 to 100%', 95], ['85 to 94%', 85], ['70 to 84%', 70], ['50 to 69%', 50], ['Below 50%', 0]];
const BESTS = [
  { what: 'accuracy', column: 'accuracy_percent', best: 'max', enough: `tries >= ${ENOUGH_TRIES}` },
  { what: 'reaction', column: 'fastest_ms', best: 'min', enough: 'fastest_ms IS NOT NULL' },
  { what: 'combo', column: 'best_combo', best: 'max', enough: 'best_combo > 0' },
  { what: 'saved', column: 'trophies_saved', best: 'max', enough: 'trophies_saved > 0' },
] as const;

/** Reads what the address of the report asks for. Without a day it is the newest one with a round, which is today at an open booth. */
export function scopeOf(search: URLSearchParams, database: Database): Scope {
  const madeUp = search.get('names') === 'made-up';
  const day = search.get('day');
  if (day === 'all') return { day: null, madeUp };
  if (day && /^\d{4}-\d\d-\d\d$/.test(day)) return { day, madeUp };
  const [newest] = database.all('SELECT max(day) AS day FROM rounds');
  return { day: (newest?.day as string | null) ?? null, madeUp };
}

/** All numbers of the report. They are counted like the views in schema.sql, so DataGrip shows the same. */
export function readReport(database: Database, { day, madeUp }: Scope): Report {
  const ask = <T>(sql: string) => database.all(sql, day) as T[];
  // The first use of ?1 is here, so every question takes the day.
  const here = '(?1 IS NULL OR day = ?1)';
  const shown = `${here} AND cleared_at IS NULL`;
  const name = madeUp ? 'made_up_name' : 'player_name';

  const [total] = ask<Report['total']>(`
    SELECT count(*) AS rounds, min(started_at) AS first, max(ended_at) AS last, max(score) AS best, round(avg(score)) AS average,
      ${ACCURACY} AS accuracy, sum(tries) AS tries, sum(hits) AS hits, sum(trophies_saved) AS saved, sum(trophies_dropped) AS dropped,
      sum(early_clicks) AS early, sum(bluffs_seen) AS bluffs, sum(bluffs_spotted) AS spotted, round(avg(typical_ms)) AS reaction,
      sum(seconds_played) / 60 AS minutes, sum(nickname_typed) AS nicknames, sum(cleared_at IS NOT NULL) AS cleared,
      sum(round_id LIKE 'sample-%') AS samples
    FROM rounds WHERE ${here}`);
  const leaders = ask<Leader & { ranked: number }>(`
    SELECT rank() OVER (ORDER BY score DESC) AS place, ${name} AS name, score, paws, trophies_saved AS saved, best_combo AS combo,
      accuracy_percent AS accuracy, typical_ms AS reaction, count(*) OVER () AS ranked
    FROM rounds WHERE ${shown} ORDER BY place, ended_at LIMIT ${LEADERS}`);
  const bests = BESTS.flatMap(({ what, column, best, enough }): Best[] => {
    const rows = ask<{ value: number; name: string }>(`
      SELECT ${column} AS value, ${name} AS name FROM rounds
      WHERE ${shown} AND ${enough} AND ${column} = (SELECT ${best}(${column}) FROM rounds WHERE ${shown} AND ${enough}) ORDER BY ended_at`);
    return rows.length ? [{ what, value: rows[0]!.value, names: rows.map((row) => row.name) }] : [];
  });

  const band = ask<{ percent: number }>(`SELECT accuracy_percent AS percent FROM rounds WHERE ${here} AND accuracy_percent IS NOT NULL`);
  const bands = BANDS.map(([label], i) => ({ label, rounds: band.filter(({ percent }) => BANDS.findIndex(([, from]) => percent >= from) === i).length }));

  const busy = ask<{ hour: number; rounds: number }>(`SELECT CAST(substr(started_at, 12, 2) AS INTEGER) AS hour, count(*) AS rounds FROM rounds WHERE ${here} GROUP BY hour ORDER BY hour`);
  const [open, close] = [busy[0]?.hour ?? 0, busy.at(-1)?.hour ?? -1];
  // A quiet hour in the middle of the day must show as a gap.
  const hours = Array.from({ length: close - open + 1 }, (_, i) => busy.find(({ hour }) => hour === open + i) ?? { hour: open + i, rounds: 0 });

  const paws = ask<{ paws: number; rounds: number }>(`SELECT paws, count(*) AS rounds FROM rounds WHERE ${here} GROUP BY paws`);
  return {
    day, madeUp, total: total!, bests, bands, hours,
    ranked: leaders[0]?.ranked ?? 0,
    leaders: leaders.map(({ ranked: _, ...leader }) => leader),
    days: database.all(`SELECT day, count(*) AS rounds, max(score) AS best, round(avg(score)) AS average, ${ACCURACY} AS accuracy, sum(trophies_saved) AS saved FROM rounds GROUP BY day ORDER BY day DESC`) as Report['days'],
    // No paws at all is only for a score below zero, so most reports leave it out.
    paws: [5, 4, 3, 2, 1, 0].map((n) => ({ label: n === 1 ? '1 paw' : `${n} paws`, rounds: paws.find((row) => row.paws === n)?.rounds ?? 0 })).filter(({ label, rounds }) => rounds || label !== '0 paws'),
    awards: ask<Part>(`SELECT award AS label, count(*) AS rounds FROM rounds WHERE ${here} GROUP BY award ORDER BY rounds DESC, award LIMIT 6`),
    controls: ask(`SELECT controls, count(*) AS rounds, ${ACCURACY} AS accuracy, round(avg(score)) AS average FROM rounds WHERE ${here} GROUP BY controls ORDER BY rounds DESC`),
  };
}
