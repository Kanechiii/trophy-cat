import { warm } from './pace';
import { SLOTS } from './screen';

export type Trick = 'push' | 'tap' | 'stare' | 'double' | 'tail' | 'nap' | 'gift' | 'clock' | 'zoomies';
export type Side = 'left' | 'right';
export type CatClip =
  | 'idle' | 'purr' | 'doze_off' | 'doze' | 'wake' | 'arrive' | 'boss_rise'
  | `${'reach' | 'hold' | 'push' | 'fake' | 'tail' | 'nap_push' | 'run'}_${Side}`;
export type Cue = { at: number; kind: 'fall'; slot: number } | { at: number; kind: 'bluff' | 'mouse' | 'clock' };
/** One thing the cat does: a clip for some seconds, maybe moving, with cues at exact times. */
export type Beat = { clip: CatClip; seconds: number; to?: number; cues?: Cue[] };

/** Seconds into a clip when the trophy leaves the shelf. These match `trophy_leaves_shelf` in the art. */
export const LEAVES = { push: 0.2, tail: 0.6, nap_push: 0.65 } as const;
/** Clip lengths in seconds. These match the art. */
export const LENGTH = { reach: 0.5, fake: 1.1, doze_off: 0.6, arrive: 0.4, boss_rise: 0.6 } as const;

/** One number for each mood, Curious first, and one for the finale. First guesses, to be tuned with players. */
const RUN_SPEED = [140, 170, 200, 240, 260, 280];
const HOLD = [0.45, 0.4, 0.35, 0.3, 0.25, 0.2];
const AFTER_PUSH = [1.1, 0.8, 0.65, 0.55, 0.5, 0.4];
const REST = [0.6, 0.45, 0.35, 0.25, 0.2, 0.1];
/** The first push of a round is held this long, so it teaches the rule. */
const FIRST_HOLD = 1.1;
const GOLD_TARGET_CHANCE = 0.3;

/** A trick listed twice comes up twice as often. */
const DECKS: Trick[][] = [
  ['push'],
  ['push', 'push', 'tap', 'tap', 'double', 'gift', 'stare'],
  ['push', 'tap', 'stare', 'double', 'tail', 'tail', 'nap', 'clock', 'gift'],
  ['push', 'tap', 'double', 'tail', 'nap', 'clock', 'zoomies', 'zoomies'],
  ['push', 'tap', 'stare', 'double', 'tail', 'clock', 'zoomies', 'zoomies'],
];
/** The clock stays on the wall for the last seconds, and there is no time for a nap. */
const FINALE_DECK: Trick[] = ['push', 'tap', 'double', 'double', 'tail', 'zoomies', 'zoomies'];

/** What a mood opens with: a toy to catch while its sign is up, then the trick that is new. */
export const OPENING: readonly (readonly Trick[])[] = [[], ['gift', 'tap'], ['gift', 'tail', 'nap'], ['gift', 'zoomies'], ['zoomies']];

/** Numbers from 0 up to 1. The same seed always gives the same list (mulberry32, public domain). */
export function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)]!;

/** Only a push may come twice in a row, or the player could rule it out. */
export function nextTrick(mood: number, last: Trick | null, random: () => number, finale = false): Trick {
  return pick((finale ? FINALE_DECK : DECKS[mood]!).filter((trick) => trick === 'push' || trick !== last), random);
}

export type Shelf = { catX: number; standing: boolean[]; gold: number | null; mood: number; first: boolean; heat?: number; finale?: boolean };

