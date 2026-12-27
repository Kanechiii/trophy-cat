import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Change, RoundRecord } from '../src/game/records.ts';

const VERSION = 1;
const COLUMNS = [
  'round_id', 'day', 'started_at', 'ended_at', 'player_name', 'made_up_name', 'score', 'paws', 'trophy', 'award', 'skill_title', 'trophies_saved', 'trophies_dropped',
  'best_combo', 'early_clicks', 'bluffs_seen', 'bluffs_spotted', 'tries', 'hits', 'fastest_ms', 'typical_ms', 'seconds_played', 'seconds_won', 'controls', 'place',
] as const satisfies readonly (keyof RoundRecord)[];
/** SQLite's codes for a broken rule and for the wrong kind of value. Anything else, such as a full disk, may pass. */
const NEVER = [19, 20];

/** The change itself is wrong, so trying again would not help. */
export class Refused extends Error {}

export class Database {
  private readonly db: DatabaseSync;

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    // DataGrip can read while the game writes.
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 2000;');
    const { user_version: version } = this.db.prepare('PRAGMA user_version').get() as { user_version: number };
    if (version === 0) this.db.exec(`BEGIN; ${readFileSync(new URL('schema.sql', import.meta.url), 'utf8')} COMMIT;`);
    else if (version !== VERSION) throw new Error(`${file} was made by another version of Trophy Cat. Rename it, and a new one is made.`);
  }

  /** The same change twice does no harm, because the game sends it again when it missed the answer. */
  save(change: Change) {
    try {
      this.apply(change);
    } catch (error) {
      const code = (error as { errcode?: number }).errcode;
      if (error instanceof TypeError || (code !== undefined && NEVER.includes(code & 0xff))) throw new Refused((error as Error).message);
      throw error;
    }
    // Moves it into the main file, so a copy of that one file is complete.
    this.db.exec('PRAGMA wal_checkpoint(PASSIVE)');
  }

  private apply(change: Change) {
    if (change?.kind === 'round' && change.round) {
      const values = COLUMNS.map((column) => change.round[column] as SQLInputValue);
      this.db.prepare(`INSERT INTO rounds (${COLUMNS.join(', ')}) VALUES (${COLUMNS.map(() => '?').join(', ')}) ON CONFLICT (round_id) DO NOTHING`).run(...values);
    } else if (change?.kind === 'name') {
      const { round_id, name, typed } = change;
      if (typed) this.db.prepare('UPDATE rounds SET player_name = ?, nickname_typed = 1 WHERE round_id = ? AND cleared_at IS NULL').run(name, round_id);
      else this.db.prepare('UPDATE rounds SET player_name = ?1, made_up_name = ?1, nickname_typed = 0 WHERE round_id = ?2').run(name, round_id);
    } else if (change?.kind === 'clear') {
      this.db.prepare('UPDATE rounds SET player_name = made_up_name, nickname_typed = 0, cleared_at = ?1 WHERE day = ?2 AND ended_at <= ?1 AND cleared_at IS NULL').run(change.at, change.day);
    } else throw new Refused('unknown change');
  }

  all(sql: string, ...values: SQLInputValue[]) {
    return this.db.prepare(sql).all(...values).map((row) => ({ ...row }));
  }

  close() {
    this.db.close();
  }
}
