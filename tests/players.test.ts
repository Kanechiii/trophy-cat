import { describe, expect, it } from 'vitest';
import { Round } from '../src/game/round';
import { makeRandom } from '../src/game/tricks';

/** Pretend players: seconds to react, how much that varies, pointer speed in pixels a second, seconds between two key presses, and how often a fall goes unseen. They are guesses, not measurements of people. */
const PLAYERS = {
  beginner: { react: 0.55, spread: 0.28, speed: 520, tap: 0.24, blind: 0.1 },
  casual: { react: 0.42, spread: 0.2, speed: 800, tap: 0.18, blind: 0.05 },
  good: { react: 0.33, spread: 0.14, speed: 1200, tap: 0.14, blind: 0.02 },
};
const FRAME = 1 / 60;

type Player = (typeof PLAYERS)['good'];
/** A trophy's place on the shelf, or the middle one for the clock. */
type Target = { id: number; x: number; y: number };

/** Plays a round. Trophies come first, then the clock. `move` brings the hand closer to a falling trophy, and saves it once it is there. */
function play({ react, spread, blind }: Player, seed: number, move: (round: Round, target: Target) => void) {
  const round = new Round(seed);
  const random = makeRandom(seed + 1000);
  const ready = new Map<number, number>();
  let clockReady = Infinity;
  while (!round.state.over) {
    for (const e of round.step(FRAME)) {
      if (e.kind === 'fall') ready.set(e.id, random() < blind ? Infinity : round.state.time + react + (random() - 0.5) * spread);
      if (e.kind === 'clockFell') clockReady = random() < blind ? Infinity : round.state.time + react + (random() - 0.5) * spread;
    }
    const target = round.state.trophies.filter((t) => t.phase === 'falling' && round.state.time >= ready.get(t.id)!).sort((a, b) => b.time - a.time)[0];
    const { clock, time } = round.state;
    if (target) move(round, target);
    else if (clock.phase === 'falling' && time >= clockReady) move(round, { id: 3, x: clock.x, y: clock.y });
  }
  return round.state;
}

function playAs(player: Player, seed: number) {
  const hand = { x: 240, y: 200 };
  return play(player, seed, (round, target) => {
    const far = Math.hypot(target.x - hand.x, target.y - hand.y);
    const share = Math.min(1, (player.speed * FRAME) / Math.max(far, 1e-9));
    hand.x += (target.x - hand.x) * share;
    hand.y += (target.y - hand.y) * share;
    if (share === 1) round.click(hand.x, hand.y);
  });
}

/** The arrow keys: one press for every place on the way until it is in reach, then one to save. */
function playWithKeys(player: Player, seed: number) {
  let aim = 3;
  let next = 0;
  return play(player, seed, (round, target) => {
    if (round.state.time < next) return;
    next = round.state.time + player.tap;
    if (Math.abs(aim - target.id) <= 1) round.grab(aim);
    else aim += Math.sign(target.id - aim);
  });
}

/** Clicks the trophies one after the other as fast as a hand can, without looking at the cat. */
function spam(seed: number, perSecond: number, pick: (round: Round, n: number) => number) {
  const round = new Round(seed);
  let n = 0;
  while (!round.state.over) {
    round.step(FRAME);
    if (round.state.time * perSecond <= n) continue;
    const t = round.state.trophies[pick(round, n++)]!;
    round.click(t.x, t.y);
  }
  return round.state;
}

describe('a full round', () => {
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  // Enough rounds that luck with the seeds does not decide.
  const ROUNDS = 100;
  const results = Object.values(PLAYERS).map((player) => Array.from({ length: ROUNDS }, (_, seed) => playAs(player, seed + 1)));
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

  it('never pays to click without looking', () => {
    const all = Array.from({ length: 25 }, (_, seed) => spam(seed + 1, 7, (_round, n) => n % 7).score);
    // Even somebody who only ever clicks beside the cat, where the next push must come.
    const beside = Array.from({ length: 25 }, (_, seed) => spam(seed + 1, 7, ({ state }, n) => {
      const near = state.trophies.map((t) => ({ id: t.id, far: Math.abs(t.x - state.cat.x) })).sort((a, b) => a.far - b.far);
      return near[n % 3]!.id;
    }).score);
    expect(average(all)).toBeLessThan(0);
    expect(average(beside)).toBeLessThan(scores[0]! * 0.5);
  });

  it('is about as hard with the arrow keys as with the mouse', () => {
    const keys = Object.values(PLAYERS).map((player) => Array.from({ length: ROUNDS }, (_, seed) => playWithKeys(player, seed + 1)));
    keys.forEach((rounds, i) => {
      const share = average(rounds.map((s) => s.score)) / scores[i]!;
      // Never better than the mouse, so nobody needs to change over to win.
      expect(share).toBeGreaterThan(0.75);
      expect(share).toBeLessThan(1.02);
    });
  }, 30_000);
});
