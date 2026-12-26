import { describe, expect, it } from 'vitest';
import { Round } from '../src/game/round';
import { makeRandom } from '../src/game/tricks';

/** Pretend players: seconds to react, how much that varies, pointer speed in pixels a second, and how often a fall goes unseen. They are guesses, not measurements of people. */
const PLAYERS = {
  beginner: { react: 0.55, spread: 0.28, speed: 520, blind: 0.1 },
  casual: { react: 0.42, spread: 0.2, speed: 800, blind: 0.05 },
  good: { react: 0.33, spread: 0.14, speed: 1200, blind: 0.02 },
};
const FRAME = 1 / 60;

function playAs({ react, spread, speed, blind }: (typeof PLAYERS)['good'], seed: number) {
  const round = new Round(seed);
  const random = makeRandom(seed + 1000);
  const ready = new Map<number, number>();
  const hand = { x: 240, y: 200 };
  while (!round.state.over) {
    for (const e of round.step(FRAME)) {
      if (e.kind === 'fall') ready.set(e.id, random() < blind ? Infinity : round.state.time + react + (random() - 0.5) * spread);
    }
    const target = round.state.trophies.filter((t) => t.phase === 'falling' && round.state.time >= ready.get(t.id)!).sort((a, b) => b.time - a.time)[0];
    if (!target) continue;
    const far = Math.hypot(target.x - hand.x, target.y - hand.y);
    const share = Math.min(1, (speed * FRAME) / Math.max(far, 1e-9));
    hand.x += (target.x - hand.x) * share;
    hand.y += (target.y - hand.y) * share;
    if (share === 1) round.click(hand.x, hand.y);
  }
  return round.state;
}

describe('a full round', () => {
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const results = Object.values(PLAYERS).map((player) => Array.from({ length: 25 }, (_, seed) => playAs(player, seed + 1)));
  const saves = results.map((rounds) => average(rounds.map((s) => s.saved / (s.saved + s.dropped))));
  const scores = results.map((rounds) => average(rounds.map((s) => s.score)));

  it('lets a beginner save more than half, and still beats a good player now and then', () => {
    expect(saves[0]!).toBeGreaterThan(0.55);
    expect(saves[0]!).toBeLessThan(0.85);
    expect(saves[2]!).toBeLessThan(0.995);
  });

  it('pays clearly more for playing better', () => {
    expect(scores[1]!).toBeGreaterThan(scores[0]! * 1.25);
    expect(scores[2]!).toBeGreaterThan(scores[1]! * 1.1);
  });
});
