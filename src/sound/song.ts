import { MOODS } from '../game/score';

/**
 * The background tune, written for this game as plain notes. It is not a recording:
 * each level adds parts and speeds up, so the music climbs with the round.
 */
export type Instrument = 'lead' | 'harmony' | 'sparkle' | 'bass' | 'kick' | 'snare' | 'hat';
/** `midi` is the pitch, with 60 as middle C. Drums ignore it. */
export type Note = { voice: Instrument; midi: number; steps: number; volume: number };
export type Level = number | 'nap';

export const LEVELS = MOODS.length * 2;
export const STEPS_IN_BAR = 16;

/** Two levels for each mood: one where it starts and one when it is half warm. Boss Cat keeps its second one for the finale. */
export function musicLevel({ mood, heat, finale }: { mood: number; heat: number; finale: boolean }): number {
  if (finale) return LEVELS - 1;
  return mood * 2 + (heat >= 0.5 && mood < MOODS.length - 1 ? 1 : 0);
}

const BEATS_A_MINUTE = [104, 108, 114, 118, 124, 130, 142, 148, 158, 168];
export const stepSeconds = (level: Level) => 60 / (level === 'nap' ? 76 : BEATS_A_MINUTE[level]!) / 4;

/** One bar on each line: its chord from the lowest note up, then the tune in eighth notes. "-" holds and "." rests. */
const BARS: [chord: string, tune: string][] = [
  ['A2 C3 E3', 'A4 . C5 E5 - D5 C5 .'],
  ['D2 F#2 A2', 'D5 . F#5 A5 - F#5 D5 .'],
  ['F2 A2 C3', 'C5 . A4 C5 - F5 E5 C5'],
  ['E2 G#2 B2', 'B4 - G#4 . B4 D5 - .'],
  ['A2 C3 E3', 'A4 . C5 E5 - G5 E5 .'],
  ['D2 F#2 A2', 'F#5 - A5 F#5 - E5 D5 .'],
  ['G2 B2 D3', 'F5 E5 D5 . G4 B4 D5 .'],
  ['A2 C3 E3', 'C5 - A4 . A4 - . .'],
  ['C3 E3 G3', 'E5 - - G5 - E5 C5 .'],
  ['G2 B2 D3', 'D5 - - B4 - G4 . .'],
  ['F2 A2 C3', 'A4 C5 F5 - E5 - C5 .'],
  ['C3 E3 G3', 'G4 - C5 E5 - - . .'],
  ['D2 F2 A2', 'F5 - - A5 - F5 D5 .'],
  ['F2 A2 C3', 'C5 . F5 . A5 - G5 F5'],
  ['E2 G#2 B2', 'E5 - D5 - B4 - G#4 -'],
  ['E2 G#2 B2', 'B4 . E5 . G#5 . B5 .'],
];
export const SONG_STEPS = BARS.length * STEPS_IN_BAR;

const LETTERS: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (name: string) => 12 * (Number(name.at(-1)) + 1) + LETTERS[name.slice(0, -1)]!;

const SONG = BARS.map(([chord, tune]) => {
  const cells = tune.split(' ');
  return {
    chord: chord.split(' ').map(midi),
    tune: cells.map((cell, i) => {
      if (cell === '.' || cell === '-') return null;
      let eighths = 1;
      while (cells[i + eighths] === '-') eighths++;
      return { midi: midi(cell), steps: eighths * 2 };
    }),
  };
});

/** The closest chord note that sits at least three keys under the tune. */
function under(tune: number, chord: number[]): number {
  let best = tune - 12;
  for (const note of chord) for (let n = note; n <= tune - 3; n += 12) best = Math.max(best, n);
  return best;
}

/** Everything that starts on one sixteenth note of the song. The song repeats for ever. */
export function notesAt(level: Level, step: number): Note[] {
  const at = step % SONG_STEPS;
  const bar = Math.floor(at / STEPS_IN_BAR);
  const beat = at % STEPS_IN_BAR;
  const { chord, tune } = SONG[bar]!;
  const root = chord[0]!;
  const notes: Note[] = [];
  const add = (voice: Instrument, midi: number, steps: number, volume: number) => notes.push({ voice, midi, steps, volume });

  if (level === 'nap') {
    // A music box for a sleeping cat: one low note and a slow broken chord.
    if (beat === 0) add('bass', root, 12, 0.5);
    if (beat % 4 === 0) add('sparkle', chord[[0, 1, 2, 1][beat / 4]!]! + 24, 4, 0.5);
    return notes;
  }

  // The boss plays the same tune two keys higher.
  const up = level >= 8 ? 2 : 0;
  const lead = beat % 2 === 0 ? tune[beat / 2] : null;
  if (lead) {
    add('lead', lead.midi + up, lead.steps, 0.8);
    if (level >= 5) add('harmony', under(lead.midi, chord) + up, lead.steps, 0.5);
    if (level >= 8) add('sparkle', lead.midi + (lead.midi > 80 ? 0 : 12) + up, lead.steps, 0.45);
  }

  // Bass: two notes a bar, then a bounce, then a run.
  const fifth = chord[2]!;
  if (level < 2) {
    if (beat === 0 || beat === 8) add('bass', beat ? fifth : root, 5, 0.9);
  } else if (level < 4) {
    if (beat % 4 === 0) add('bass', root + (beat % 8 ? 12 : 0), 3, 0.9);
  } else if (beat % 2 === 0) add('bass', [root, root + 12, fifth, root + 12][(beat / 2) % 4]! + up, 2, 0.95);

  // Broken chords: every eighth from level 1, every sixteenth from level 6.
  if (level >= 1 && (level >= 6 || beat % 2 === 0)) {
    const turn = level >= 6 ? beat : beat / 2;
    add('sparkle', chord[turn % 3]! + (turn % 6 > 2 ? 36 : 24) + up, 1, 0.3);
  }

  // Drums arrive one at a time.
  const fill = bar % 4 === 3 && beat >= 12;
  if (level >= 6 ? beat % 4 === 0 : level >= 2 && (beat === 0 || beat === 8 || (level >= 4 && beat === 10))) add('kick', 36, 1, 1);
  if (level >= 9 && (beat === 6 || beat === 14)) add('kick', 36, 1, 0.8);
  if (level >= 2 && (beat === 4 || beat === 12 || (level >= 6 && fill))) add('snare', 38, 1, fill && beat > 12 ? 0.55 : 0.8);
  if (level >= 7 || (level >= 3 ? beat % 2 === 0 : beat % 4 === 2 && level >= 1)) add('hat', 42, 1, beat % 4 === 2 ? 0.7 : 0.4);
  return notes;
}
