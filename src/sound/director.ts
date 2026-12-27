import type { RoundEvent, RoundState, Trophy } from '../game/round';
import { MOODS } from '../game/score';
import { PUSH_REACH, SLOTS, WIDTH } from '../game/screen';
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

const MOOD_VOICES: readonly SoundName[] = ['mew', 'mew', 'sly', 'yowl', 'boss'];
/** Save sounds climb these keys as the streak grows, so they always fit the tune. */
const CLIMB = [0, 3, 5, 7, 10, 12, 15, 17, 19];
/** The cat's paws land this many pixels apart. */
const STRIDE = 26;
const RATTLE_SECONDS = 0.42;

/** From one heartbeat of the boss to the next. */
export const heartSeconds = ({ heat, finale }: Pick<RoundState, 'heat' | 'finale'>) => (finale ? 0.5 : 1.05 - 0.35 * heat);

const panAt = (x: number) => Math.max(-1, Math.min(1, (x - WIDTH / 2) / (WIDTH / 2))) * 0.6;

/** Decides which sounds the round makes. It plays nothing itself, so tests can read its answers. */
export class Director {
  private phases: Trophy['phase'][] = [];
  private beat = -1;
  private catX: number | null = null;
  private walked = 0;
  private rattles = 0;
  private second = Infinity;
  private heart = 0;

  events(events: readonly RoundEvent[], state: RoundState, kindOf: KindOf): Cue[] {
    return events.flatMap((e): Cue[] => {
      switch (e.kind) {
        case 'fall': {
          const pan = panAt(SLOTS[e.id]!);
          return [{ sound: state.cat.clip.startsWith('tail_') ? 'swipe' : 'slide', pan }, { sound: 'fall', pan }];
        }
        case 'drop': return [this.trophy('drop', e.id, state, kindOf)];
        case 'save': {
          const keys = CLIMB[Math.max(0, Math.min(CLIMB.length, state.streak) - 1)]!;
          const fanfare = e.gold ? [0, 4, 7, 12].map((up, i): Cue => ({ sound: 'blip', rate: 2 ** (up / 12), delay: 0.12 + i * 0.08 })) : [];
          return [this.trophy('catch', e.id, state, kindOf), ...fanfare, { sound: 'blip', rate: 2 ** (keys / 12), pan: panAt(e.x) }];
        }
        case 'false': return [{ sound: 'tap', pan: panAt(SLOTS[e.id]!) }, { sound: 'huff', pan: panAt(state.cat.x) }];
        case 'golden': return [{ sound: 'ding', rate: 1.3, pan: panAt(SLOTS[e.id]!) }, { sound: 'rise', rate: 1.5, volume: 0.7 }];
        case 'bluff': return [{ sound: 'chirp', pan: panAt(state.cat.x) }];
        case 'mood': return [{ sound: 'rise' }, ...(e.mood === MOODS.length - 1 ? [{ sound: 'stomp', delay: 0.25 } as const] : []), { sound: MOOD_VOICES[e.mood] ?? 'mew', delay: 0.3, pan: panAt(state.cat.x) }];
        case 'finale': return [{ sound: 'rise', rate: 1.2 }, { sound: 'rumble' }, { sound: 'boss', delay: 0.5, pan: panAt(state.cat.x) }];
        case 'mouse': return [{ sound: 'squeak', pan: panAt(state.cat.x) }];
        case 'clockFell': return [{ sound: 'unhook' }];
        case 'clockLanded': return [{ sound: 'clock_crash' }];
        case 'bonus': return [{ sound: 'squeak', rate: 1.2, pan: panAt(e.x) }, { sound: 'blip', rate: 1.5 }];
        case 'time': return [{ sound: 'ding', pan: panAt(e.x) }, { sound: 'rise', rate: 1.35, volume: 0.8 }];
        case 'glass': return [{ sound: 'clink', pan: panAt(state.cat.x) }];
        // Its own sound for a click, sharper than when it only lands.
        case 'glassHit': return [{ sound: 'shatter', pan: panAt(e.x) }, { sound: 'huff', delay: 0.05, pan: panAt(state.cat.x) }];
        case 'glassLanded': return [{ sound: 'shatter', volume: 0.55, rate: 0.85, pan: panAt(e.x) }];
        case 'end': return [{ sound: 'finish' }, { sound: 'ding' }];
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
      else if (cat.clip.startsWith('leap_')) cues.push({ sound: 'swipe', rate: 0.85, pan: panAt(cat.x) }, { sound: 'paw', volume: 1.8, rate: 0.8, delay: 0.48, pan: panAt(cat.x) });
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

  private trophy(action: 'drop' | 'catch' | 'set' | 'wobble', id: number, state: RoundState, kindOf: KindOf): Cue {
    const { material, rate } = TROPHY_SOUND[state.trophies[id]!.gold ? 'trophy_gold_cup' : kindOf(id)] ?? UNLISTED;
    return { sound: `${action}_${material}`, rate, pan: panAt(SLOTS[id]!) };
  }
}
