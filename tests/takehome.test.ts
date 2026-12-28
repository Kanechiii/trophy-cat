import { readFileSync } from 'node:fs';
import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { qrFor } from '../src/art/qr';
import { RESULT_BOARD, RESULT_BUTTONS, TAKE_HOME } from '../src/art/leaderboard';
import { WIDTH } from '../src/game/screen';
import { awardFor } from '../src/game/award';
import { skillTitle, type Facts } from '../src/game/report';
import { TROPHIES, makeName } from '../src/game/shelf';
import { CARD_PAGE, cardCode, cardLink, readCard, type TakeHome } from '../src/game/takehome';

const card: TakeHome = { name: 'COSMIC WAFFLE', award: 'Perfect Patience', trophy: 'trophy_cat_tree', title: 'Nine Lives Legend', rank: 2, score: 23030, saved: 44, combo: 31, reaction: 467 };
/** The longest that a real card can get. */
const longest: TakeHome = { ...card, name: 'FEARLESS DUMPLING', rank: 1000, score: -123456, saved: 199, combo: 199, reaction: 1234 };

describe('the link on the card', () => {
  it('brings back exactly what was put in', () => {
    for (const one of [card, longest, { ...card, name: 'ACE' }, { ...card, name: 'ACE 2' }, { ...card, name: 'A1B2C3D4XY' }, { ...card, reaction: null, saved: 0, combo: 0, score: 0 }]) {
      expect(readCard(cardCode(one))).toEqual(one);
    }
  });

  it('works for every made-up name', () => {
    for (let n = 0; n < 400; n++) {
      const turns = [Math.floor(n / 20), n % 20];
      const name = makeName(new Set(), () => (turns.shift()! + 0.5) / 20);
      expect(readCard(cardCode({ ...card, name }))?.name).toBe(name.toUpperCase());
    }
  });

  it('knows every trophy, award and skill title that a round can give', () => {
    for (const trophy of TROPHIES) expect(readCard(cardCode({ ...card, trophy }))?.trophy).toBe(trophy);
    const awards = new Set<string>();
    const titles = new Set<string>();
    for (const saved of [0, 7, 12, 40]) for (const falseClicks of [0, 3, 9]) for (const bluffsResisted of [0, 6, 10]) for (const reaction of [0.3, 0.47, 0.7]) for (const bestStreak of [3, 25]) {
      awards.add(awardFor({ saved, falseClicks, bluffsResisted, bestStreak, reactions: saved ? [reaction] : [] }));
      for (const hits of [5, 10]) titles.add(skillTitle({ saved, bluffsResisted, bluffs: 10, hits, tries: 10, reactions: saved ? [reaction] : [] } satisfies Facts));
    }
    expect(awards.size).toBe(6);
    expect(titles.size).toBe(9);
    for (const award of awards) expect(readCard(cardCode({ ...card, award }))?.award).toBe(award);
    for (const title of titles) expect(readCard(cardCode({ ...card, title }))?.title).toBe(title);
  });

  it('keeps everything about the player behind the #, which a browser never sends to a website', () => {
    const { origin, pathname, search, hash } = new URL(cardLink(card));
    expect(origin + pathname).toBe(CARD_PAGE);
    expect(search).toBe('');
    expect(hash).toBe(`#${cardCode(card)}`);
    // Only characters that no phone or messenger changes on the way.
    expect(hash).toMatch(/^#[A-Z0-9.-]+$/);
  });

  it('still opens cards from the first version', () => {
    expect(readCard('1.7.2.8.2.23030.44.31.467.COSMIC-WAFFLE')).toEqual(card);
  });

  it('refuses everything the game did not make', () => {
    for (const code of ['', 'x', '2.7.2.8.2.23030.44.31.467.ACE', '1.8.2.8.2.23030.44.31.467.ACE', '1.7.6.8.2.23030.44.31.467.ACE', '1.7.2.9.2.23030.44.31.467.ACE', '1.7.2.8.0.23030.44.31.467.ACE', '1.7.2.8.2.23030.44.31.467.',
      '1.7.2.8.2.23030.44.31.467.<B>', '1.7.2.8.2.99999999.44.31.467.ACE', '1.7.2.8.2.23030.44.31.467.ACE.1', `${cardCode(card)} `]) expect(readCard(code), code).toBeNull();
  });

  it('refuses names that the game would not take, so nobody can write a message on a card', () => {
    for (const name of ['CALL-ME', 'COSMIC-FOOL', 'ELEVENCHARS', '0917123456', 'ACE-', '-ACE', 'ACE--2', 'ACE-0', 'FUCK', 'SH1T', 'FUCK-2']) expect(readCard(`1.7.2.8.2.23030.44.31.467.${name}`), name).toBeNull();
  });
});

describe('the QR code', () => {
  /** Drawn like on the screen, and read like a phone does. */
  const scan = (link: string, dot = 3) => {
    const code = qrFor(link);
    const size = (code.length + 8) * dot;
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
    code.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) for (let i = 0; i < dot * dot; i++) pixels.fill(0, (((y + 4) * dot + Math.floor(i / dot)) * size + (x + 4) * dot + (i % dot)) * 4, (((y + 4) * dot + Math.floor(i / dot)) * size + (x + 4) * dot + (i % dot)) * 4 + 3);
    }));
    return jsQR(pixels, size, size)?.data;
  };

  it('is read back as the same link', () => {
    for (const one of [card, longest]) expect(scan(cardLink(one))).toBe(cardLink(one));
  });

  it('fits its field on the panel, with four empty dots on every side', () => {
    const { size, dot } = TAKE_HOME.code;
    for (const one of [{ ...card, name: 'A' }, card, longest]) expect((qrFor(cardLink(one)).length + 8) * dot).toBeLessThanOrEqual(size);
  });
});

describe('the result with three buttons', () => {
  it('keeps them apart and on the screen', () => {
    const edges = RESULT_BUTTONS.map(({ x, width }) => [x - width / 2, x + width / 2] as const);
    expect(edges[0]![0]).toBeGreaterThan(0);
    expect(edges.at(-1)![1]).toBeLessThan(WIDTH);
    for (let i = 1; i < edges.length; i++) expect(edges[i]![0] - edges[i - 1]![1]).toBeGreaterThanOrEqual(6);
  });

  it('has a panel as large as the list it covers', () => {
    const { cell } = JSON.parse(readFileSync('public/assets/sprites/take_home.json', 'utf8')) as { cell: number[] };
    expect(cell).toEqual([RESULT_BOARD.width, RESULT_BOARD.height]);
  });
});
