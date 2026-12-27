import type { DecoyKind } from './decoys';
import { FLOOR_Y } from './screen';

/** How fast loose things fall, in pixels a second, every second. */
export const GRAVITY = 520;

/** Seconds until something thrown up at `up` pixels a second from `y` meets the floor. */
export const flight = (y: number, up = 0) => (up + Math.sqrt(up * up + 2 * GRAVITY * Math.max(0, FLOOR_Y - y))) / GRAVITY;

/** How hard the yarn ball and the toy fish jump: at first, and then after each time they land. */
export const JUMPS: Partial<Record<DecoyKind, { first: number; again: readonly number[] }>> = {
  yarn: { first: 95, again: [165, 115, 70] },
  fishbowl: { first: 170, again: [110, 85, 60] },
};

/** When each landing comes, in seconds from the click or from the moment it reached the floor. */
export function landings(kind: DecoyKind, y: number): number[] {
  const jumps = JUMPS[kind];
  if (!jumps) return [];
  const times = [flight(y, jumps.first)];
  for (const up of jumps.again) times.push(times.at(-1)! + (2 * up) / GRAVITY);
  return times;
}
