import { MOODS } from '../src/game/score';
import { SOUNDS, type SoundName } from '../src/sound/effects';
import { DECOY_KINDS } from '../src/game/decoys';
import { speaker, startSound } from '../src/sound';
import { DECOY_SOUND } from '../src/sound/director';
import { LEVELS, type Level } from '../src/sound/song';

const names = Object.keys(SOUNDS) as SoundName[];
const starting = (...words: string[]) => names.filter((name) => words.some((word) => name.startsWith(`${word}_`)));
const cat: SoundName[] = ['yawn', 'mew', 'sly', 'yowl', 'boss', 'chirp', 'huff', 'purr', 'snore', 'paw', 'hiss', 'leap', 'land'];
const trophies = [...starting('drop', 'catch', 'set', 'wobble'), 'slide', 'swipe', 'fall'] as SoundName[];
const crowd: SoundName[] = ['crowd_cheer', 'crowd_woo', 'applause'];
const decoys = [...new Set(DECOY_KINDS.flatMap((kind) => [DECOY_SOUND[kind].leaves, ...DECOY_SOUND[kind].hit]))];
const rest = names.filter((name) => ![...cat, ...trophies, ...crowd, ...decoys].includes(name));

const main = document.querySelector('main')!;
function group(title: string, buttons: HTMLButtonElement[]) {
  const heading = document.createElement('h2');
  heading.textContent = title;
  const row = document.createElement('div');
  row.append(...buttons);
  main.append(heading, row);
}
function button(label: string, press: (self: HTMLButtonElement) => void) {
  const self = document.createElement('button');
  self.textContent = label;
  self.addEventListener('click', () => press(self));
  return self;
}

const levels: [Level, string][] = [['nap', 'Nap'], ...Array.from({ length: LEVELS }, (_, i): [Level, string] => [i, `${MOODS[i >> 1]!.name}${i % 2 ? ', halfway' : ''}`])];
const music = levels.map(([level, label]) => button(label, (self) => {
  speaker.setLevel(level);
  music.forEach((b) => b.setAttribute('aria-pressed', String(b === self)));
}));
group('Music (changes at the next bar)', music);
for (const [title, list] of [['Trophies', trophies], ['Cat', cat], ['Distractions', decoys], ['Arena audience', crowd], ['Clock, toy mouse, result, menus and tunes', rest]] as const) {
  group(title, list.map((name) => button(name.replaceAll('_', ' '), () => speaker.play([{ sound: name }]))));
}
startSound();
