/** What saves the trophies in a round. Menus always take the mouse and the keys. */
export type Controls = 'mouse' | 'keys';

/** The choice in the settings. A round keeps what it began with, so nobody can change over and use both. */
export class ControlChoice {
  /** For the next round. */
  wanted: Controls = 'mouse';
  /** For the round that is being played. */
  now: Controls = 'mouse';

  /** A round begins. */
  begin() {
    this.now = this.wanted;
  }

  /** Nobody is here, so the next player finds the mouse, not the last player's choice. */
  forget() {
    this.wanted = 'mouse';
  }
}

export const controls = new ControlChoice();
