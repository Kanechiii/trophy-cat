import type { RoundEvent, RoundState } from '../game/round';
import type { SoundName } from './effects';

/** `clip` is what the audience does in the picture. */
export type Cheer = { sound: SoundName; seconds: number; volume: number; clip: 'cheer' | 'gasp' };

/** `seconds` matches how long each sound stays lively, so the picture can move for as long. */
const CHEERS: readonly Cheer[] = [
  { sound: 'crowd_cheer', seconds: 2.2, volume: 0.9, clip: 'cheer' },
  { sound: 'crowd_woo', seconds: 1.8, volume: 0.8, clip: 'cheer' },
  { sound: 'applause', seconds: 2.4, volume: 0.6, clip: 'cheer' },
];
const START: Cheer = { sound: 'crowd_cheer', seconds: 2.6, volume: 1.1, clip: 'cheer' };
const END: Cheer = { sound: 'applause', seconds: 3, volume: 1.2, clip: 'cheer' };
const GASP: Cheer = { sound: 'crowd_gasp', seconds: 1.1, volume: 0.7, clip: 'gasp' };
/** The audience calms down for this long before it reacts again. */
const CALM_SECONDS = 3;
/** Every fifth save in a row gets a cheer. */
const STREAK = 5;
const QUIET = { least: 7, most: 14 };

/**
 * Decides when the arena's audience makes itself heard. It reacts to what has already happened, and otherwise
 * follows only the clock and chance, so it can't give away a fall or a bluff.
 */
export class Crowd {
  /** True while a place with an audience is on screen. */
  here = false;
  private next = Infinity;
  private last: SoundName | null = null;
  private reacted = -Infinity;

  constructor(private readonly random: () => number) {}

  /** A new game starts. */
  begin(): Cheer | null {
    this.wait(0);
    this.reacted = 0;
    return this.give(this.last === START.sound ? { ...START, sound: 'crowd_woo' } : START);
  }

  /** `time` is the round's own clock in seconds, which stands still during a pause. */
  at(time: number): Cheer | null {
    if (time < this.next) return null;
    this.wait(time);
    const choices = CHEERS.filter((cheer) => cheer.sound !== this.last);
    return this.give(choices[Math.floor(this.random() * choices.length)]!);
  }

  /** Gasps at a drop, and cheers for a long run of saves, a new mood and the finale. */
  react(events: readonly RoundEvent[], { time, streak }: Pick<RoundState, 'time' | 'streak'>): Cheer | null {
    const has = (kind: RoundEvent['kind']) => events.some((e) => e.kind === kind);
    const big = has('mood') || has('finale');
    if (!big && time - this.reacted < CALM_SECONDS) return null;
    const cheer = big || (has('save') && streak % STREAK === 0);
    if (!cheer && !has('drop')) return null;
    this.reacted = time;
    this.wait(time);
    if (!cheer) return this.give(GASP);
    return this.give(CHEERS.find((c) => c.sound !== this.last)!);
  }

  /** Everyone gets applause, whatever the score. */
  end(): Cheer | null {
    this.next = Infinity;
    return this.give(END);
  }

  private wait(from: number) {
    this.next = from + QUIET.least + this.random() * (QUIET.most - QUIET.least);
  }

  private give(cheer: Cheer): Cheer | null {
    if (!this.here) return null;
    this.last = cheer.sound;
    return cheer;
  }
}
