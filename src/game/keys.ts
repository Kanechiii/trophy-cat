export type KeyPress = { key: string; repeat: boolean; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean };
export type KeyAction = 'go' | 'mute' | 'fullscreen' | 'clear' | 'close';

/**
 * The only keys the game listens to. Everything else, and every browser shortcut, is left alone.
 * `asking` means a question or problem is on screen, which handles its own keys.
 */
export function keyAction(press: KeyPress, asking: boolean, soundOpen: boolean): KeyAction | null {
  const key = press.key.toLowerCase();
  // A held key must not start round after round.
  if (asking || press.repeat || press.ctrlKey || press.altKey || press.metaKey) return null;
  if (press.shiftKey) return key === 'c' && !soundOpen ? 'clear' : null;
  if (key === 'm') return 'mute';
  if (soundOpen) return key === 'escape' ? 'close' : null;
  if (key === ' ' || key === 'enter') return 'go';
  return key === 'f' ? 'fullscreen' : null;
}
