import { showProblem } from './problem';

/** What the watch needs from the game: a number that grows with every picture drawn. */
type Loop = { frame: number };
const WAIT = 1000;
/** Browsers bring lost graphics back within a second or two, if at all. */
const GRAPHICS_WAIT = 5000;

/**
 * An error outside the play scene can stop the drawing for good. After any error this looks whether the
 * picture still moves, and starts the game again if not. Harmless errors, such as a browser extension's, change nothing.
 */
export function watchForFreeze(loop: () => Loop, page: Window = window, onFreeze = () => showProblem('The cat knocked something over. Starting again.', 5)) {
  let waiting = false;
  const look = () => {
    const before = loop().frame;
    page.setTimeout(() => {
      // A hidden page draws nothing, which is no fault. Look again once it is back.
      if (page.document.hidden) return look();
      waiting = false;
      if (loop().frame === before) onFreeze();
    }, WAIT);
  };
  page.addEventListener('error', () => {
    if (waiting) return;
    waiting = true;
    look();
  });
}

/**
 * A graphics driver that restarts, or a computer that wakes up, can take the picture away while the game goes on unseen.
 * The round waits. If the browser does not bring the graphics back, the game starts again.
 */
export function watchGraphics(onLost: () => void, page: Window = window, onGone = () => showProblem('The picture went away. Starting again.', 5)) {
  let timer: number | undefined;
  // These events stay on the canvas, so only a listener that hears them on the way down gets them.
  page.addEventListener('webglcontextlost', () => {
    page.clearTimeout(timer);
    timer = page.setTimeout(onGone, GRAPHICS_WAIT);
    onLost();
  }, true);
  page.addEventListener('webglcontextrestored', () => page.clearTimeout(timer), true);
}
