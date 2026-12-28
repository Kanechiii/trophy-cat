import { SHELF_Y, WIDTH } from './screen';

/** While nobody plays, the cat jumps off the desk to the glass of the screen, plays there, and goes back to sleep. */
export type Side = 'left' | 'right';
/** `near` and `far` are the sides of the mouse pointer, seen from the middle. */
type Aim = 'near' | 'far';
export type Move = { clip: 'watch' | 'sniff' | 'slide'; seconds: number } | { clip: 'tap' | 'swat'; seconds: number; aim: Aim };

const watch = (seconds: number): Move => ({ clip: 'watch', seconds });
/** Clip lengths in seconds. These match the art. */
export const FRONT_LENGTH = { tap: 1.1, swat: 0.7, sniff: 2.2, slide: 1.9, land: 0.4, wake: 0.7, arrive: 0.4 } as const;
const tap = (aim: Aim): Move => ({ clip: 'tap', seconds: FRONT_LENGTH.tap, aim });
const swat = (aim: Aim): Move => ({ clip: 'swat', seconds: FRONT_LENGTH.swat, aim });
const sniff: Move = { clip: 'sniff', seconds: FRONT_LENGTH.sniff };
const slide: Move = { clip: 'slide', seconds: FRONT_LENGTH.slide };

/** What it does at the glass on each of its two visits. */
export const VISITS: readonly (readonly Move[])[] = [
  [watch(1), tap('near'), watch(0.8), sniff, watch(1), swat('near'), swat('far'), watch(0.8)],
  [watch(0.8), swat('near'), swat('far'), swat('near'), watch(1), slide, watch(0.8), tap('far'), watch(0.6)],
];

/** Sizes drawn between the desk and the glass, and how long the jump takes. */
export const JUMP_STEPS = 8;
export const JUMP_SECONDS = 0.4;
/** Where it sits at the glass. */
export const FRONT = { x: WIDTH / 2, y: 252 };
const HOP = 26;

export type Stage =
  | { at: 'desk'; clip: 'wake' | 'arrive' | 'lie'; age: number }
  | { at: 'air'; way: 'come' | 'back'; near: number }
  | { at: 'glass'; clip: 'land'; age: number }
  | { at: 'glass'; clip: Move['clip']; age: number; move: number; left: number };

const total = (moves: readonly Move[]) => moves.reduce((sum, { seconds }) => sum + seconds, 0);
const BEFORE = FRONT_LENGTH.wake + JUMP_SECONDS + FRONT_LENGTH.land;
const AFTER = JUMP_SECONDS + FRONT_LENGTH.arrive + FRONT_LENGTH.wake;
export const visitSeconds = (visit: number): number => BEFORE + total(VISITS[visit]!) + AFTER;

/** What the cat does this many seconds into a visit. */
export function stageAt(visit: number, time: number): Stage {
  let age = Math.max(0, time);
  if (age < FRONT_LENGTH.wake) return { at: 'desk', clip: 'wake', age };
  age -= FRONT_LENGTH.wake;
  if (age < JUMP_SECONDS) return { at: 'air', way: 'come', near: age / JUMP_SECONDS };
  age -= JUMP_SECONDS;
  if (age < FRONT_LENGTH.land) return { at: 'glass', clip: 'land', age };
  age -= FRONT_LENGTH.land;
  for (const [move, { clip, seconds }] of VISITS[visit]!.entries()) {
    if (age < seconds) return { at: 'glass', clip, age, move, left: seconds - age };
    age -= seconds;
  }
  if (age < JUMP_SECONDS) return { at: 'air', way: 'back', near: 1 - age / JUMP_SECONDS };
  age -= JUMP_SECONDS;
  if (age < FRONT_LENGTH.arrive) return { at: 'desk', clip: 'arrive', age };
  return { at: 'desk', clip: 'lie', age: age - FRONT_LENGTH.arrive };
}

/** How near the glass the cat is: 0 on the desk, 1 at the glass. A jump back can start from anywhere in between. */
export const nearness = (stage: Stage): number => (stage.at === 'air' ? stage.near : stage.at === 'glass' ? 1 : 0);

/** The drawn size and the height on the screen for a cat in the air. */
export function jumpAt(near: number): { step: number; y: number } {
  const step = Math.round(near * (JUMP_STEPS - 1));
  return { step, y: Math.round(SHELF_Y + (FRONT.y - SHELF_Y) * near - HOP * Math.sin(Math.PI * near)) };
}

/** The five ways the cat can look: 0 far left, 2 ahead, 4 far right. */
export const AHEAD = 2;
const LOOK_STEP = 70;
export const lookAt = (x: number): number => Math.max(0, Math.min(4, AHEAD + Math.round((x - FRONT.x) / LOOK_STEP)));
/** With a mouse that lies still, the eyes wander by themselves. */
const WANDER = [2, 3, 4, 3, 2, 1, 0, 1];
export const wander = (time: number): number => WANDER[Math.floor(time / 0.45) % WANDER.length]!;

export const sideOf = (aim: Aim, x: number): Side => ((x < FRONT.x) === (aim === 'near') ? 'left' : 'right');
