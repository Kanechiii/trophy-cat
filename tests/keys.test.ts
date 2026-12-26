import { describe, expect, it } from 'vitest';
import { keyAction, type KeyPress } from '../src/game/keys';

const press = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({ key, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...more });
const act = (key: string, more?: Partial<KeyPress>) => keyAction(press(key, more), false, false);

describe('keyAction', () => {
  it('knows five shortcuts', () => {
    expect([act(' '), act('Enter'), act('m'), act('M'), act('f'), act('C', { shiftKey: true })]).toEqual(['go', 'go', 'mute', 'mute', 'fullscreen', 'clear']);
  });

  it('ignores every other key', () => {
    for (const key of ['c', 'C', 'a', 'p', 'r', 'Escape', 'Tab', 'Backspace', 'ArrowDown', 'F5', 'F11', '1', 'Shift']) expect(act(key)).toBeNull();
  });

  it('leaves browser shortcuts and held keys alone', () => {
    for (const more of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { repeat: true }]) {
      for (const key of [' ', 'Enter', 'm', 'f']) expect(act(key, more)).toBeNull();
      expect(act('C', { shiftKey: true, ...more })).toBeNull();
    }
  });

  it('only closes or mutes while the sound panel is open', () => {
    const open = (key: string, more?: Partial<KeyPress>) => keyAction(press(key, more), false, true);
    expect(open('Escape')).toBe('close');
    expect(open('m')).toBe('mute');
    for (const key of [' ', 'Enter', 'f']) expect(open(key)).toBeNull();
    expect(open('C', { shiftKey: true })).toBeNull();
  });

  it('does nothing while a question is on screen', () => {
    for (const key of [' ', 'Enter', 'm', 'f', 'Escape']) expect(keyAction(press(key), true, false)).toBeNull();
  });
});
