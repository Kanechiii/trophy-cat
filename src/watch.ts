import { showProblem } from './problem';

/** What the watch needs from the game: a number that grows with every picture drawn. */
type Loop = { frame: number };
const WAIT = 1000;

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
