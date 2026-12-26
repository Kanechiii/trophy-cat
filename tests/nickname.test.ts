import { describe, expect, it } from 'vitest';
import { NAME_IDLE_SECONDS, NAME_MOST_SECONDS, NAME_PAGE, nameKeyAt, nameTimeLeft } from '../src/game/namepage';
import { MOST_DIGITS, MOST_LETTERS, isKind, ownName, typeInto } from '../src/game/nickname';

const typed = (text: string) => [...text].reduce(typeInto, '');
/** ROT13, so the words are not spelled out in the code. */
const plain = (word: string) => word.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));

describe('typing a nickname', () => {
  it('takes letters and digits, and writes them in capitals', () => {
    expect(typed('Ace 9!é-')).toBe('ACE9');
  });

  it('is short, and has too few digits for a phone number', () => {
    expect(typed('abcdefghijklmnop')).toHaveLength(MOST_LETTERS);
    expect(typed('09171234567')).toBe('0917');
    expect(typed('a1b2c3d4e5').replace(/\D/g, '')).toHaveLength(MOST_DIGITS);
  });
});

describe('isKind', () => {
  it('lets ordinary nicknames through', () => {
    const names = ['NEIL', 'ACE', 'CLOUD9', 'PASSION', 'CLASSIC', 'GRAPE', 'ASSASSIN', 'SCOUT', 'COCKTAIL', 'TITAN', 'NIGHT', 'NIGERIA', 'SPICE', 'HANCOCK', 'BASSIST', 'SAGE', 'PHOENIX', 'ANALOG', 'SKILL', 'BOBO22', 'ALEX88', 'TITO', 'FUJI', 'SHINOBI', 'A', '7', 'CAT2008'];
    expect(names.filter((name) => !isKind(name))).toEqual([]);
  });

  it('stops rude words, also with digits for letters or letters repeated', () => {
    const words = ['shpx', 'fuvg', 'avttre', 'snttbg', 'ovgpu', 'phag', 'ergneq', 'fyhg', 'juber', 'encr', 'anmv', 'uvgyre', 'chgn', 'tntb', 'cbea', 'fhvpvqr'].map(plain);
    expect(words.filter(isKind)).toEqual([]);
    expect(['5uvg', 'o1gpu', 'n55', 'a1ttre', 'uvg1re', 'shhhpx', 'x1yylbh'].map((word) => plain(word).toUpperCase()).filter(isKind)).toEqual([]);
    expect(isKind(`X${plain('shpx').toUpperCase()}X`)).toBe(false);
  });
});

describe('ownName', () => {
  it('adds a number to a name that is taken', () => {
    expect(ownName('ACE', new Set())).toBe('ACE');
    expect(ownName('ACE', new Set(['ACE']))).toBe('ACE 2');
    expect(ownName('ACE', new Set(['ACE', 'ACE 2']))).toBe('ACE 3');
  });
});

describe('the name page', () => {
  it('has every letter and digit once, and nothing on top of anything else', () => {
    const letters = NAME_PAGE.flatMap(({ press }) => (typeof press === 'object' ? [press.type] : []));
    expect([...letters].sort().join('')).toBe('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    NAME_PAGE.forEach((key, i) => expect(nameKeyAt(key.x, key.y)).toBe(i));
    for (const a of NAME_PAGE) for (const b of NAME_PAGE) if (a !== b) expect(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2).toBe(true);
    expect(nameKeyAt(2, 2)).toBe(-1);
  });

  it('gives up on somebody who left, and on somebody who never stops', () => {
    expect(nameTimeLeft(0, 0)).toBe(1);
    expect(nameTimeLeft(NAME_IDLE_SECONDS, 25)).toBe(0);
    expect(nameTimeLeft(0, NAME_MOST_SECONDS)).toBe(0);
    expect(nameTimeLeft(0, 30)).toBe(1);
  });
});
