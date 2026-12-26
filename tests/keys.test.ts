import { describe, expect, it } from 'vitest';
import { keyAction, type KeyPress, type KeyState, type Where } from '../src/game/keys';

const press = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({ key, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...more });
const act = (key: string, on: Where = 'waiting', state: Partial<KeyState> = {}, more?: Partial<KeyPress>) =>
  keyAction(press(key, more), { on, asking: false, full: false, leaving: false, ...state });
const EVERYWHERE: Where[] = ['landing', 'waiting', 'round', 'result', 'name', 'menu'];
const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

describe('keyAction', () => {
  it('presses the button in focus with Space or Enter, everywhere', () => {
    for (const on of EVERYWHERE) expect([act(' ', on), act('Enter', on)]).toEqual(['press', 'press']);
  });

  it('moves between the buttons with the arrow keys', () => {
    for (const on of ['landing', 'result', 'name', 'menu'] as const) expect(ARROWS.map((key) => act(key, on))).toEqual(['left', 'right', 'up', 'down']);
    expect(ARROWS.map((key) => act(key, 'waiting'))).toEqual([null, null, null, null]);
  });

  it('plays a round with left, right and one more key', () => {
    expect(ARROWS.map((key) => act(key, 'round'))).toEqual(['left', 'right', null, 'press']);
  });

  it('may hold an arrow to move, but never to save, start or type', () => {
    const held = { repeat: true };
    expect(act('ArrowLeft', 'round', {}, held)).toBe('left');
    for (const on of EVERYWHERE) for (const key of [' ', 'Enter', 'm', 'f', 'a', '7', 'Escape']) expect(act(key, on, { full: true, leaving: true }, held)).toBeNull();
    expect(act('ArrowDown', 'round', {}, held)).toBeNull();
    expect(act('Backspace', 'name', {}, held)).toBe('erase');
  });

  it('types letters and digits into a name, so M and F are only letters there', () => {
    expect([act('m', 'name'), act('F', 'name', {}, { shiftKey: true }), act('7', 'name')]).toEqual([{ type: 'm' }, { type: 'f' }, { type: '7' }]);
    for (const key of ['-', 'é', '@', '.', 'Tab', 'Delete', 'F5']) expect(act(key, 'name')).toBeNull();
    expect(act('a')).toBeNull();
    expect(act('Backspace')).toBeNull();
  });

  it('knows a few shortcuts', () => {
    expect([act('m'), act('M'), act('f'), act('C', 'waiting', {}, { shiftKey: true })]).toEqual(['mute', 'mute', 'fullscreen', 'clear']);
    expect([act('m', 'menu'), act('f', 'menu')]).toEqual(['mute', null]);
  });

  it('asks staff about clearing the shelf only between rounds', () => {
    for (const on of ['landing', 'round', 'result', 'menu'] as const) expect(act('C', on, {}, { shiftKey: true })).toBeNull();
  });

  it('ignores every other key', () => {
    for (const key of ['c', 'C', 'a', 'p', 'r', 'Escape', 'Tab', 'F5', 'F11', '1', 'Shift']) expect(act(key)).toBeNull();
  });

  it('leaves browser shortcuts alone', () => {
    for (const more of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      for (const on of EVERYWHERE) for (const key of [' ', 'Enter', 'm', 'f', 'a', 'Escape', 'Backspace', ...ARROWS]) expect(act(key, on, { full: true, leaving: true }, more)).toBeNull();
      expect(act('C', 'waiting', {}, { shiftKey: true, ...more })).toBeNull();
    }
  });

  it('goes one step back from a menu and from the name page with Esc', () => {
    for (const on of ['menu', 'name'] as const) expect([act('Escape', on), act('Escape', on, { full: true })]).toEqual(['back', 'back']);
  });

  it('pauses a round with Esc, and only a round', () => {
    expect(act('Escape', 'round')).toBe('pause');
    expect(act('Escape', 'round', { full: true })).toBe('askToLeave');
    for (const on of ['landing', 'waiting', 'result'] as const) expect(act('Escape', on)).toBeNull();
  });

  it('needs a second press to leave full screen, with or without a menu', () => {
    expect(act('Escape', 'waiting', { full: true })).toBe('askToLeave');
    for (const on of ['waiting', 'menu'] as const) for (const key of ['Escape', 'f']) expect(act(key, on, { full: true, leaving: true })).toBe('leave');
  });

  it('does nothing while a question is on screen', () => {
    for (const on of EVERYWHERE) for (const key of [' ', 'Enter', 'm', 'f', 'Escape', ...ARROWS]) expect(act(key, on, { asking: true, full: true })).toBeNull();
  });
});
