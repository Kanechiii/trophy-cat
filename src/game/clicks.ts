/** Click areas in game pixels and seconds. They match `click_area` in the trophy art. */
export const CLICK = {
  saveRadius: 36,
  trailSeconds: 0.1,
  settleSeconds: 0.1,
  forgiveRadius: 60,
  boxHalfWidth: 16,
  boxHalfHeight: 22,
} as const;

/** Newest trail point first. Age is in seconds. */
export type Falling = { id: number; trail: { x: number; y: number; age: number }[] };
export type Standing = { id: number; x: number; y: number };
export type Judgement = { kind: 'save' | 'maybeFalse'; id: number } | { kind: 'nothing' };

/** Ages and times are sums of frame times, so allow for tiny rounding errors. */
const ROUNDING = 1e-9;

export function judgeClick(x: number, y: number, falling: Falling[], standing: Standing[]): Judgement {
  let saved: number | null = null;
  let nearest = Infinity;
  for (const { id, trail } of falling) {
    for (const point of trail) {
      const distance = Math.hypot(x - point.x, y - point.y);
      if (point.age <= CLICK.trailSeconds + ROUNDING && distance <= CLICK.saveRadius && distance < nearest) {
        saved = id;
        nearest = distance;
      }
    }
  }
  if (saved !== null) return { kind: 'save', id: saved };

  const nearMiss = falling.some(({ trail: [now] }) => now && Math.hypot(x - now.x, y - now.y) <= CLICK.forgiveRadius);
  if (nearMiss) return { kind: 'nothing' };

  const touched = standing.find((t) => Math.abs(x - t.x) <= CLICK.boxHalfWidth && Math.abs(y - t.y) <= CLICK.boxHalfHeight);
  return touched ? { kind: 'maybeFalse', id: touched.id } : { kind: 'nothing' };
}

/** Decides a held click on a standing trophy. A trophy that starts to fall was clicked early, not wrongly. */
export function settleFalse(secondsSinceClick: number, startedFalling: boolean): 'wait' | 'ignore' | 'false' {
  if (startedFalling) return 'ignore';
  return secondsSinceClick < CLICK.settleSeconds - ROUNDING ? 'wait' : 'false';
}
