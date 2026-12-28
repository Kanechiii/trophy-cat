import { ownName } from './nickname';

export type Entry = {
  /** Stays the same when the name changes. */
  id: string;
  name: string;
  award: string;
  /** The trophy's sheet name, such as `trophy_star`. */
  trophy: string;
  score: number;
  /** Trophies this player saved in their round. Unknown for players from before this was kept. */
  saved: number | null;
  /** Falls it was saved from, and times it hit the floor. */
  survived: number;
  drops: number;
  /** Made up to fill an empty shelf. Always labelled on screen. */
  sample: boolean;
};

/** Every player wins one of these. */
export const PLAIN_TROPHIES = ['trophy_silver_cup', 'trophy_star', 'trophy_yarn', 'trophy_fish'];
/** Taller and rarer: only for a high score. */
export const GRAND_TROPHIES = ['trophy_winged_paw', 'trophy_statue', 'trophy_grand_cup', 'trophy_cat_tree'];
export const TROPHIES = [...PLAIN_TROPHIES, ...GRAND_TROPHIES];
/** The final score for one paw, two paws and so on. Every player meets every mood, so the paws are for points. */
export const PAWS_FROM = [0, 7000, 14000, 22000, 33000] as const;
export const pawsFor = (score: number): number => PAWS_FROM.filter((from) => score >= from).length;
/** Four paws win a grand trophy. */
export const GRAND_FROM = PAWS_FROM[3];

/** v3: rounds are 2:00 long and clocks add time. Scores from the rounds before that can't be compared, so they are left out. */
export const SHELF_KEY = 'trophy-cat.shelf.v3';
const ON_SHELF = 7;
/** Trophies of the best players that always stand on the shelf. */
const BEST_ON_SHELF = 3;
/** The napping cat sits in front of this place. */
const MIDDLE = 3;
/** Far more players than a day at a booth, and small enough for any browser. */
const MOST_ENTRIES = 1000;

/** The two words of a made-up name. */
export const FIRST = ['Cosmic', 'Gentle', 'Secret', 'Fearless', 'Sunny', 'Quiet', 'Brave', 'Sleepy', 'Lucky', 'Polite', 'Velvet', 'Humble', 'Tiny', 'Jolly', 'Clever', 'Mellow', 'Speedy', 'Fuzzy', 'Golden', 'Curious'];
export const SECOND = ['Waffle', 'Falcon', 'Mitten', 'Pebble', 'Dumpling', 'Comet', 'Noodle', 'Rocket', 'Biscuit', 'Tornado', 'Pancake', 'Yeti', 'Muffin', 'Otter', 'Teapot', 'Badger', 'Cookie', 'Puffin', 'Button', 'Turnip'];

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)]!;

export function trophyFor(score: number, random: () => number): string {
  return pick(score >= GRAND_FROM ? GRAND_TROPHIES : PLAIN_TROPHIES, random);
}

export type Bandage = 'worn' | 'gauze';

/** Plasters or a long gauze strip. It looks random, but a trophy keeps its kind all day without saving anything more. */
export function bandageFor(id: string): Bandage {
  let hash = 0x811c9dc5;
  for (const letter of id) hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193) >>> 0;
  return (hash >>> 16) % 2 ? 'gauze' : 'worn';
}

/** A made-up name, for everybody who does not enter one. Tries not to repeat one from today. */
export function makeName(taken: ReadonlySet<string>, random: () => number): string {
  let name = '';
  for (let i = 0; i < 40; i++) {
    name = `${pick(FIRST, random)} ${pick(SECOND, random)}`;
    if (!taken.has(name)) break;
  }
  return name;
}

const samples = (): Entry[] =>
  ([
    ['Sample Rocket', 'Fastest Paws', 'trophy_winged_paw', 35870, 68, 12, 1],
    ['Sample Comet', 'Perfect Patience', 'trophy_statue', 29440, 61, 9, 0],
    ['Sample Biscuit', 'Cat Whisperer', 'trophy_yarn', 21410, 54, 7, 0],
    ['Sample Pancake', 'Fastest Paws', 'trophy_silver_cup', 19100, 50, 6, 0],
    ['Sample Tornado', 'Best Dive', 'trophy_fish', 15940, 45, 4, 2],
    ['Sample Yeti', 'Best Dive', 'trophy_star', 12840, 38, 3, 1],
    ['Sample Noodle', 'Most Fooled by a Cat', 'trophy_yarn', 8560, 29, 2, 3],
    ['Sample Otter', 'Emotional Support Human', 'trophy_fish', 4530, 17, 1, 5],
  ] as const).map(([name, award, trophy, score, saved, survived, drops]) => ({ id: name, name, award, trophy, score, saved, survived, drops, sample: true }));

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const isLabel = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 30;

/** Copies only the fields it knows, and only when every one of them makes sense. */
function readEntry(value: unknown): Entry[] {
  const e = value as Partial<Entry> | null;
  if (!e || typeof e !== 'object' || !isLabel(e.name) || !isLabel(e.award) || !TROPHIES.includes(e.trophy as string)) return [];
  // Early clicks can bring a score below zero.
  if (!Number.isInteger(e.score) || !isCount(e.survived) || !isCount(e.drops)) return [];
  // Players from before names could change have no id.
  return [{ id: isLabel(e.id) ? e.id : e.name, name: e.name, award: e.award, trophy: e.trophy!, score: e.score!, saved: isCount(e.saved) ? e.saved : null, survived: e.survived, drops: e.drops, sample: false }];
}

