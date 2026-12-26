/** Decides what to do after a crash: start again at the nap, or reload the page if it keeps happening. */
export class Recovery {
  private crashes: number[] = [];

  crashed(nowSeconds: number): 'nap' | 'reload' {
    this.crashes = [...this.crashes.filter((at) => nowSeconds - at < 60), nowSeconds];
    return this.crashes.length >= 3 ? 'reload' : 'nap';
  }
}
