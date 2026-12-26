import { describe, expect, it } from 'vitest';
import { awardFor, typicalReaction } from '../src/game/award';

const good = { saved: 30, falseClicks: 1, bluffsResisted: 0, bestStreak: 3, reactions: [0.6, 0.7, 0.5] };

describe('typicalReaction', () => {
  it('is the middle one, in any order', () => {
    expect(typicalReaction([0.9, 0.3, 0.5])).toBe(0.5);
    expect(typicalReaction([0.4, 0.2])).toBeCloseTo(0.3);
    expect(typicalReaction([])).toBeNull();
  });
});

describe('awardFor', () => {
  it('has one for a player who never clicked', () => {
    expect(awardFor({ saved: 0, falseClicks: 0, bluffsResisted: 9, bestStreak: 0, reactions: [] })).toBe('Emotional Support Human');
  });

  it('names what stood out', () => {
    expect(awardFor(good)).toBe('Best Dive');
    expect(awardFor({ ...good, falseClicks: 9 })).toBe('Most Fooled by a Cat');
    expect(awardFor({ ...good, falseClicks: 0, bluffsResisted: 6 })).toBe('Perfect Patience');
    expect(awardFor({ ...good, reactions: [0.4, 0.3, 0.44] })).toBe('Fastest Paws');
    expect(awardFor({ ...good, bestStreak: 20 })).toBe('Cat Whisperer');
  });
});
