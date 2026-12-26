import { WIDTH } from './screen';

/** `press` is the letter it types, or what it does. */
export type NameKey = { label: string; x: number; y: number; width: number; height: number; press: { type: string } | 'erase' | 'skip' | 'done' };

const ROWS = ['ABCDEFGHI', 'JKLMNOPQR', 'STUVWXYZ0', '123456789'];
const STEP = { x: 25, y: 23 };
const TOP = 109;
const BOTTOM = 206;

/** Every button for a nickname, in game pixels: the letters and digits, then three wider ones. */
export const NAME_PAGE: readonly NameKey[] = [
  ...ROWS.flatMap((row, j) => [...row].map((label, i): NameKey => ({ label, x: WIDTH / 2 + (i - 4) * STEP.x, y: TOP + j * STEP.y, width: 23, height: 21, press: { type: label } }))),
  { label: 'ERASE', x: WIDTH / 2 - 78, y: BOTTOM, width: 70, height: 24, press: 'erase' },
  { label: 'SKIP', x: WIDTH / 2, y: BOTTOM, width: 70, height: 24, press: 'skip' },
  { label: 'DONE', x: WIDTH / 2 + 78, y: BOTTOM, width: 70, height: 24, press: 'done' },
];
export const DONE = NAME_PAGE.length - 1;

/** The button under the mouse, or -1. The thin gaps between the keys belong to none. */
export const nameKeyAt = (x: number, y: number) => NAME_PAGE.findIndex((key) => Math.abs(x - key.x) <= key.width / 2 && Math.abs(y - key.y) <= key.height / 2);

/** With nobody at the screen for this long, the made-up name stays and the next player can come. */
export const NAME_IDLE_SECONDS = 20;
/** Also for somebody who keeps going, so nobody holds up the queue. */
export const NAME_MOST_SECONDS = 60;
/** From 1 down to 0, for the bar at the bottom: how much of the time is left. */
export const nameTimeLeft = (idle: number, open: number) => Math.max(0, Math.min(1 - idle / NAME_IDLE_SECONDS, (NAME_MOST_SECONDS - open) / NAME_IDLE_SECONDS));
