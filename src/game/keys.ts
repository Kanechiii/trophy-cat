import type { Direction } from './focus';

export type KeyPress = { key: string; repeat: boolean; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean };
/** What the keys belong to right now. `menu` is any page with buttons: the pause menu, the settings, Credits and help. */
export type Where = 'landing' | 'waiting' | 'round' | 'result' | 'name' | 'menu';
export type KeyState = {
  on: Where;
  /** A staff question or a problem, which handles its own keys. */
  asking: boolean;
  full: boolean;
  /** The game has just asked for a second Esc before it leaves full screen. */
  leaving: boolean;
};
export type KeyAction = Direction | 'press' | 'mute' | 'fullscreen' | 'clear' | 'pause' | 'back' | 'askToLeave' | 'leave' | 'erase' | { type: string };

const ARROWS: Record<string, Direction> = { arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down' };
export const isArrow = (key: string) => key.toLowerCase() in ARROWS;

/** The only keys the game listens to. Everything else, and every browser shortcut, is left alone. */
export function keyAction(press: KeyPress, { on, asking, full, leaving }: KeyState): KeyAction | null {
  const key = press.key.toLowerCase();
  if (asking || press.ctrlKey || press.altKey || press.metaKey) return null;
  const naming = on === 'name';
  if (naming && key === 'backspace') return 'erase';
  // A held key must not save, start round after round or fill in a name, and holding Esc is the browser's own way out of full screen.
  const arrow = ARROWS[key];
  if (press.repeat && !arrow) return null;
  if (naming && /^[a-z0-9]$/.test(key)) return { type: key };
  if (press.shiftKey) return key === 'c' && on === 'waiting' ? 'clear' : null;
  // In a round, left and right choose a trophy and down saves it, like Space.
  if (arrow) return on === 'waiting' || (on === 'round' && (arrow === 'up' || (arrow === 'down' && press.repeat))) ? null : on === 'round' && arrow === 'down' ? 'press' : arrow;
  if (key === ' ' || key === 'enter') return 'press';
  if (key === 'm') return 'mute';
  const page = on === 'menu' || naming;
  // In full screen, asking to leave pauses a round too.
  if (key === 'escape') return leaving ? 'leave' : page ? 'back' : full ? 'askToLeave' : on === 'round' ? 'pause' : null;
  if (key === 'f') return leaving ? 'leave' : page ? null : 'fullscreen';
  return null;
}
