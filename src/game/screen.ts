export const WIDTH = 480;
export const HEIGHT = 270;
/** Where the cat and trophies stand. A trophy's pivot is its middle, 22 pixels higher. */
export const SHELF_Y = 166;
export const TROPHY_Y = SHELF_Y - 22;
/** A pushed trophy stands this far from the cat's pivot. */
export const PUSH_REACH = 58;
/** Seven trophies, one push reach apart, centred on the screen. */
export const SLOTS = [-3, -2, -1, 0, 1, 2, 3].map((i) => WIDTH / 2 + i * PUSH_REACH);

/** Largest zoom that keeps every game pixel the same whole number of screen pixels. */
export function wholeZoom(width: number, height: number, pixelRatio = 1): number {
  const fit = Math.min((width * pixelRatio) / WIDTH, (height * pixelRatio) / HEIGHT);
  return (fit >= 1 ? Math.floor(fit) : fit) / pixelRatio;
}
/** A trophy's middle when its base reaches the floor. */
export const FLOOR_Y = 230;
/** The round clock hangs here until the cat knocks it down. */
export const CLOCK_AT = { x: WIDTH / 2, y: 34 };

/** What the window shows, in game pixels. The 480 by 270 game sits inside it, and the room fills the rest. */
export type View = { zoom: number; width: number; height: number; left: number; top: number; right: number; bottom: number };

/** Extra height goes to the floor first. More than this is shared with the wall above. */
const EXTRA_FLOOR = 70;
/** A window as thin as a ribbon must not ask for a giant canvas. */
const MOST = 2400;

/** Fills the window at the largest whole zoom, so there are no empty bars and every pixel stays square. */
export function fitView(windowWidth: number, windowHeight: number, pixelRatio = 1): View {
  // A minimised window can have no size at all.
  const [w, h] = [Math.max(160, windowWidth), Math.max(90, windowHeight)];
  const zoom = wholeZoom(w, h, pixelRatio);
  const width = Math.min(MOST, Math.max(WIDTH, Math.ceil(w / zoom - 1e-6)));
  const height = Math.min(MOST, Math.max(HEIGHT, Math.ceil(h / zoom - 1e-6)));
  const left = 0 - Math.floor((width - WIDTH) / 2);
  const top = 0 - Math.floor(Math.max(0, height - HEIGHT - EXTRA_FLOOR) / 2);
  return { zoom, width, height, left, top, right: left + width, bottom: top + height };
}
