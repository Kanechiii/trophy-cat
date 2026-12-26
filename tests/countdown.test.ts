import { describe, expect, it } from 'vitest';
import { clockSize } from '../src/game/countdown';

describe('clockSize', () => {
  it('stays still until the last ten seconds, and at zero', () => {
    for (const left of [60, 30, 10.01, 0, -1]) expect(clockSize(left)).toBe(1);
  });

  it('jumps on each second and settles before the next', () => {
    for (let second = 10; second > 3; second--) {
      expect(clockSize(second)).toBeGreaterThan(1.1);
      expect(clockSize(second - 0.99)).toBeLessThan(1.001);
    }
  });

  it('beats harder every second', () => {
    for (let second = 10; second > 1; second--) expect(clockSize(second - 1)).toBeGreaterThan(clockSize(second));
    expect(clockSize(0.5)).toBeLessThan(1.5);
  });

  it('beats twice a second for the last three', () => {
    for (const left of [2.5, 1.5, 0.5]) expect(clockSize(left)).toBeGreaterThan(1.3);
  });
});
