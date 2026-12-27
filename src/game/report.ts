import { typicalReaction } from './award';
import type { RoundState } from './round';

export type Facts = Pick<RoundState, 'reactions' | 'tries' | 'hits' | 'bluffs' | 'bluffsResisted' | 'saved'>;
/** `share` fills the bar, from 0 to 1. */
export type Line = { word: string; value: string; share: number };

/** Reactions that fill the bar and that leave it empty, in seconds. */
const [QUICK, SLOW] = [0.2, 1];
/** What counts as quick, exact and calm for a title. A typical save includes the way to the trophy. Set with pretend players, so first guesses. */
const FAST = 0.5;
const EXACT = 0.85;
const CALM = 0.85;
/** Fewer saves than this say little about a player. */
const ENOUGH = 8;

const part = (some: number, all: number) => (all ? some / all : 0);

/** A reaction in as few letters as fit. */
export const reactionText = (seconds: number | null): string => (seconds === null ? '-' : seconds < 0.9995 ? `${Math.round(seconds * 1000)}MS` : `${seconds.toFixed(1)}S`);

/** Every title is kind, also the ones for a player the cat has fooled. */
export function skillTitle(facts: Facts): string {
  const typical = typicalReaction(facts.reactions);
  if (typical === null || facts.saved < ENOUGH) return 'Curious Kitten';
  const fast = typical < FAST;
  const exact = part(facts.hits, facts.tries) >= EXACT;
  // Without a bluff nobody can tell.
  const calm = facts.bluffs > 0 && part(facts.bluffsResisted, facts.bluffs) >= CALM;
  if (fast && exact && calm) return 'Nine Lives Legend';
  if (fast && calm) return 'Midnight Hunter';
  if (fast) return exact ? 'Laser Pointer Pro' : 'Lightning Paws';
  if (calm) return exact ? 'Ice Cold Paws' : 'Cool Cat';
  return exact ? 'Velvet Claws' : 'Playful Paws';
}

/** What the round says about the player's hands and nerves. */
export function skillReport(facts: Facts): { lines: Line[]; title: string } {
  const fastest = facts.reactions.length ? Math.min(...facts.reactions) : null;
  const reaction = (word: string, seconds: number | null): Line => ({
    word, value: reactionText(seconds), share: seconds === null ? 0 : Math.min(1, Math.max(0, (SLOW - seconds) / (SLOW - QUICK))),
  });
  const accuracy = part(facts.hits, facts.tries);
  return {
    lines: [
      reaction('FASTEST', fastest),
      reaction('TYPICAL', typicalReaction(facts.reactions)),
      { word: 'ACCURACY', value: facts.tries ? `${Math.floor(accuracy * 100)}%` : '-', share: accuracy },
      { word: 'BLUFFS SPOTTED', value: `${facts.bluffsResisted}/${facts.bluffs}`, share: part(facts.bluffsResisted, facts.bluffs) },
    ],
    title: skillTitle(facts),
  };
}
