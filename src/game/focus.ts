export type Direction = 'left' | 'right' | 'up' | 'down';
export type Spot = { x: number; y: number };

const STEP: Record<Direction, Spot> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };
/** Leaving the row or column counts this much more than going far along it. */
const ASIDE = 3;

/**
 * Which button an arrow key goes to: the closest one in that direction. At the edge it comes round to the
 * other side of the same row or column, and if nothing is there it stays.
 */
export function moveFocus(spots: readonly Spot[], from: number, direction: Direction): number {
  const start = spots[from];
  if (!start) return spots.length ? 0 : -1;
  const step = STEP[direction];
  const along = (s: Spot) => (s.x - start.x) * step.x + (s.y - start.y) * step.y;
  const aside = (s: Spot) => Math.abs((s.x - start.x) * step.y) + Math.abs((s.y - start.y) * step.x);
  let best = from;
  let least = Infinity;
  spots.forEach((spot, i) => {
    if (i === from || along(spot) <= 1) return;
    // Two buttons in one row are never above or below each other.
    const cost = along(spot) + ASIDE * aside(spot);
    if (cost < least) [best, least] = [i, cost];
  });
  if (best !== from) return best;
  // Nothing further on, so take the farthest one behind that is in line.
  let far = -1;
  spots.forEach((spot, i) => {
    if (i !== from && aside(spot) <= 12 && -along(spot) > far && along(spot) < -1) [best, far] = [i, -along(spot)];
  });
  return best;
}
