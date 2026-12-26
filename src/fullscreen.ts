type KeyboardLock = { lock?: (keys: string[]) => Promise<void>; unlock?: () => void };
/** Newer than TypeScript's own list. Firefox and Safari use it, Chrome and Edge ignore it. */
type Options = FullscreenOptions & { keyboardLock?: 'browser' };

const keyboard = () => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

export const isFull = () => !!document.fullscreenElement;

/**
 * Fills the screen, and asks the browser to pass a short press of Esc to the game instead of leaving at once.
 * Where a browser says no, the first Esc leaves, and the game pauses the round. Holding Esc always leaves.
 */
export async function enterFull(): Promise<void> {
  try {
    const options: Options = { navigationUI: 'hide', keyboardLock: 'browser' };
    await document.documentElement.requestFullscreen(options);
    await keyboard()?.lock?.(['Escape']);
  } catch {
    // Not allowed here. The game carries on.
  }
}

export async function leaveFull(): Promise<void> {
  try {
    keyboard()?.unlock?.();
    if (isFull()) await document.exitFullscreen();
  } catch {
    // Already left.
  }
}
