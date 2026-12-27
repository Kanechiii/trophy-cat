import type { RoundEvent, RoundState } from '../game/round';
import { Crowd, type Cheer } from './crowd';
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
type Watch = (seconds: number, clip: Cheer['clip']) => void;
const crowd = new Crowd(Math.random);
const watchers = new Set<Watch>();

/** The watchers hear about it even with no sound, so the audience still moves on mute. */
function cheer(cheer: Cheer | null) {
  if (!cheer) return;
  speaker.cheer(cheer);
  watchers.forEach((watch) => watch(cheer.seconds, cheer.clip));
}
function settle() {
  speaker.stopCrowd();
  watchers.forEach((watch) => watch(0, 'cheer'));
}

/** What the play scene tells the sound. Leave these calls out to keep a cat that plays by itself quiet. */
export const gameSound = {
  nap() {
    settle();
    speaker.setLevel('nap');
  },
  begin() {
    director = new Director();
    speaker.setLevel(0);
    speaker.play([{ sound: 'click' }, { sound: 'yawn', delay: 0.08 }]);
    cheer(crowd.begin());
  },
  finish() {
    speaker.setLevel('nap', 2);
    speaker.play([{ sound: 'purr', delay: 1.7 }]);
    cheer(crowd.end());
  },
  events(events: readonly RoundEvent[], state: RoundState, kindOf: KindOf) {
    speaker.play(director.events(events, state, kindOf));
    cheer(crowd.react(events, state));
  },
  frame(state: RoundState, kindOf: KindOf) {
    speaker.play(director.frame(state, kindOf));
    speaker.setLevel(musicLevel(state));
    cheer(crowd.at(state.time));
  },
  /** The round stands still. The audience stops, and the next frame carries on. */
  pause: settle,
  /** Says which place is on screen. Only the arena has an audience. */
  place(id: string) {
    if (id !== 'arena') settle();
    crowd.here = id === 'arena';
  },
  /** Calls `watch` with how many seconds to cheer or gasp for, or 0 to settle at once. */
  onCheer: (watch: Watch) => void watchers.add(watch),
  /** The booth's bar is full: up the scale, and a cheer in the arena. */
  goal() {
    speaker.play([{ sound: 'rise' }, ...[0, 4, 7, 12].map((keys, i) => ({ sound: 'blip' as const, rate: 2 ** (keys / 12), delay: 0.1 + i * 0.1, volume: 1.3 })), { sound: 'ding', delay: 0.5 }]);
    cheer(crowd.end());
  },
  click: () => speaker.play([{ sound: 'click' }]),
  /** The landing page's clouds move, and one that bursts. */
  clouds: () => speaker.play([{ sound: 'swipe', rate: 0.55, volume: 0.9 }, { sound: 'swipe', rate: 0.45, delay: 0.32, volume: 0.7 }]),
  pop: () => speaker.play([{ sound: 'tap', rate: 1.6 }, { sound: 'squeak', delay: 0.03, volume: 0.4 }]),
};

/** Starts making the sounds, and lets every click or key wake the speaker. */
export function startSound() {
  speaker.prepare();
  for (const kind of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(kind, () => speaker.unlock(), { capture: true });
  document.addEventListener('visibilitychange', () => speaker.setHidden(document.hidden));
}
