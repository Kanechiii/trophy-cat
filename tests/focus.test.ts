import { describe, expect, it } from 'vitest';
import { MENU } from '../src/art/landing';
import { NAME_PAGE } from '../src/game/namepage';
import { moveFocus, type Direction, type Spot } from '../src/game/focus';

const WAYS: Direction[] = ['left', 'right', 'up', 'down'];
/** Every button that can be reached from the first one. */
const reachable = (spots: Spot[]) => {
  const seen = new Set([0]);
  for (const at of seen) for (const way of WAYS) seen.add(moveFocus(spots, at, way));
  return seen.size;
};

describe('moveFocus', () => {
  const column = [0, 30, 60].map((y) => ({ x: 0, y }));

  it('goes to the next button and comes round at the end', () => {
    expect([moveFocus(column, 0, 'down'), moveFocus(column, 2, 'up'), moveFocus(column, 2, 'down'), moveFocus(column, 0, 'up')]).toEqual([1, 1, 0, 2]);
  });

  it('stays when there is nothing that way', () => {
    expect([moveFocus(column, 1, 'left'), moveFocus(column, 1, 'right')]).toEqual([1, 1]);
    expect(moveFocus([], 0, 'left')).toBe(-1);
  });

  it('reaches every button of the landing page', () => {
    expect(reachable(Object.values(MENU))).toBe(4);
    const [play, settings, credits, help] = [0, 1, 2, 3];
    const spots = Object.values(MENU);
    expect([moveFocus(spots, play, 'down'), moveFocus(spots, settings, 'down'), moveFocus(spots, credits, 'right'), moveFocus(spots, help, 'left')]).toEqual([settings, credits, help, credits]);
  });

  it('reaches every key of the name page, and goes along rows and columns', () => {
    const spots = NAME_PAGE.map(({ x, y }) => ({ x, y }));
    expect(reachable(spots)).toBe(NAME_PAGE.length);
    const at = (label: string) => NAME_PAGE.findIndex((key) => key.label === label);
    expect([moveFocus(spots, at('A'), 'right'), moveFocus(spots, at('A'), 'down'), moveFocus(spots, at('E'), 'down'), moveFocus(spots, at('I'), 'right')]).toEqual([at('B'), at('J'), at('N'), at('A')]);
    // From DONE, up comes back to the keys.
    expect(NAME_PAGE[moveFocus(spots, at('DONE'), 'up')]!.y).toBe(NAME_PAGE[at('9')]!.y);
  });
});
