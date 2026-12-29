import { comboLook } from '../game/combo';
import { flight, landings } from '../game/aftermath';
import { CUT_IN, FINALE_FORCE, forceOf, type Force } from '../game/cutin';
import type { DecoyKind } from '../game/decoys';
import type { RoundEvent, RoundState, Trophy } from '../game/round';
import { MOODS } from '../game/score';
import { PUSH_REACH, FLOOR_Y, SLOTS, WIDTH } from '../game/screen';
import type { Material, SoundName } from './effects';

/** One sound to play now. `rate` 2 is an octave higher, and `pan` runs from -1, left, to 1, right. `delay` is in seconds. */
export type Cue = { sound: SoundName; volume?: number; rate?: number; pan?: number; delay?: number };
/** The art name of the trophy in a slot, such as `trophy_star`. */
export type KindOf = (id: number) => string;

type Body = { material: Material; rate: number };
/** What each trophy is made of. Bigger ones sound lower. A name that is missing here sounds like metal. */
export const TROPHY_SOUND: Record<string, Body> = {
  trophy_silver_cup: { material: 'metal', rate: 1 },
  trophy_star: { material: 'metal', rate: 1.22 },
  trophy_yarn: { material: 'soft', rate: 1 },
  trophy_fish: { material: 'stone', rate: 1.12 },
  trophy_gold_cup: { material: 'gold', rate: 1 },
  trophy_winged_paw: { material: 'metal', rate: 0.9 },
  trophy_statue: { material: 'stone', rate: 0.86 },
  trophy_cat_tree: { material: 'wood', rate: 1 },
  trophy_grand_cup: { material: 'metal', rate: 0.8 },
};
const UNLISTED: Body = { material: 'metal', rate: 1 };

/** What each thing sounds like when it leaves the shelf, when somebody clicks it, and when it lands by itself. */
export const DECOY_SOUND: Record<DecoyKind, { leaves: SoundName; hit: readonly SoundName[]; lands: SoundName }> = {
  yarn: { leaves: 'boing', hit: ['boing'], lands: 'drop_soft' },
  glass: { leaves: 'clink', hit: ['shatter'], lands: 'shatter' },
  cactus: { leaves: 'pot', hit: ['burst', 'pot_break'], lands: 'pot_break' },
  fishbowl: { leaves: 'slosh', hit: ['splash', 'shatter'], lands: 'shatter' },
  papers: { leaves: 'rustle', hit: ['flutter'], lands: 'rustle' },
  alarm: { leaves: 'alarm', hit: ['sproing'], lands: 'clock_crash' },
  cardboard: { leaves: 'flap', hit: ['crumple'], lands: 'flap' },
};
/** What is heard after a click or a landing at `y`: water that reaches the floor, a ball and a toy that jump on. */
export function afterwards(what: DecoyKind, y: number, pan: number): Cue[] {
  const hits = landings(what, y);
  const water: Cue = { sound: 'splash', delay: flight(y), volume: what === 'glass' ? 0.6 : 0.9, rate: what === 'glass' ? 1.25 : 0.9, pan };
  switch (what) {
    case 'glass': return [water];
    case 'fishbowl': return [water, ...hits.map((delay, i): Cue => ({ sound: 'squeak', delay, rate: 1 + i * 0.08, volume: 0.5 - i * 0.1, pan }))];
    case 'yarn': return [...hits.slice(0, -1).map((delay, i): Cue => ({ sound: 'drop_soft', delay, rate: 1 + i * 0.12, volume: 0.7 - i * 0.18, pan })), { sound: 'unravel', delay: hits.at(-1)!, pan }];
    default: return [];
  }
}
/** One cat hisses at the cactus, and huffs at everything else. */
const REPLY: Partial<Record<DecoyKind, SoundName>> = { cactus: 'hiss' };

const MOOD_VOICES: readonly SoundName[] = ['mew', 'mew', 'sly', 'yowl', 'boss'];
/** Save sounds climb these keys as the streak grows, so they always fit the tune. */
const CLIMB = [0, 3, 5, 7, 10, 12, 15, 17, 19];
/** The cat's paws land this many pixels apart. */
const STRIDE = 26;
const RATTLE_SECONDS = 0.42;
/** This many trophies at most are heard when they shake at the same moment. */
const RATTLES = 3;

/** From one heartbeat of the boss to the next. */
export const heartSeconds = ({ heat, finale }: Pick<RoundState, 'heat' | 'finale'>) => (finale ? 0.5 : 1.05 - 0.35 * heat);

const panAt = (x: number) => Math.max(-1, Math.min(1, (x - WIDTH / 2) / (WIDTH / 2))) * 0.6;

