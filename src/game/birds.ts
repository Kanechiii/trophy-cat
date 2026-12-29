/** The birds that cross the landing page's sky. A click startles one: it darts up and away, and comes back later from outside. */
export type Bird = {
  look: 'blue' | 'pink';
  side: 'left' | 'right';
  /** The middle of the bird, in game pixels. */
  x: number;
  y: number;
  /** Where it rises and sinks around. */
  height: number;
  speed: number;
  clock: number;
  /** Seconds since it was startled, or null while it is calm. */
  fleeing: number | null;
};

export const SWAY = { height: 5, seconds: 3.2 };
export const FLEE = { across: 150, up: 130, seconds: 1.6, backAfter: 5 };
/** Farther out than this a bird can't be seen. */
export const OUTSIDE = 30;

const bird = (look: Bird['look'], side: Bird['side'], x: number, height: number, speed: number, clock: number): Bird => ({ look, side, x, y: height, height, speed, clock, fleeing: null });

/** Two together to the right, one alone to the left, and one that follows. Clear of the title's middle when the page opens. */
export const startBirds = (): Bird[] => [
  bird('blue', 'right', 62, 98, 26, 0),
  bird('pink', 'right', 30, 116, 26, 0.9),
  bird('pink', 'left', 424, 44, 32, 1.7),
  bird('blue', 'left', 520, 142, 22, 0.4),
];

/** Moves a bird on. `left` and `right` are the edges of the window. */
export function fly(bird: Bird, seconds: number, left: number, right: number): Bird {
  const way = bird.side === 'right' ? 1 : -1;
  const clock = bird.clock + seconds;
  if (bird.fleeing !== null) {
    const fleeing = bird.fleeing + seconds;
    // Back where it came from, outside the window, as if nothing had happened.
    if (fleeing >= FLEE.backAfter) return { ...bird, x: way > 0 ? left - OUTSIDE : right + OUTSIDE, y: bird.height, clock: 0, fleeing: null };
    return { ...bird, x: bird.x + way * FLEE.across * seconds, y: bird.y - FLEE.up * seconds, clock, fleeing };
  }
  let x = bird.x + way * bird.speed * seconds;
  if (way > 0 && x > right + OUTSIDE) x = left - OUTSIDE;
  if (way < 0 && x < left - OUTSIDE) x = right + OUTSIDE;
  return { ...bird, x, y: bird.height + SWAY.height * Math.sin((clock / SWAY.seconds) * Math.PI * 2), clock };
}

/** A click on it. One that is already on its way stays so. */
export const startle = (bird: Bird): Bird => (bird.fleeing === null ? { ...bird, fleeing: 0 } : bird);
/** It has left the window and waits for its return. */
export const isAway = (bird: Bird) => bird.fleeing !== null && bird.fleeing >= FLEE.seconds;
