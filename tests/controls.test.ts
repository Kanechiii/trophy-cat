import { expect, it } from 'vitest';
import { ControlChoice } from '../src/game/controls';

it('starts with the mouse only', () => {
  const choice = new ControlChoice();
  choice.begin();
  expect([choice.wanted, choice.now]).toEqual(['mouse', 'mouse']);
});

it('keeps a round as it began, and changes with the next one', () => {
  const choice = new ControlChoice();
  choice.begin();
  choice.wanted = 'keys';
  expect(choice.now).toBe('mouse');
  choice.begin();
  expect(choice.now).toBe('keys');
});

it('goes back to the mouse for the next player, but not in the middle of a round', () => {
  const choice = new ControlChoice();
  choice.wanted = 'keys';
  choice.begin();
  choice.forget();
  expect([choice.wanted, choice.now]).toEqual(['mouse', 'keys']);
});
