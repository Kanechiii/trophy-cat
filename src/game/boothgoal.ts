/** Everybody at the booth fills one bar together. When it is full, the next one starts. */
export const BOOTH_GOAL = 1000;

export type Goal = { total: number; goal: number; /** How full the bar is, from 0 to 1. */ share: number };

/** A bar that is exactly full stays full until the next trophy. */
export function goalAt(total: number): Goal {
  const before = Math.max(0, Math.ceil(total / BOOTH_GOAL) - 1) * BOOTH_GOAL;
  return { total, goal: before + BOOTH_GOAL, share: (total - before) / BOOTH_GOAL };
}

/** The goal that these trophies filled, or null. */
export function goalFilled(before: number, after: number): number | null {
  const goal = Math.floor(after / BOOTH_GOAL) * BOOTH_GOAL;
  return goal > before ? goal : null;
}
