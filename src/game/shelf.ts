import { MOODS } from './score';

export type Entry = {
  name: string;
  award: string;
  /** The trophy's sheet name, such as `trophy_star`. */
  trophy: string;
  score: number;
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
/** Reaching Zoomies wins a grand trophy. */
export const GRAND_FROM = MOODS[3]!.from;

const KEY = 'trophy-cat.shelf.v1';
const ON_SHELF = 7;
/** The napping cat sits in front of this place. */
const MIDDLE = 3;
/** Far more players than a day at a booth, and small enough for any browser. */
const MOST_ENTRIES = 1000;

const FIRST = ['Cosmic', 'Gentle', 'Secret', 'Fearless', 'Sunny', 'Quiet', 'Brave', 'Sleepy', 'Lucky', 'Polite', 'Velvet', 'Humble', 'Tiny', 'Jolly', 'Clever', 'Mellow', 'Speedy', 'Fuzzy', 'Golden', 'Curious'];
const SECOND = ['Waffle', 'Falcon', 'Mitten', 'Pebble', 'Dumpling', 'Comet', 'Noodle', 'Rocket', 'Biscuit', 'Tornado', 'Pancake', 'Yeti', 'Muffin', 'Otter', 'Teapot', 'Badger', 'Cookie', 'Puffin', 'Button', 'Turnip'];

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)]!;

export function trophyFor(score: number, random: () => number): string {
  return pick(score >= GRAND_FROM ? GRAND_TROPHIES : PLAIN_TROPHIES, random);
}

export type Bandage = 'worn' | 'gauze';

/** Plasters or a long gauze strip. It looks random, but a trophy keeps its kind all day without saving anything more. */
export function bandageFor(name: string): Bandage {
  let hash = 0x811c9dc5;
  for (const letter of name) hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193) >>> 0;
  return (hash >>> 16) % 2 ? 'gauze' : 'worn';
}

/** A made-up name, so nobody types their own. Tries not to repeat one from today. */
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
    ['Sample Rocket', 'Fastest Paws', 'trophy_winged_paw', 5630, 12, 1],
    ['Sample Comet', 'Perfect Patience', 'trophy_statue', 4210, 9, 0],
    ['Sample Biscuit', 'Cat Whisperer', 'trophy_yarn', 3340, 7, 0],
    ['Sample Pancake', 'Fastest Paws', 'trophy_silver_cup', 2790, 6, 0],
    ['Sample Tornado', 'Best Dive', 'trophy_fish', 1960, 4, 2],
    ['Sample Yeti', 'Best Dive', 'trophy_star', 1420, 3, 1],
    ['Sample Noodle', 'Most Fooled by a Cat', 'trophy_yarn', 880, 2, 3],
    ['Sample Otter', 'Emotional Support Human', 'trophy_fish', 310, 1, 5],
  ] as const).map(([name, award, trophy, score, survived, drops]) => ({ name, award, trophy, score, survived, drops, sample: true }));

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const isLabel = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 30;

/** Copies only the fields it knows, and only when every one of them makes sense. */
function readEntry(value: unknown): Entry[] {
  const e = value as Partial<Entry> | null;
  if (!e || typeof e !== 'object' || !isLabel(e.name) || !isLabel(e.award) || !TROPHIES.includes(e.trophy as string)) return [];
  if (!isCount(e.score) || !isCount(e.survived) || !isCount(e.drops)) return [];
  return [{ name: e.name, award: e.award, trophy: e.trophy!, score: e.score, survived: e.survived, drops: e.drops, sample: false }];
}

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
    try {
      const saved = JSON.parse(this.store().getItem(KEY) ?? 'null');
      if (saved?.day === day && Array.isArray(saved.players)) this.players = saved.players.flatMap(readEntry).slice(-MOST_ENTRIES);
    } catch {
      this.players = [];
    }
  }

  /** Call this between players. A new day starts with an empty shelf. */
  openDay(day: string) {
    if (day === this.day) return;
    this.day = day;
    this.clear();
  }

  names(): Set<string> {
    return new Set(this.players.map((p) => p.name));
  }

  /** Seven trophies for the next round. The newest player's is always there, and never behind the napping cat. */
  pick(random: () => number): Entry[] {
    const shuffle = (list: Entry[]) => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [list[i], list[j]] = [list[j]!, list[i]!];
      }
      return list;
    };
    const newest = this.players.at(-1);
    const chosen = [...(newest ? [newest] : []), ...shuffle(this.players.slice(0, -1)), ...shuffle([...this.samples])].slice(0, ON_SHELF);
    const shown = shuffle(chosen);
    if (newest && shown[MIDDLE] === newest) [shown[MIDDLE], shown[MIDDLE - 1]] = [shown[MIDDLE - 1]!, newest];
    return shown;
  }

  add(entry: Entry) {
    this.players.push(entry);
    this.players = this.players.slice(-MOST_ENTRIES);
    this.save();
  }

  /** Counts what a round did to a trophy that stood on the shelf. */
  record(entry: Entry, saves: number, drops: number) {
    entry.survived += saves;
    entry.drops += drops;
  }

  /** Best scores first. Samples only fill the places no player has taken. */
  top(count: number): Entry[] {
    const best = (list: Entry[]) => [...list].sort((a, b) => b.score - a.score);
    const players = best(this.players).slice(0, count);
    return best([...players, ...best(this.samples).slice(0, count - players.length)]);
  }

  /** Place among today's players, starting at 1. */
  rank(entry: Entry): number {
    return 1 + this.players.filter((p) => p.score > entry.score).length;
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
      this.store().setItem(KEY, JSON.stringify({ day: this.day, players: this.players }));
      this.saving = true;
    } catch {
      this.saving = false;
    }
  }
}
