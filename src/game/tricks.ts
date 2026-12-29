import { warm } from './pace';
import { PUSH_REACH, SLOTS } from './screen';

export type Trick = 'push' | 'tap' | 'stare' | 'double' | 'tail' | 'nap' | 'gift' | 'decoy' | 'clock' | 'golden' | 'leap' | 'zoomies' | 'shake' | 'stomp';
export type Side = 'left' | 'right';
export type CatClip =
  | 'idle' | 'purr' | 'doze_off' | 'doze' | 'wake' | 'arrive' | 'boss_rise' | 'stomp'
  | `${'reach' | 'hold' | 'push' | 'fake' | 'tail' | 'nap_push' | 'run' | 'leap'}_${Side}`;
export type Cue =
  | { at: number; kind: 'fall'; slot: number; /** How many fall at this same moment. */ together?: number }
  | { at: number; kind: 'golden'; slot: number }
  /** It wobbles as if it was about to fall, but only a fall is a fall. */
  | { at: number; kind: 'shake'; slot: number; seconds: number }
  | { at: number; kind: 'bluff' | 'mouse' | 'decoy' | 'clock' }
  /** A paw hits the desk. `hard` is the one that drops trophies. */
  | { at: number; kind: 'stomp'; hard: boolean };
/** One thing the cat does: a clip for some seconds, maybe moving, with cues at exact times. */
export type Beat = { clip: CatClip; seconds: number; to?: number; /** How high it jumps on the way. */ hop?: number; cues?: Cue[] };

/** Seconds into a clip when the trophy leaves the shelf. These match `trophy_leaves_shelf` in the art. */
export const LEAVES = { push: 0.2, tail: 0.6, nap_push: 0.65 } as const;
/** Clip lengths in seconds. These match the art. */
export const LENGTH = { reach: 0.5, fake: 1.1, doze_off: 0.6, arrive: 0.4, boss_rise: 0.6, leap: 0.5 } as const;
/** One paw comes down and everything shakes. The other one comes down, and trophies fall. These match the art. */
export const STOMP = { seconds: 1, first: 0.3, second: 0.7 } as const;

/** One number for each mood, Curious first, and one for the finale. First guesses, to be tuned with players. */
const RUN_SPEED = [140, 170, 200, 240, 260, 280];
const HOLD = [0.45, 0.4, 0.35, 0.3, 0.25, 0.2];
const AFTER_PUSH = [1.1, 0.8, 0.65, 0.55, 0.5, 0.4];
const REST = [0.6, 0.45, 0.35, 0.25, 0.2, 0.1];
/** The first push of a round is held this long, so it teaches the rule. */
const FIRST_HOLD = 1.1;
/** The cat pretends first this often before it pushes the golden trophy. */
const GOLDEN_BLUFFS = 0.5;
/** A leap crosses at least this many places, so the eyes have to follow. */
const LEAP_PLACES = 3;
const LEAP_HEIGHT = 44;
const LEAP_BLUFFS = 0.4;
/** How often a trophy shakes when the cat walks past it, and for how long. */
const PASSING = { chance: 0.5, seconds: 0.55 };
/** How often a trophy that shakes beside a push really falls with it, for each mood. The others only shake. */
const JOINS = [0, 0, 0.5, 0.5, 0.6];
/** How often the cat only pretends while another trophy shakes, so nothing falls at all. */
const SHAKE_BLUFFS = 0.25;
/** The places between a trophy that shakes and the target, so the eyes have to jump. */
const SHAKE_PLACES = 2;
/** How often a stomp drops three and not two. */
const THREE = { boss: 0.35, finale: 0.6 };
/** Everything goes on shaking this long after the second paw, so the ones that fall have to be picked out. */
const STOMP_SHAKES_ON = 0.45;
const AFTER_STOMP = 0.6;

/** A trick listed twice comes up twice as often. */
const DECKS: Trick[][] = [
  ['push'],
  ['push', 'push', 'tap', 'tap', 'double', 'gift', 'stare', 'decoy', 'shake', 'shake'],
  ['push', 'tap', 'stare', 'double', 'tail', 'nap', 'leap', 'leap', 'decoy', 'decoy', 'gift', 'shake', 'shake'],
  ['push', 'tap', 'double', 'tail', 'nap', 'leap', 'decoy', 'decoy', 'zoomies', 'zoomies', 'zoomies', 'shake'],
  ['push', 'tap', 'stare', 'double', 'tail', 'leap', 'leap', 'decoy', 'decoy', 'zoomies', 'shake', 'stomp', 'stomp', 'stomp'],
];
/** No time for a nap or a toy. */
const FINALE_DECK: Trick[] = ['push', 'tap', 'double', 'double', 'tail', 'leap', 'decoy', 'decoy', 'zoomies', 'zoomies', 'shake', 'stomp', 'stomp', 'stomp'];

