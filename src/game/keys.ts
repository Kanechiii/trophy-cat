export type KeyPress = { key: string; repeat: boolean; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean };
/** What is on screen when the key is pressed. */
export type KeyState = {
  /** A staff question or a problem, which handles its own keys. */
  asking: boolean;
  /** A round is being played. */
  playing: boolean;
  /** The pause menu or the settings. */
  menu: boolean;
  full: boolean;
  /** The game has just asked for a second Esc before it leaves full screen. */
  leaving: boolean;
  /** The landing page covers the game. */
  landing: boolean;
};
export type KeyAction = 'go' | 'mute' | 'fullscreen' | 'clear' | 'pause' | 'back' | 'askToLeave' | 'leave';

/** The only keys the game listens to. Everything else, and every browser shortcut, is left alone. */
export function keyAction(press: KeyPress, { asking, playing, menu, full, leaving, landing }: KeyState): KeyAction | null {
  const key = press.key.toLowerCase();
  // A held key must not start round after round, and holding Esc is the browser's own way out of full screen.
  if (asking || press.repeat || press.ctrlKey || press.altKey || press.metaKey) return null;
  if (press.shiftKey) return key === 'c' && !menu && !landing ? 'clear' : null;
  if (key === 'm') return 'mute';
  // In full screen, asking to leave pauses a round too.
  if (key === 'escape') return leaving ? 'leave' : menu ? 'back' : full ? 'askToLeave' : playing ? 'pause' : null;
  if (key === 'f') return leaving ? 'leave' : menu ? null : 'fullscreen';
  return !menu && (key === ' ' || key === 'enter') ? 'go' : null;
}