const byScore = (list: readonly Entry[]) => [...list].sort((a, b) => b.score - a.score);

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Everyone who played today. If saving fails, it carries on from memory. */
export class Shelf {
  /** Oldest first. */
  private players: Entry[] = [];
  private samples = samples();
  private readonly store: () => Store;
  private day: string;
  /** False after the browser refused to save. */
  saving = true;

  /** `store` is a function, because some browsers throw as soon as `localStorage` is touched. */
  constructor(store: () => Store, day: string) {
    this.store = store;
    this.day = day;
    this.refresh();
  }

  /** Takes over what is saved, so a second window with the game shows the same players. Not during a round. */
  refresh() {
    // After a failed save, the players in memory are the newer ones.
    if (this.saving) this.players = this.read() ?? this.players;
  }

  /** The saved players of today, or null if there are none to trust. */
  private read(): Entry[] | null {
    try {
      const saved = JSON.parse(this.store().getItem(SHELF_KEY) ?? 'null');
      // Nobody needs yesterday's names any more, so they do not wait for the first player of the new day.
      if (typeof saved?.day === 'string' && saved.day < this.day) this.store().setItem(SHELF_KEY, 'null');
      return saved?.day === this.day && Array.isArray(saved.players) ? saved.players.flatMap(readEntry).slice(-MOST_ENTRIES) : null;
    } catch {
      return null;
    }
  }

  /** Call this between players. A new day starts with an empty shelf. */
  openDay(day: string) {
    if (day === this.day) return;
    this.day = day;
    this.samples = samples();
    // Another window may already have players for the new day.
    this.players = this.read() ?? [];
  }

  names(): Set<string> {
    return new Set(this.players.map((p) => p.name));
  }

  /** Seven trophies for the next round. The newest player's and today's three best are always there, and never behind the napping cat. */
  pick(random: () => number): Entry[] {
    const shuffle = (list: Entry[]) => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [list[i], list[j]] = [list[j]!, list[i]!];
      }
      return list;
    };
    const always = new Set([...(this.newest ? [this.newest] : []), ...this.best(BEST_ON_SHELF)]);
    const others = this.players.filter((p) => !always.has(p));
    const shown = shuffle([...always, ...shuffle(others), ...shuffle([...this.samples])].slice(0, ON_SHELF));
    if (always.has(shown[MIDDLE]!)) {
      const free = shown.findIndex((entry) => !always.has(entry));
      [shown[MIDDLE], shown[free]] = [shown[free]!, shown[MIDDLE]!];
    }
    return shown;
  }

  add(entry: Entry) {
    this.gather(entry);
    this.save();
  }

  /** Gives a player the name they chose. If somebody has it already, a number is added. */
  rename(entry: Entry, name: string) {
    if (!this.players.includes(entry)) return;
    if (entry === this.newest) this.gather(entry);
    entry.name = ownName(name, new Set(this.players.filter((p) => p !== entry).map((p) => p.name)));
    this.save();
  }

  /** Everybody else, then this player as the newest. Players and names that another window saved during this round stay. */
  private gather(entry: Entry) {
    const mine = new Map(this.players.map((p) => [p.id, p]));
    const others = (this.saving ? this.read() ?? [] : []).filter((saved) => {
      const known = mine.get(saved.id);
      if (known) known.name = saved.name;
      return !known && saved.id !== entry.id;
    });
    this.players = [...this.players.filter((p) => p !== entry), ...others, entry].slice(-MOST_ENTRIES);
  }

  /** Newest first, for staff. */
  list(): readonly Entry[] {
    return [...this.players].reverse();
  }

  /** Counts what a round did to a trophy that stood on the shelf. */
  record(entry: Entry, saves: number, drops: number) {
    entry.survived += saves;
    entry.drops += drops;
  }

  /** Best scores first. Samples show what the list is for until somebody has played, and then leave it to real players. */
  top(count: number): Entry[] {
    return this.count ? this.best(count) : byScore(this.samples).slice(0, count);
  }

  /** The same list, but the newest player always gets a line, so they can find themselves. */
  board(count: number): Entry[] {
    const rows = this.top(count);
    if (this.newest && !rows.includes(this.newest)) rows[rows.length - 1] = this.newest;
    return rows;
  }

  get newest(): Entry | undefined {
    return this.players.at(-1);
  }

  private best(count: number): Entry[] {
    return byScore(this.players).slice(0, count);
  }

  /** Place among today's players, starting at 1. */
  rank(entry: Entry): number {
    return 1 + this.players.filter((p) => p.score > entry.score).length;
  }

  /** The closest player above, and the points that reach their place. Null at the top. Samples are nobody to beat. */
  next(entry: Entry): { points: number; rank: number } | null {
    const above = this.players.filter((p) => p.score > entry.score);
    if (!above.length) return null;
    const score = Math.min(...above.map((p) => p.score));
    return { points: score - entry.score, rank: 1 + above.filter((p) => p.score > score).length };
  }

  /** Trophies that everybody saved today, for the booth goal. */
  get saved(): number {
    return this.players.reduce((sum, p) => sum + (p.saved ?? 0), 0);
  }

  get count(): number {
    return this.players.length;
  }

  clear() {
    this.players = [];
    this.samples = samples();
    this.save();
  }

  private save() {
    try {
      this.store().setItem(SHELF_KEY, JSON.stringify({ day: this.day, players: this.players }));
      this.saving = true;
    } catch {
      this.saving = false;
    }
  }
}
