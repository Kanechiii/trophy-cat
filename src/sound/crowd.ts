import type { SoundName } from './effects';

export type Cheer = { sound: SoundName; seconds: number; volume: number };

/** `seconds` matches how long each sound stays lively, so the picture can move for as long. */
const CHEERS: readonly Cheer[] = [
  { sound: 'crowd_cheer', seconds: 2.2, volume: 0.9 },
  { sound: 'crowd_woo', seconds: 1.8, volume: 0.8 },
  { sound: 'applause', seconds: 2.4, volume: 0.6 },
];
const START: Cheer = { sound: 'crowd_cheer', seconds: 2.6, volume: 1.1 };
const END: Cheer = { sound: 'applause', seconds: 3, volume: 1.2 };
const QUIET = { least: 7, most: 14 };

/**
 * Decides when the arena's audience cheers. It follows only the clock and chance, never the cat,
 * so a cheer can't give away a fall or a bluff.
 */
export class Crowd {
  /** True while a place with an audience is on screen. */
  here = false;
  private next = Infinity;
  private last: SoundName | null = null;

  constructor(private readonly random: () => number) {}

  /** A new game starts. */
  begin(): Cheer | null {
    this.wait(0);
    return this.give(this.last === START.sound ? { ...START, sound: 'crowd_woo' } : START);
  }

  /** `time` is the round's own clock in seconds, which stands still during a pause. */
  at(time: number): Cheer | null {
    if (time < this.next) return null;
    this.wait(time);
    const choices = CHEERS.filter((cheer) => cheer.sound !== this.last);
    return this.give(choices[Math.floor(this.random() * choices.length)]!);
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