/** What a mood opens with: a toy to catch, then the trick that is new. */
export const OPENING: readonly (readonly Trick[])[] = [[], ['gift', 'tap', 'shake', 'decoy'], ['gift', 'leap', 'shake', 'decoy', 'tail'], ['gift', 'zoomies', 'decoy', 'leap'], ['stomp', 'zoomies', 'decoy']];
/** And the finale. */
export const FINALE_OPENING: readonly Trick[] = ['stomp'];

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

export type Shelf = { catX: number; standing: boolean[]; mood: number; first: boolean; heat?: number; finale?: boolean };

/** Turns a trick into beats. Falls back to a push, or a short wait, when the trick has no room. */
export function planTrick(trick: Trick, shelf: Shelf, random: () => number): Beat[] {
  const { catX, standing, mood, first, heat = 0, finale = false } = shelf;
  const now = (list: readonly number[]) => warm(list, mood, heat);
  const speed = now(RUN_SPEED);
  const rest: Beat = { clip: 'idle', seconds: now(REST) };
  const run = (to: number, from = catX, cues?: Cue[]): Beat[] =>
    to === from ? [] : [{ clip: to > from ? 'run_right' : 'run_left', seconds: Math.abs(to - from) / speed, to, cues }];

  /** Shakes for trophies on the way from one place to another. The one the cat goes for is left out: that would give it away. */
  const passing = (from: number, to: number, seconds: number, target: number): Cue[] =>
    first ? [] : SLOTS.map((x, slot) => ({ x, slot }))
      .filter(({ x, slot }) => standing[slot] && slot !== target && (to > from ? x > from && x <= to : x < from && x >= to) && random() < PASSING.chance)
      .map(({ x, slot }): Cue => ({ at: (Math.abs(x - from) / Math.abs(to - from)) * seconds, kind: 'shake', slot, seconds: PASSING.seconds }))
      .sort((a, b) => a.at - b.at);

  if (trick === 'gift') return [{ clip: 'purr', seconds: 0.8, cues: [{ at: 0.1, kind: 'mouse' }] }, rest];
  // It is in the air while the cat already reaches for a real trophy, or pretends to.
  if (trick === 'decoy') return [{ clip: 'idle', seconds: 0.35, cues: [{ at: 0.1, kind: 'decoy' }] }, ...planTrick(random() < 0.6 ? 'push' : 'tap', shelf, random)];
  if (trick === 'clock') return [{ clip: 'idle', seconds: 0.8, cues: [{ at: 0.5, kind: 'clock' }] }, rest];

  if (trick === 'zoomies') {
    const rightward = catX < SLOTS[3]!;
    const start = rightward ? SLOTS[0]! : SLOTS[6]!;
    const end = rightward ? SLOTS[6]! : SLOTS[0]!;
    // Every other trophy at most, so each fall can still be reached.
    const odd = random() < 0.5 ? 1 : 0;
    const passed = SLOTS.map((_, slot) => slot).filter((slot) => slot % 2 === odd && standing[slot]);
    while (passed.length > (finale ? 4 : 3)) passed.splice(Math.floor(random() * passed.length), 1);
    // It touches every trophy on the way. Some fall, and the others only shake.
    const cues = SLOTS.flatMap((x, slot): Cue[] => {
      if (!standing[slot]) return [];
      const at = Math.abs(x - start) / speed;
      return [passed.includes(slot) ? { at, kind: 'fall', slot } : { at, kind: 'shake', slot, seconds: PASSING.seconds }];
    }).sort((a, b) => a.at - b.at);
    if (passed.length) return [...run(start), ...run(end, start, cues), { clip: 'arrive', seconds: LENGTH.arrive }, rest];
  }

  if (trick === 'stomp') {
    const up = SLOTS.map((_, slot) => slot).filter((slot) => standing[slot]);
    if (up.length < 2) return planTrick('push', shelf, random);
    const count = random() < (finale ? THREE.finale : THREE.boss) ? 3 : 2;
    const down = [...up];
    while (down.length > count) down.splice(Math.floor(random() * down.length), 1);
    return [
      { clip: 'stomp', seconds: STOMP.seconds, cues: [
        { at: STOMP.first, kind: 'stomp', hard: false },
        ...up.map((slot): Cue => ({ at: STOMP.first, kind: 'shake', slot, seconds: STOMP.second - STOMP.first + STOMP_SHAKES_ON })),
        { at: STOMP.second, kind: 'stomp', hard: true },
        ...down.map((slot): Cue => ({ at: STOMP.second, kind: 'fall', slot, together: down.length })),
      ] },
      { clip: 'idle', seconds: AFTER_STOMP }, rest,
    ];
  }

  // The cat stands one slot away from its target. Two-sided tricks need a trophy on both sides.
  const twoSided = trick === 'double' || trick === 'tail';
  const spots = SLOTS.flatMap((x, cat) =>
    (['left', 'right'] as const).map((side) => ({ x, side, slot: side === 'left' ? cat - 1 : cat + 1, other: side === 'left' ? cat + 1 : cat - 1 })),
  ).filter((spot) => standing[spot.slot] && (!twoSided || standing[spot.other]));
  if (!spots.length) return twoSided ? planTrick('push', shelf, random) : [rest];

  const near = spots.filter((spot) => Math.abs(spot.x - catX) <= SLOTS[2]! - SLOTS[0]!);
  const spot = pick(near.length && trick !== 'golden' ? near : spots, random);
  const { side, slot } = spot;
  const otherSide: Side = side === 'left' ? 'right' : 'left';

  const reach: Beat = { clip: `reach_${side}`, seconds: LENGTH.reach };
  const hold = (seconds: number): Beat => ({ clip: `hold_${side}`, seconds });
  const push = (toward: Side, at: number, seconds: number): Beat => ({ clip: `push_${toward}`, seconds, cues: [{ at: LEAVES.push, kind: 'fall', slot: at }] });
  const pushed = push(side, slot, now(AFTER_PUSH));
  const fake: Beat = { clip: `fake_${side}`, seconds: LENGTH.fake, cues: [{ at: 0.6, kind: 'bluff' }] };
  const go = run(spot.x, catX, passing(catX, spot.x, Math.abs(spot.x - catX) / speed, slot));

  switch (trick) {
    case 'leap': {
      // It reaches for one trophy, then jumps across the desk and goes for another one at once.
      const far = spots.filter((there) => Math.abs(there.x - spot.x) >= LEAP_PLACES * PUSH_REACH - 1);
      if (!far.length) break;
      const there = pick(far, random);
      const jump: Beat = { clip: there.x > spot.x ? 'leap_right' : 'leap_left', seconds: LENGTH.leap, to: there.x, hop: LEAP_HEIGHT, cues: passing(spot.x, there.x, LENGTH.leap, there.slot) };
      const end: Beat = random() < LEAP_BLUFFS ? { clip: `fake_${there.side}`, seconds: LENGTH.fake, cues: fake.cues } : push(there.side, there.slot, now(AFTER_PUSH));
      return [...go, reach, hold(now(HOLD)), jump, end, rest];
    }
    case 'golden': {
      const glow: Beat = { clip: 'idle', seconds: 0.7, cues: [{ at: 0.1, kind: 'golden', slot }] };
      const tease = random() < GOLDEN_BLUFFS ? [reach, hold(now(HOLD)), fake] : [];
      return [glow, ...go, ...tease, reach, hold(now(HOLD)), pushed, rest];
    }
    case 'shake': {
      // Two trophies move, and only the cat knows which of them falls: the one it touches, both, or none.
      const others = SLOTS.map((_, at) => at).filter((at) => standing[at] && Math.abs(at - slot) >= SHAKE_PLACES);
      if (!others.length) break;
      const other = pick(others, random);
      const wait = now(HOLD) + 0.15;
      const held: Beat = { ...hold(wait), cues: [{ at: 0.05, kind: 'shake', slot: other, seconds: wait + 0.45 }] };
      if (random() < SHAKE_BLUFFS) return [...go, reach, held, fake, rest];
      if (random() >= JOINS[mood]!) return [...go, reach, held, pushed, rest];
      const both: Beat = { ...pushed, cues: [slot, other].map((at): Cue => ({ at: LEAVES.push, kind: 'fall', slot: at, together: 2 })) };
      return [...go, reach, held, both, rest];
    }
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
  }
  return [...go, reach, hold(first ? FIRST_HOLD : now(HOLD)), pushed, rest];
}
