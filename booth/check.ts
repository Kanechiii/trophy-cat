import type { Change, RoundRecord } from '../src/game/records.ts';

/** The change itself is wrong, so trying again would not help. */
export class Refused extends Error {}

/** Two made-up words, such as "Cosmic Waffle", with a number when somebody has that name already. */
const MADE_UP = /^[A-Za-z]{1,12} [A-Za-z]{1,12}( \d{1,4})?$/;
/** What the name page can make: 10 letters and digits with 4 digits at most, so no phone number, address or full name fits. */
const NICKNAME = /^(?!(?:[A-Z]*\d){5})[A-Z0-9]{1,10}( \d{1,4})?$/;
const LABEL = /^[A-Za-z][A-Za-z ']{0,39}$/;
const WORD = /^[a-z][a-z0-9_]{0,39}$/;
const TIME = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/;
/** Far above any real round. */
const MOST = 10_000_000;

const TEXTS = {
  round_id: /^[A-Za-z0-9-]{1,40}$/, day: /^\d{4}-\d\d-\d\d$/, started_at: TIME, ended_at: TIME,
  player_name: MADE_UP, made_up_name: MADE_UP, award: LABEL, skill_title: LABEL, trophy: WORD, place: WORD, controls: WORD,
} satisfies Partial<Record<keyof RoundRecord, RegExp>>;

const fits = (value: unknown, shape: RegExp) => typeof value === 'string' && shape.test(value);
const need = (right: boolean, what: string) => {
  if (!right) throw new Refused(`wrong ${what}`);
};

/**
 * Any program on this computer can send something here, so only what the game itself can make gets into the database.
 * The rest of the rules are in schema.sql.
 */
export function check(change: Change) {
  if (change?.kind === 'round' && change.round) {
    for (const [column, value] of Object.entries(change.round)) if (typeof value === 'number') need(Math.abs(value) <= MOST, column);
    for (const [column, shape] of Object.entries(TEXTS)) need(fits(change.round[column as keyof RoundRecord], shape), column);
  } else if (change?.kind === 'name') {
    need(fits(change.round_id, TEXTS.round_id), 'round_id');
    need(typeof change.typed === 'boolean', 'typed');
    need(fits(change.name, change.typed ? NICKNAME : MADE_UP), 'name');
  } else if (change?.kind === 'clear') {
    need(fits(change.day, TEXTS.day), 'day');
    need(fits(change.at, TIME), 'time');
  } else throw new Refused('unknown change');
}
