/** The same thing may come up this many times in a row, never more. */
const MOST_IN_A_ROW = 2;

/** Picks at random, but never the same one more than twice in a row. */
export class Turns<T> {
  private last: T | null = null;
  private inARow = 0;

  constructor(private readonly choices: readonly T[], private readonly random: () => number = Math.random) {
    if (!choices.length) throw new Error('nothing to choose from');
  }

  next(): T {
    const worn = this.inARow >= MOST_IN_A_ROW && this.choices.length > 1;
    const open = worn ? this.choices.filter((choice) => choice !== this.last) : this.choices;
    const pick = open[Math.min(open.length - 1, Math.floor(this.random() * open.length))]!;
    this.inARow = pick === this.last ? this.inARow + 1 : 1;
    this.last = pick;
    return pick;
  }
}
