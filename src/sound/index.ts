import { phone } from '../phone';
import { TIME_UP_SECONDS } from '../game/countdown';
import type { RoundEvent, RoundState } from '../game/round';
import { Crowd, type Cheer } from './crowd';
import { Director, type Cue, type KindOf } from './director';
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

/** A sound that can't be worked out is left out. The round goes on, and draws what happened. */
function quietly(work: () => void) {
  try {
    work();
  } catch (error) {
    console.error(error);
  }
}

/** What the play scene tells the sound. Leave these calls out to keep a cat that plays by itself quiet. */
export const gameSound = {
  nap() {
    settle();
    speaker.setLevel('nap');
  },
  /** The cat yawns, or lands on the desk after this many seconds in the air. */
  begin(landsIn = 0) {
    director = new Director();
    speaker.setLevel(0);
    speaker.play([{ sound: 'click' }, ...(landsIn ? [{ sound: 'leap', delay: 0.02 } as const, { sound: 'land', delay: landsIn } as const] : [{ sound: 'yawn', delay: 0.08 } as const])]);
    cheer(crowd.begin());
  },
  /** The clock rings. The music stops at once, and comes back softly with the result. */
  timeUp() {
    speaker.setLevel('nap', 2 + TIME_UP_SECONDS);
    cheer(crowd.end());
  },
  /** The result opens. */
  finish: () => speaker.play([{ sound: 'purr', delay: 1.7 }]),
  events(events: readonly RoundEvent[], state: RoundState, kindOf: KindOf) {
    quietly(() => {
      speaker.play(director.events(events, state, kindOf));
      cheer(crowd.react(events, state));
    });
  },
  frame(state: RoundState, kindOf: KindOf) {
    quietly(() => {
      speaker.play(director.frame(state, kindOf));
      speaker.setLevel(musicLevel(state));
      cheer(crowd.at(state.time));
    });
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
  /** The booth's bar is full: a fanfare, and a cheer in the arena. */
  goal() {
    speaker.play([{ sound: 'rise' }, { sound: 'fanfare', delay: 0.1 }, { sound: 'glitter', delay: 0.5 }]);
    cheer(crowd.end());
  },
  click: () => speaker.play([{ sound: 'click' }]),
  play: (cues: readonly Cue[]) => speaker.play(cues),
  /** A page or a popup comes and goes. */
  open: () => speaker.play([{ sound: 'open', delay: 0.02 }]),
  close: () => speaker.play([{ sound: 'close', delay: 0.02 }]),
  /** The panel with the QR code turns up, and the code runs in. */
  takeHome: () => speaker.play([{ sound: 'flip' }, { sound: 'glitter', delay: 0.18, volume: 0.6 }]),
  /** The chosen controls: two keys, or one click of a mouse. */
  choose: (what: 'mouse' | 'keys') => speaker.play(what === 'keys' ? [{ sound: 'key', delay: 0.06 }, { sound: 'key', rate: 1.25, delay: 0.15 }] : [{ sound: 'click', rate: 1.35, delay: 0.09 }]),
  /** One letter in, or one out. */
  type: (erased = false) => speaker.play([{ sound: 'key', rate: erased ? 0.75 : 1.1 }]),
  /** That does not work. */
  no: () => speaker.play([{ sound: 'no' }]),
  /** A name is accepted, or a paused round goes on. */
  go: () => speaker.play([{ sound: 'combo' }]),
  /** The landing page's clouds move, and one that bursts. */
  clouds: () => speaker.play([{ sound: 'swipe', rate: 0.55, volume: 0.9 }, { sound: 'swipe', rate: 0.45, delay: 0.32, volume: 0.7 }]),
  pop: () => speaker.play([{ sound: 'tap', rate: 1.6 }, { sound: 'squeak', delay: 0.03, volume: 0.4 }]),
  /** One of its birds takes fright. */
  tweet: () => speaker.play([{ sound: 'tweet' }]),
};

/** Starts making the sounds, and lets every click or key wake the speaker. */
export function startSound() {
  speaker.prepare();
  for (const kind of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(kind, () => phone.upright() || speaker.unlock(), { capture: true });
  document.addEventListener('visibilitychange', () => speaker.setHidden(document.hidden || phone.upright()));
}
