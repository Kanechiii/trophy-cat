import { describe, expect, it } from 'vitest';
import { RESULT_CARD, RESULT_REPORT } from '../src/art/leaderboard';
import { reactionText, skillReport, skillTitle, type Facts } from '../src/game/report';
import { Round } from '../src/game/round';
import { SLOTS, TROPHY_Y } from '../src/game/screen';

const good: Facts = { reactions: [0.31, 0.52, 0.46], saved: 30, tries: 40, hits: 38, bluffs: 10, bluffsResisted: 9 };

describe('the skill report', () => {
  it('shows the fastest and the typical reaction, accuracy and bluffs', () => {
    const { lines } = skillReport(good);
    expect(lines.map(({ word, value }) => `${word} ${value}`)).toEqual(['FASTEST 310MS', 'TYPICAL 460MS', 'ACCURACY 95%', 'BLUFFS SPOTTED 9/10']);
    for (const { share } of lines) { expect(share).toBeGreaterThan(0); expect(share).toBeLessThanOrEqual(1); }
  });

  it('has an answer for a player who did nothing', () => {
    const { lines, title } = skillReport({ reactions: [], saved: 0, tries: 0, hits: 0, bluffs: 0, bluffsResisted: 0 });
    expect(lines.map(({ value }) => value)).toEqual(['-', '-', '-', '0/0']);
    expect(lines.every(({ share }) => share === 0)).toBe(true);
    expect(title).toBe('Curious Kitten');
  });

  it('writes reactions briefly', () => expect([0.2, 0.9996, 1.24, null].map(reactionText)).toEqual(['200MS', '1.0S', '1.2S', '-']));

  it('gives titles for speed, accuracy and nerves, and all of them fit on the card', () => {
    const titles = new Set<string>();
    for (const reactions of [[0.3], [0.6]]) for (const hits of [39, 20]) for (const bluffsResisted of [10, 2]) titles.add(skillTitle({ ...good, reactions, hits, bluffsResisted }));
    expect(titles.size).toBe(8);
    expect(titles).toContain('Ice Cold Paws');
    for (const title of titles) expect(title.length * 8).toBeLessThanOrEqual(RESULT_CARD.width - 12);
    expect((14 + 6) * 8).toBeLessThanOrEqual(RESULT_REPORT.right - RESULT_REPORT.left);
  });
});

describe('what a round counts', () => {
  const play = (each: (round: Round) => void, seed = 1) => {
    const round = new Round(seed);
    while (!round.state.over) { round.step(1 / 60); each(round); }
    return round.state;
  };

  it('takes every save as a hit, and every other click as a miss', () => {
    const s = play((r) => {
      const t = r.state.trophies.find((x) => x.phase === 'falling' && x.time > 0.3);
      if (t) r.click(t.x, t.y);
    });
    expect([s.hits, s.tries]).toEqual([s.saved, s.saved]);
    const round = new Round(1);
    round.click(5, 5);
    round.grab(0);
    expect(round.state).toMatchObject({ tries: 2, hits: 0 });
  });

  it('counts every finished bluff, and the ones that fooled nobody', () => {
    const calm = play(() => {});
    expect(calm.bluffs).toBeGreaterThan(3);
    expect(calm.bluffsResisted).toBe(calm.bluffs);
    const nervous = play((r) => { if (r.state.cat.clip.startsWith('fake')) for (const x of SLOTS) r.click(x, TROPHY_Y); });
    expect(nervous.bluffs).toBeGreaterThan(3);
    expect(nervous.bluffsResisted).toBe(0);
  });
});