/** Turns a trick into beats. Falls back to a push, or a short wait, when the trick has no room. */
export function planTrick(trick: Trick, shelf: Shelf, random: () => number): Beat[] {
  const { catX, standing, gold, mood, first, heat = 0, finale = false } = shelf;
  const now = (list: readonly number[]) => warm(list, mood, heat);
  const speed = now(RUN_SPEED);
  const rest: Beat = { clip: 'idle', seconds: now(REST) };
  const run = (to: number, from = catX, cues?: Cue[]): Beat[] =>
    to === from ? [] : [{ clip: to > from ? 'run_right' : 'run_left', seconds: Math.abs(to - from) / speed, to, cues }];

  if (trick === 'gift') return [{ clip: 'purr', seconds: 0.8, cues: [{ at: 0.1, kind: 'mouse' }] }, rest];
  if (trick === 'clock') return [{ clip: 'idle', seconds: 0.8, cues: [{ at: 0.5, kind: 'clock' }] }, rest];

  if (trick === 'zoomies') {
    const rightward = catX < SLOTS[3]!;
    const start = rightward ? SLOTS[0]! : SLOTS[6]!;
    const end = rightward ? SLOTS[6]! : SLOTS[0]!;
    // Every other trophy at most, so each fall can still be reached.
    const odd = random() < 0.5 ? 1 : 0;
    const passed = SLOTS.map((_, slot) => slot).filter((slot) => slot % 2 === odd && standing[slot]);
    while (passed.length > (finale ? 4 : 3)) passed.splice(Math.floor(random() * passed.length), 1);
    const cues = passed
      .map((slot): Cue => ({ at: Math.abs(SLOTS[slot]! - start) / speed, kind: 'fall', slot }))
      .sort((a, b) => a.at - b.at);
    if (cues.length) return [...run(start), ...run(end, start, cues), { clip: 'arrive', seconds: LENGTH.arrive }, rest];
  }

  // The cat stands one slot away from its target. Two-sided tricks need a trophy on both sides.
  const twoSided = trick === 'double' || trick === 'tail';
  const spots = SLOTS.flatMap((x, cat) =>
    (['left', 'right'] as const).map((side) => ({ x, side, slot: side === 'left' ? cat - 1 : cat + 1, other: side === 'left' ? cat + 1 : cat - 1 })),
  ).filter((spot) => standing[spot.slot] && (!twoSided || standing[spot.other]));
  if (!spots.length) return twoSided ? planTrick('push', shelf, random) : [rest];

  const near = spots.filter((spot) => Math.abs(spot.x - catX) <= SLOTS[2]! - SLOTS[0]!);
  const golden = spots.filter((spot) => spot.slot === gold);
  const spot = golden.length && random() < GOLD_TARGET_CHANCE ? pick(golden, random) : pick(near.length ? near : spots, random);
  const { side, slot } = spot;
  const otherSide: Side = side === 'left' ? 'right' : 'left';

  const reach: Beat = { clip: `reach_${side}`, seconds: LENGTH.reach };
  const hold = (seconds: number): Beat => ({ clip: `hold_${side}`, seconds });
  const push = (toward: Side, at: number, seconds: number): Beat => ({ clip: `push_${toward}`, seconds, cues: [{ at: LEAVES.push, kind: 'fall', slot: at }] });
  const pushed = push(side, slot, now(AFTER_PUSH));
  const fake: Beat = { clip: `fake_${side}`, seconds: LENGTH.fake, cues: [{ at: 0.6, kind: 'bluff' }] };
  const go = run(spot.x);

  switch (trick) {
    case 'tap':
      return [...go, reach, hold(now(HOLD)), fake, rest];
    case 'stare':
      return [...go, reach, hold(1.2), random() < 0.5 ? pushed : fake, rest];
    case 'double':
      return [...go, reach, hold(now(HOLD)), push(side, slot, 0.5), push(otherSide, spot.other, now(AFTER_PUSH)), rest];
    case 'tail':
      // It reaches one way and knocks the trophy on the other side with its tail.
      return [...go, reach, hold(now(HOLD)), { clip: `tail_${otherSide}`, seconds: 1.3, cues: [{ at: LEAVES.tail, kind: 'fall', slot: spot.other }] }, rest];
    case 'nap':
      return [...go, { clip: 'doze_off', seconds: LENGTH.doze_off }, { clip: 'doze', seconds: 0.5 + random() * 0.6 },
        { clip: `nap_push_${side}`, seconds: 1.15, cues: [{ at: LEAVES.nap_push, kind: 'fall', slot }] }, rest];
    default:
      return [...go, reach, hold(first ? FIRST_HOLD : now(HOLD)), pushed, rest];
  }
}
