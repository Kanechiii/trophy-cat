import type { RoundEvent, RoundState } from '../game/round';
import { Director, type KindOf } from './director';
import { Speaker } from './Speaker';
import { musicLevel } from './song';
import { Volumes, type Store } from './volume';

function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const speaker = new Speaker(new Volumes(browserStore()));
let director = new Director();

/** What the play scene tells the sound. Leave these calls out to keep a cat that plays by itself quiet. */
export const gameSound = {
  nap: () => speaker.setLevel('nap'),
  begin() {
    director = new Director();
    speaker.setLevel(0);
    speaker.play([{ sound: 'click' }, { sound: 'yawn', delay: 0.08 }]);
  },
  finish() {
    speaker.setLevel('nap', 2);
    speaker.play([{ sound: 'purr', delay: 1.7 }]);
  },
  events(events: readonly RoundEvent[], state: RoundState, kindOf: KindOf) {
    speaker.play(director.events(events, state, kindOf));
    speaker.setLevel(musicLevel(state.score));
  },
  frame: (state: RoundState, kindOf: KindOf) => speaker.play(director.frame(state, kindOf)),
  click: () => speaker.play([{ sound: 'click' }]),
};

/** Starts making the sounds, and lets every click or key wake the speaker. */
export function startSound() {
  speaker.prepare();
  for (const kind of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(kind, () => speaker.unlock(), { capture: true });
  document.addEventListener('visibilitychange', () => speaker.setHidden(document.hidden));
}
