import type { RoundState } from './round';

export type Result = Pick<RoundState, 'saved' | 'falseClicks' | 'bluffsResisted' | 'bestStreak' | 'reactions'>;

/** The middle reaction time in seconds, or null when nothing was saved. */
export function typicalReaction(reactions: readonly number[]): number | null {
  if (!reactions.length) return null;
  const sorted = [...reactions].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** The same in whole thousandths of a second. */
export function typicalMs(reactions: readonly number[]): number | null {
  const seconds = typicalReaction(reactions);
  return seconds === null ? null : Math.round(seconds * 1000);
}

/** Everyone wins something, and every award is kind. */
export function awardFor(r: Result): string {
  const reaction = typicalReaction(r.reactions);
  if (r.saved < 12 || reaction === null) return 'Emotional Support Human';
  if (r.falseClicks > 8) return 'Most Fooled by a Cat';
  if (r.falseClicks === 0 && r.bluffsResisted >= 6) return 'Perfect Patience';
  if (reaction < 0.45) return 'Fastest Paws';
  if (r.bestStreak >= 20) return 'Cat Whisperer';
  return 'Best Dive';
}
