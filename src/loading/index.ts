type Screen = {
  /** How much is there, from 0 to 1. The line never runs backwards. */
  show(share: number): void;
  /** Lets the line reach 100, and closes the clouds. Done when nothing but cloud is on screen. */
  finish(): Promise<void>;
  /** Makes way for the game. `part` moves the clouds aside first, for a page that has none of its own. */
  leave(part?: boolean): void;
};

/** The screen from index.html. It runs without the game, so it is there long before it. */
export const loadingScreen = (window as { trophyLoading?: Screen }).trophyLoading ?? { show() {}, finish: async () => {}, leave: () => document.getElementById('loading')?.remove() };
