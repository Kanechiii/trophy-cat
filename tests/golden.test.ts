import { describe, expect, it } from 'vitest';
import { FINALE_AT, GOLDEN_BETWEEN, PACE } from '../src/game/pace';
import { Round, type RoundEvent } from '../src/game/round';
import { EARLY_COST, GOLDEN, MOODS } from '../src/game/score';

const FRAME = 1 / 60;
const play = (round: Round, each: () => void = () => {}) => {
  const events: RoundEvent[] = [];
  while (!round.state.over) { events.push(...round.step(FRAME)); each(); }
  return events;
};
const golden = (round: Round) => round.state.trophies.find((t) => t.gold);
/** Runs until the golden trophy glows, or falls. */
const untilGold = (round: Round, phase: 'standing' | 'falling') => {
  while (!round.state.over && golden(round)?.phase !== phase) round.step(FRAME);
  return golden(round)!;
};
const saveAll = (round: Round) => () => {
  for (const t of round.state.trophies) if (t.phase === 'falling' && t.time > 0.3) round.click(t.x, t.y);
  const { clock } = round.state;
  if (clock.phase === 'falling' && clock.time > 0.3) round.click(clock.x, clock.y);
};

describe('the golden trophy', () => {
  it('comes and falls exactly once in every round, at a moment nobody can know', () => {
    const times = new Set<number>();
    for (let seed = 1; seed <= 150; seed++) {
      const round = new Round(seed);
      let falls = 0;
      let before = 'standing';
      const events = play(round, () => {
        const t = golden(round);
        if (t && t.phase === 'falling' && before !== 'falling') falls++;
        before = t?.phase ?? 'standing';
        if (seed % 2) saveAll(round)();
      });
      expect(events.filter((e) => e.kind === 'golden')).toHaveLength(1);
      expect(falls).toBe(1);
      expect(golden(round)).toBeUndefined();
      const again = new Round(seed);
      untilGold(again, 'standing');
      const { time, finale, mood } = again.state;
      expect(time).toBeGreaterThanOrEqual(GOLDEN_BETWEEN[0]);
      expect(time).toBeLessThan(FINALE_AT);
      expect(finale).toBe(false);
      expect(mood).toBeGreaterThanOrEqual(2);
      times.add(Math.round(time / 5));
    }
    expect(times.size).toBeGreaterThan(6);
    expect(GOLDEN_BETWEEN[1]).toBeLessThan(PACE.seconds);
  }, 60_000);

  it('pays far more than any other save, and leaves the trophy it stood in for alone', () => {
    const round = new Round(3);
    const t = untilGold(round, 'falling');
    const saved = [t.saves, t.drops];
    const events = round.click(t.x, t.y);
    expect(events[0]).toMatchObject({ kind: 'save', gold: true });
    expect((events[0] as { points: number }).points).toBeGreaterThan(GOLDEN.bonus);
    while (t.phase !== 'standing') round.step(FRAME);
    expect(t.gold).toBe(false);
    expect([t.saves, t.drops]).toEqual(saved);
  });

  it('is gone after a drop too, and does not batter that trophy', () => {
    const round = new Round(3);
    const t = untilGold(round, 'falling');
    const drops = t.drops;
    while (t.phase !== 'standing') round.step(FRAME);
    expect(t).toMatchObject({ gold: false, drops });
    expect(round.state.dropped).toBeGreaterThan(0);
  });

  it('costs much more for a click before it falls', () => {
    const round = new Round(3);
    const t = untilGold(round, 'standing');
    const { score, mood } = round.state;
    round.click(t.x, t.y);
    const events: RoundEvent[] = [];
    for (let i = 0; i < 12; i++) events.push(...round.step(FRAME));
    const cost = EARLY_COST * MOODS[mood]!.points * GOLDEN.early;
    expect(events).toContainEqual({ kind: 'false', id: t.id, cost });
    expect(round.state.score).toBe(score - cost);
  });
});
