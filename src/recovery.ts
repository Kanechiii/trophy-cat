/** This many faults within SOON seconds are let go in a round. After that the picture is broken for good. */
const LET_GO = 3;
const SOON = 2;

/** Decides what to do after a crash: play on, start again at the nap, or reload the page if it keeps happening. */
export class Recovery {
  private crashes: number[] = [];
  private faults: number[] = [];

  /** One bad picture must not take a round away, so a player in one plays on unless the fault stays. */
  crashed(nowSeconds: number, playing = false): 'play on' | 'nap' | 'reload' {
    if (playing) {
      this.faults = [...this.faults.filter((at) => nowSeconds - at < SOON), nowSeconds];
      if (this.faults.length <= LET_GO) return 'play on';
    }
    this.faults = [];
    this.crashes = [...this.crashes.filter((at) => nowSeconds - at < 60), nowSeconds];
    return this.crashes.length >= 3 ? 'reload' : 'nap';
  }
}
