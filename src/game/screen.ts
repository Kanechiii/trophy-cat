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