/** The more it costs for this mood, the lower it sounds. */
const lost = (cost: number, { mood }: Pick<RoundState, 'mood'>): Cue[] =>
  cost ? [{ sound: 'lose', delay: 0.05, rate: Math.max(0.65, 1.1 - cost / MOODS[mood]!.points / 500) }] : [];

/** The manga page as it is seen: a slash, the word that hits, and the second slash that cuts it in two. Each mood hits higher and harder. */
export function cutInSounds(force: Force): Cue[] {
  return [
    { sound: 'slash', pan: -0.4 },
    { sound: 'slam', delay: CUT_IN.slam, volume: 0.5 + force * 0.05 },
    { sound: 'sting', delay: CUT_IN.slam, rate: 2 ** ((force - 1) / 12) },
    { sound: 'slash', delay: CUT_IN.cut, rate: 1.2, volume: 0.8, pan: 0.4 },
  ];
}
/** The cat speaks up while its new name can be read. */
const VOICE_DELAY = CUT_IN.slam + 0.25;

/** Decides which sounds the round makes. It plays nothing itself, so tests can read its answers. */
export class Director {
  private phases: Trophy['phase'][] = [];
  private beat = -1;
  private catX: number | null = null;
  private walked = 0;
  private rattles = 0;
  private second = Infinity;
  private heart = 0;
  /** Saves in a row, as heard last. */
  private combo = 0;

  events(events: readonly RoundEvent[], state: RoundState, kindOf: KindOf): Cue[] {
    // A stomp shakes the whole shelf at once. A few rattles are enough to hear that.
    const rattling = events.filter((e) => e.kind === 'shake').filter((_, i, all) => all.length <= RATTLES || i % Math.ceil(all.length / RATTLES) === 0);
    return events.flatMap((e): Cue[] => {
      switch (e.kind) {
        case 'fall': {
          const pan = panAt(SLOTS[e.id]!);
          return [{ sound: state.cat.clip.startsWith('tail_') ? 'swipe' : 'slide', pan }, { sound: 'fall', pan }];
        }
        // The same rattle as under a paw, so the ears can't tell a fake either.
        case 'shake': return rattling.includes(e) ? [{ ...this.trophy('wobble', e.id, state, kindOf), volume: 0.8 }] : [];
        case 'stomp': return [{ sound: 'stomp', volume: e.hard ? 1 : 0.65, rate: e.hard ? 1 : 1.2, pan: panAt(state.cat.x) }];
        case 'drop': return [this.trophy('drop', e.id, state, kindOf), ...this.comboStep(0)];
        case 'save': {
          const keys = CLIMB[Math.max(0, Math.min(CLIMB.length, state.streak) - 1)]!;
          const step = this.comboStep(state.streak);
          return [this.trophy('catch', e.id, state, kindOf), ...(e.gold ? [{ sound: 'fanfare', delay: 0.08 } as const] : step), { sound: 'blip', rate: 2 ** (keys / 12), pan: panAt(e.x) }];
        }
        case 'false': return [{ sound: 'tap', pan: panAt(SLOTS[e.id]!) }, { sound: 'huff', pan: panAt(state.cat.x) }, ...lost(e.cost, state), ...this.comboStep(0)];
        case 'golden': return [{ sound: 'glitter', pan: panAt(SLOTS[e.id]!) }];
        case 'bluff': return [{ sound: 'chirp', pan: panAt(state.cat.x) }];
        case 'mood': return [...cutInSounds(forceOf(e.mood)), ...(e.mood === MOODS.length - 1 ? [{ sound: 'stomp', delay: CUT_IN.end } as const] : []), { sound: MOOD_VOICES[e.mood] ?? 'mew', delay: VOICE_DELAY, pan: panAt(state.cat.x) }];
        case 'finale': return [...cutInSounds(FINALE_FORCE), { sound: 'rumble' }, { sound: 'boss', delay: VOICE_DELAY, pan: panAt(state.cat.x) }];
        case 'mouse': return [{ sound: 'squeak', pan: panAt(state.cat.x) }];
        case 'clockFell': return [{ sound: 'unhook' }];
        case 'clockLanded': return [{ sound: 'clock_crash' }];
        case 'bonus': return [{ sound: 'squeak', rate: 1.2, pan: panAt(e.x) }, { sound: 'blip', rate: 1.5 }];
        case 'time': return [...Array.from({ length: e.seconds }, (_, i): Cue => ({ sound: 'wind', rate: 1 + i * 0.07, delay: i * 0.055, pan: panAt(e.x) })), { sound: 'ding', delay: e.seconds * 0.055, pan: panAt(e.x) }];
        case 'decoy': return [{ sound: DECOY_SOUND[e.what].leaves, pan: panAt(e.x) }];
        // Its own sound for a click, sharper than when it only lands.
        case 'decoyHit': return [...DECOY_SOUND[e.what].hit.map((sound): Cue => ({ sound, pan: panAt(e.x) })), { sound: REPLY[e.what] ?? 'huff', delay: 0.05, pan: panAt(state.cat.x) }, ...lost(e.cost, state), ...afterwards(e.what, e.y, panAt(e.x))];
        case 'decoyLanded': return [{ sound: DECOY_SOUND[e.what].lands, volume: 0.55, rate: 0.85, pan: panAt(e.x) }, ...afterwards(e.what, FLOOR_Y, panAt(e.x)).map((cue) => ({ ...cue, volume: (cue.volume ?? 1) * 0.7 }))];
        case 'end': return [...[0, 0.13, 0.26].map((delay): Cue => ({ sound: 'ding', delay })), { sound: 'finish', delay: 0.3 }];
        default: return [];
      }
    });
  }

