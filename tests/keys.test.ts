import { describe, expect, it } from 'vitest';
import { keyAction, type KeyPress, type KeyState } from '../src/game/keys';

const press = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({ key, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...more });
const act = (key: string, state: Partial<KeyState> = {}, more?: Partial<KeyPress>) =>
  keyAction(press(key, more), { asking: false, playing: false, menu: false, full: false, leaving: false, landing: false, ...state });

describe('keyAction', () => {
  it('knows a few shortcuts', () => {
    expect([act(' '), act('Enter'), act('m'), act('M'), act('f'), act('C', {}, { shiftKey: true })]).toEqual(['go', 'go', 'mute', 'mute', 'fullscreen', 'clear']);
  });

  it('ignores every other key', () => {
    for (const key of ['c', 'C', 'a', 'p', 'r', 'Escape', 'Tab', 'Backspace', 'ArrowDown', 'F5', 'F11', '1', 'Shift']) expect(act(key)).toBeNull();
  });

  it('leaves browser shortcuts and held keys alone', () => {
    for (const more of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { repeat: true }]) {
      for (const key of [' ', 'Enter', 'm', 'f', 'Escape']) expect(act(key, { full: true, leaving: true }, more)).toBeNull();
      expect(act('C', {}, { shiftKey: true, ...more })).toBeNull();
    }
  });

  it('only steps back or mutes while a menu is open', () => {
    expect(act('Escape', { menu: true })).toBe('back');
    expect(act('m', { menu: true })).toBe('mute');
    for (const key of [' ', 'Enter', 'f']) expect(act(key, { menu: true })).toBeNull();
    expect(act('C', { menu: true }, { shiftKey: true })).toBeNull();
  });

  it('pauses a round with Esc, and only a round', () => {
    expect(act('Escape', { playing: true })).toBe('pause');
    expect(act('Escape', { playing: true, menu: true })).toBe('back');
    expect(act('Escape', { playing: true, full: true })).toBe('askToLeave');
    expect(act('Escape')).toBeNull();
  });

  it('needs a second press to leave full screen, with or without a menu', () => {
    expect(act('Escape', { full: true })).toBe('askToLeave');
    for (const menu of [false, true]) for (const key of ['Escape', 'f']) expect(act(key, { full: true, leaving: true, menu })).toBe('leave');
  });

  it('opens the game from the landing page, but never clears the shelf there', () => {
    expect([act(' ', { landing: true }), act('Enter', { landing: true })]).toEqual(['go', 'go']);
    expect(act('C', { landing: true }, { shiftKey: true })).toBeNull();
    expect(act('Escape', { landing: true, menu: true })).toBe('back');
  });

  it('does nothing while a question is on screen', () => {
    for (const key of [' ', 'Enter', 'm', 'f', 'Escape']) expect(act(key, { asking: true, full: true })).toBeNull();
  });
});
