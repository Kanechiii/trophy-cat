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

/** The edges of a phone's screen that a camera or the system's own bar takes, in the page's pixels. */
export type Safe = { left: number; bottom: number };
/** On a phone, a whole zoom may leave this share of the height unused. More would make the game too small for fingers. */
const ENOUGH = 0.9;

/** The pixels of a phone's screen are so small that uneven ones hardly show, so there the game may fill the height instead. */
export function phoneZoom(width: number, height: number, pixelRatio = 1): number {
  const whole = wholeZoom(width, height, pixelRatio);
  const fit = Math.min(width / WIDTH, height / HEIGHT);
  return whole >= ENOUGH * fit ? whole : fit;
}

/** What the window shows, in game pixels. The 480 by 270 game sits inside it, and the room fills the rest. */
export type View = { zoom: number; width: number; height: number; left: number; top: number; right: number; bottom: number; /** Where the buttons and numbers at the left edge may begin, clear of a phone's camera. */ edge: number };

/** Extra height goes to the floor first. More than this is shared with the wall above. */
const EXTRA_FLOOR = 70;
/** A window as thin as a ribbon must not ask for a giant canvas. */
const MOST = 2400;

/**
 * Fills the window at the largest whole zoom, so there are no empty bars and every pixel stays square.
 * `safe` is for a phone only. The game lies on its side there, also while the phone does not.
 */
export function fitView(windowWidth: number, windowHeight: number, pixelRatio = 1, safe?: Safe): View {
  if (safe && windowHeight > windowWidth) return fitView(windowHeight, windowWidth, pixelRatio, { left: 0, bottom: 0 });
  // A minimised window can have no size at all.
  const [w, h] = [Math.max(160, windowWidth), Math.max(90, windowHeight)];
  const zoom = safe ? phoneZoom(w, h - safe.bottom, pixelRatio) : wholeZoom(w, h, pixelRatio);
  const width = Math.min(MOST, Math.max(WIDTH, Math.ceil(w / zoom - 1e-6)));
  const height = Math.min(MOST, Math.max(HEIGHT, Math.ceil(h / zoom - 1e-6)));
  const left = 0 - Math.floor((width - WIDTH) / 2);
  const top = 0 - Math.floor(Math.max(0, height - HEIGHT - EXTRA_FLOOR) / 2);
  return { zoom, width, height, left, top, right: left + width, bottom: top + height, edge: left + Math.ceil((safe?.left ?? 0) / zoom) };
}