  /** Call once for every drawn frame. Finds the sounds that come from movement and time. */
  frame(state: RoundState, kindOf: KindOf): Cue[] {
    const cues: Cue[] = [];
    const { cat } = state;

    for (const t of state.trophies) {
      const before = this.phases[t.id];
      if (t.phase === 'standing' && before && before !== 'standing') cues.push(this.trophy('set', t.id, state, kindOf));
      this.phases[t.id] = t.phase;
    }

    if (cat.beat !== this.beat) {
      this.beat = cat.beat;
      this.rattles = 0;
      if (cat.clip === 'purr') cues.push({ sound: 'purr', pan: panAt(cat.x) });
      else if (cat.clip === 'doze') cues.push({ sound: 'snore', pan: panAt(cat.x) });
      else if (cat.clip.startsWith('leap_')) cues.push({ sound: 'leap', pan: panAt(cat.x) }, { sound: 'land', delay: 0.48, pan: panAt(cat.x) });
      else if (cat.clip === 'arrive') cues.push({ sound: 'paw', volume: 1.6, rate: 0.8, pan: panAt(cat.x) });
    }
    // A trophy under the paw rattles. A real push and a bluff must sound the same here.
    const side = /^hold_(left|right)$/.exec(cat.clip)?.[1];
    if (side && cat.time >= this.rattles * RATTLE_SECONDS) {
      this.rattles = Math.floor(cat.time / RATTLE_SECONDS) + 1;
      const at = cat.x + (side === 'left' ? -PUSH_REACH : PUSH_REACH);
      const id = SLOTS.findIndex((x) => Math.abs(x - at) < 1);
      if (id >= 0) cues.push(this.trophy('wobble', id, state, kindOf));
    }

    if (cat.clip.startsWith('run_') && this.catX !== null) {
      this.walked += Math.abs(cat.x - this.catX);
      if (this.walked >= STRIDE) {
        this.walked %= STRIDE;
        cues.push({ sound: 'paw', pan: panAt(cat.x) });
      }
    }
    this.catX = cat.x;

    // The boss's heart keeps its own time and speeds up, so it says nothing about the next push.
    if (state.mood === MOODS.length - 1 && !state.over && state.time >= this.heart) {
      cues.push({ sound: 'heart', volume: state.finale ? 1 : 0.7 + 0.2 * state.heat });
      this.heart = state.time + heartSeconds(state);
    }

    const second = Math.ceil(state.left);
    if (second < this.second && second >= 1 && second <= 10 && state.clock.phase === 'ticking') cues.push({ sound: 'tick', volume: second <= 3 ? 1.4 : 1 });
    this.second = second;
    return cues;
  }

  /** The combo gets a new colour, or there was one and it is over. */
  private comboStep(streak: number): Cue[] {
    const [before, now] = [comboLook(this.combo), comboLook(streak)];
    this.combo = streak;
    if (before === now) return [];
    if (!now) return [{ sound: 'combo_over', delay: 0.12 }];
    return [{ sound: 'combo', rate: 2 ** ((['blue', 'pink', 'red', 'gold'].indexOf(now) * 3) / 12), delay: 0.06 }];
  }

  private trophy(action: 'drop' | 'catch' | 'set' | 'wobble', id: number, state: RoundState, kindOf: KindOf): Cue {
    const { material, rate } = TROPHY_SOUND[state.trophies[id]!.gold ? 'trophy_gold_cup' : kindOf(id)] ?? UNLISTED;
    return { sound: `${action}_${material}`, rate, pan: panAt(SLOTS[id]!) };
  }
}
