import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FALL_SIGNS, FINALE_SIGN, START_SIGNS, signFor } from '../src/art/signs';
import { DECOYS } from '../src/game/decoys';
import { GOLDEN_BETWEEN, moodBy } from '../src/game/pace';
import { MOODS } from '../src/game/score';

const drawn = readFileSync('art/source/signs.py', 'utf8');
const { sheets } = JSON.parse(readFileSync('public/assets/sprites/sheets.json', 'utf8')) as { sheets: string[] };
/** The words are part of the picture, so they must be checked against the rules they announce. */
const words = (sheet: string) => new RegExp(`"${sheet}": \\("([^"]+)", "([^"]+)", "([^"]+)"`).exec(drawn)?.slice(1);

describe.each(MOODS.map((mood, i) => ({ ...mood, i })).slice(1))('the sign for $name', ({ name, points, i }) => {
  const sheet = signFor(i);

  it('is one of the sheets', () => expect(sheets).toContain(sheet));

  it('says the name of the mood and what a save is worth', () => {
    expect(words(sheet)?.slice(0, 2)).toEqual([`${name.toUpperCase()}!`, `X${points}`]);
  });

  it('pops up, holds and goes', () => {
    const { clips } = JSON.parse(readFileSync(`public/assets/sprites/${sheet}.json`, 'utf8')) as { clips: Record<string, { loop: boolean }> };
    expect(Object.entries(clips).map(([clip, { loop }]) => [clip, loop])).toEqual([['pop', false], ['hold', true], ['gone', false]]);
  });
});

it('warns of what is new as Boss Cat, and not of the gold that has already fallen', () => {
  const boss = MOODS.length - 1;
  expect(GOLDEN_BETWEEN[1]).toBeLessThanOrEqual(moodBy(boss));
  expect(Object.entries(DECOYS).filter(([, { from }]) => from === boss).map(([kind]) => kind).sort()).toEqual(['alarm', 'cardboard']);
  expect(words(signFor(boss))?.[2]).toBe('SPOT THE FAKES!');
});

it('has a sign for the finale, with the points of Boss Cat', () => {
  expect(sheets).toContain(FINALE_SIGN);
  expect(words(FINALE_SIGN)?.slice(0, 2)).toEqual(['FINALE!', `X${MOODS.at(-1)!.points}`]);
});

it('has a start sign and a first hint for the mouse and for the arrow keys', () => {
  for (const signs of [START_SIGNS, FALL_SIGNS]) for (const sheet of Object.values(signs)) expect(sheets).toContain(sheet);
});
