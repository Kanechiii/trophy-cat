import { describe, expect, it } from 'vitest';
import { makeRandom } from '../src/game/tricks';
import { Crowd, type Cheer } from '../src/sound/crowd';

/** Plays a round of 60 seconds and lists when the crowd cheered. */
function round(crowd: Crowd, frame = 1 / 60): (Cheer & { at: number })[] {
  const cheers: (Cheer & { at: number })[] = [];
  const hear = (cheer: Cheer | null, at: number) => cheer && cheers.push({ ...cheer, at });
  hear(crowd.begin(), 0);
  for (let at = frame; at <= 60; at += frame) hear(crowd.at(at), at);
  return cheers;
}

it('greets each new game, then cheers at random moments with quiet in between', () => {
  const crowd = new Crowd(makeRandom(3));
  crowd.here = true;
  const cheers = round(crowd);
  expect(cheers[0]!.at).toBe(0);
  expect(cheers.length).toBeGreaterThanOrEqual(5);
  const gaps = cheers.slice(1).map((c, i) => c.at - cheers[i]!.at);
  for (const gap of gaps) {
    expect(gap).toBeGreaterThanOrEqual(6.9);
    expect(gap).toBeLessThanOrEqual(14.1);
  }
  expect(new Set(gaps.map((g) => g.toFixed(1))).size).toBeGreaterThan(2);
  expect(round(crowd).map((c) => c.at)).not.toEqual(cheers.map((c) => c.at));
});

it('cheers the same number of times on a slow computer', () => {
  const count = (frame: number) => {
    const crowd = new Crowd(makeRandom(8));
    crowd.here = true;
    return round(crowd, frame).length;
  };
  expect(count(1 / 20)).toBe(count(1 / 144));
});

it('never uses the same cheer twice in a row', () => {
  const crowd = new Crowd(makeRandom(1));
  crowd.here = true;
  const sounds = [...round(crowd), ...round(crowd), ...round(crowd)].map((c) => c.sound);
  sounds.slice(1).forEach((sound, i) => expect(sound).not.toBe(sounds[i]));
});

describe('an empty place', () => {
  it('has no crowd at all', () => {
    const crowd = new Crowd(makeRandom(3));
    expect(round(crowd)).toEqual([]);
    expect(crowd.end()).toBeNull();
  });
});

it('claps for everyone at the end', () => {
  const crowd = new Crowd(makeRandom(3));
  crowd.here = true;
  expect(crowd.end()).toMatchObject({ sound: 'applause' });
});

describe('a reaction', () => {
  const crowd = () => {
    const c = new Crowd(makeRandom(5));
    c.here = true;
    c.begin();
    return c;
  };
  const save = { kind: 'save', id: 1, points: 100, x: 0, y: 0, close: false, gold: false } as const;

  it('is a gasp for a drop and a cheer for every fifth save in a row', () => {
    expect(crowd().react([{ kind: 'drop', id: 1 }], { time: 10, streak: 0 })?.clip).toBe('gasp');
    expect(crowd().react([save], { time: 10, streak: 5 })?.clip).toBe('cheer');
    expect(crowd().react([save], { time: 10, streak: 4 })).toBeNull();
  });

  it('never comes from a fall or a trick, which would give them away', () => {
    for (const kind of ['fall', 'trick', 'bluff', 'false'] as const) expect(crowd().react([{ kind, id: 1, trick: 'push' } as never], { time: 10, streak: 5 })).toBeNull();
  });

  it('leaves time to calm down, except for a new mood and the finale', () => {
    const c = crowd();
    expect(c.react([{ kind: 'drop', id: 1 }], { time: 10, streak: 0 })).not.toBeNull();
    expect(c.react([{ kind: 'drop', id: 2 }], { time: 12, streak: 0 })).toBeNull();
    expect(c.react([{ kind: 'mood', mood: 2 }], { time: 12.1, streak: 0 })?.clip).toBe('cheer');
    expect(c.react([{ kind: 'finale' }], { time: 12.2, streak: 0 })?.clip).toBe('cheer');
    expect(c.react([{ kind: 'drop', id: 1 }], { time: 16, streak: 0 })?.clip).toBe('gasp');
  });

  it('puts off the next random cheer', () => {
    const c = crowd();
    c.react([{ kind: 'drop', id: 1 }], { time: 6.5, streak: 0 });
    for (let t = 6.5; t < 13.4; t += 0.1) expect(c.at(t)).toBeNull();
  });
});
