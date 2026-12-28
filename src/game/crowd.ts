import type { Entry, Shelf } from './shelf';

/** The second screen is the same page with this in its address, so it also works from the offline file. */
const [KEY, VALUE] = ['screen', 'leaderboard'];

export const isCrowdScreen = (search: string): boolean => new URLSearchParams(search).get(KEY) === VALUE;

export function crowdAddress(address: string): string {
  const url = new URL(address);
  url.search = `?${KEY}=${VALUE}`;
  url.hash = '';
  return url.href;
}

/** The queue never sees a score below zero, only what that player saved. */
export const crowdScore = ({ score, saved }: Entry): string => (score < 0 ? `${saved ?? 0} SAVED` : score.toLocaleString('en-US'));

/** Everything the second screen shows about the players. It only draws again when this changes. */
export function crowdLook(shelf: Shelf, rows: number): string {
  return JSON.stringify([shelf.newest?.id ?? null, shelf.board(rows).map(({ id, name, score }) => [id, name, score])]);
}
