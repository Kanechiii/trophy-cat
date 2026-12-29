import { expect, it } from 'vitest';
import { fallCue } from '../src/game/cue';
import { MOODS } from '../src/game/score';

it('spells out the first two falls, then shows a "!"', () => {
  expect([0, 1, 2, 9].map((falls) => fallCue(0, falls, false))).toEqual(['CLICK!', 'CLICK!', '!', '!']);
});

it('gives no help after the first mood', () => {
  for (let mood = 1; mood < MOODS.length; mood++) for (const falls of [0, 1, 5]) expect(fallCue(mood, falls, false)).toBeNull();
});

it('always helps in the demo', () => {
  expect(fallCue(2, 0, true)).toBe('CLICK!');
  expect(fallCue(2, 5, true)).toBe('!');
});

it('names the button that saves with the arrow keys', () => {
  expect([0, 1, 2].map((falls) => fallCue(0, falls, false, 'keys'))).toEqual(['SPACE!', 'SPACE!', '!']);
  expect(fallCue(1, 0, false, 'keys')).toBeNull();
});

it('asks for a tap on a phone', () => {
  expect([0, 1, 2].map((falls) => fallCue(0, falls, false, 'touch'))).toEqual(['TAP!', 'TAP!', '!']);
});
