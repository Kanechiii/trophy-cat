import type { Entry, Shelf } from './shelf';

/** 1st, 2nd, 3rd, 4th, but 11th, 12th and 13th. */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${(!teen && ['', 'ST', 'ND', 'RD'][n % 10]) || 'TH'}`;
}

/** What the result says about the next place. */
export function goalText(shelf: Pick<Shelf, 'next' | 'count'>, player: Entry): string {
  const next = shelf.next(player);
  if (next) return `${next.points.toLocaleString('en-US')} MORE FOR ${ordinal(next.rank)} PLACE`;
  return shelf.count > 1 ? 'YOU ARE IN 1ST PLACE!' : 'FIRST SCORE OF THE DAY!';
}
