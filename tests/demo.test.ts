import { describe, expect, it } from 'vitest';
import { DemoHand } from '../src/game/demo';
import { Round } from '../src/game/round';

describe('the demo', () => {
  it('saves some trophies, lets some fall and never clicks a standing one', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const round = new Round(seed, 2);
      const hand = new DemoHand();
      while (round.state.time < 25) {
        round.step(1 / 60);
        if (hand.step(1 / 60, round.state)) round.click(hand.x, hand.y);
        expect(Number.isFinite(hand.x + hand.y)).toBe(true);
      }
      expect(round.state.saved).toBeGreaterThan(0);
      expect(round.state.dropped).toBeGreaterThan(0);
      expect(round.state.falseClicks).toBe(0);
    }
  });

  it('shows more than plain pushes when it starts in a later mood', () => {
    const round = new Round(1, 2);
    const tricks = new Set<string>();
    while (round.state.time < 25) for (const e of round.step(1 / 60)) if (e.kind === 'trick') tricks.add(e.trick);
    expect(tricks.size).toBeGreaterThan(3);
    expect(round.state.mood).toBe(2);
  });
});
