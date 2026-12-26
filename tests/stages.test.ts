import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES, layersAt, layersOf } from '../src/art/places';
import { AURA, BOSS_ENTRANCE, aftershock, bossAura, catSheet, markColour, sparks } from '../src/art/stages';
import { MOODS } from '../src/game/score';

const read = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8'));
const index = read('sheets') as { sheets: string[]; pictures: string[] };
const size = (name: string) => {
  const file = readFileSync(`public/assets/sprites/${name}.png`);
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
};
const names = (place: (typeof PLACES)[number], mood: number) => {
  const { back, wall, side, shelf } = layersAt(place, mood);
  return [...back.map(({ name }) => name), wall, ...(side ? [side] : []), shelf];
};
const moods = MOODS.map((_, mood) => mood);

describe.each(PLACES)('%s', (place) => {
  it('starts as it always was', () => expect(layersAt(place, 0)).toEqual(layersOf(place)));

  it('has a picture of the same size for every mood', () => {
    const plain = names(place, 0);
    for (const mood of moods) {
      names(place, mood).forEach((name, i) => {
        expect(index.pictures).toContain(name);
        expect(size(name)).toEqual(size(plain[i]!));
      });
    }
    expect(new Set(moods.flatMap((mood) => names(place, mood))).size).toBe(plain.length * moods.length);
  });

  it('keeps its speeds, drifters and light', () => {
    const [plain, boss] = [layersAt(place, 0), layersAt(place, 4)];
    expect(boss.back.map(({ speed }) => speed)).toEqual(plain.back.map(({ speed }) => speed));
    expect(boss.drifters).toEqual(plain.drifters);
    expect(boss.light).toBe(plain.light);
  });
});

it.each(['cat_moods', 'cat_right', 'cat_left', 'cat_tricks'] as const)('%s: Boss Cat can do all the cat can', (sheet) => {
  expect(catSheet(sheet, 3)).toBe(sheet);
  const boss = catSheet(sheet, 4);
  for (const end of ['', '_eyes']) {
    const { cell, clips } = read(sheet + end);
    expect(read(boss + end)).toMatchObject({ cell, clips });
  }
});

it('shows the crown first in a clip that exists', () => expect(read('cat_moods_boss').clips).toHaveProperty(BOSS_ENTRANCE));

it('has an aura for everything Boss Cat does', () => {
  const { cell, clips, pivot_pixels_from_top_left: [x, y] } = read(AURA);
  expect(bossAura(BOSS_ENTRANCE)).toBe('rise');
  expect(clips.rise.loop).toBe(false);
  for (const clip of ['idle', 'reach_left', 'push_right', 'run_left', 'run_right']) for (const finale of [false, true]) expect(clips[bossAura(clip, finale)].loop).toBe(true);
  expect(bossAura('idle', true)).not.toBe(bossAura('idle'));
  // It reaches past the cat on every side but the shelf's.
  const cat = read('cat_right_boss');
  expect(cell[0]).toBeGreaterThan(cat.cell[0]);
  expect(y).toBeGreaterThan(cat.pivot_pixels_from_top_left[1]);
  expect(2 * x).toBe(cell[0]);
});

describe.each(PLACES)('%s in ruins', (place) => {
  const [boss, ruin] = [layersAt(place, 4), layersAt(place, 4, true)];

  it('breaks the wall and the desk, and nothing before the boss', () => {
    expect(ruin.wall).not.toBe(boss.wall);
    expect(ruin.shelf).not.toBe(boss.shelf);
    for (const [name, whole] of [[ruin.wall, boss.wall], [ruin.shelf, boss.shelf], ...ruin.back.map((b, i) => [b.name, boss.back[i]!.name])] as [string, string][]) {
      expect(index.pictures).toContain(name);
      expect(size(name)).toEqual(size(whole));
    }
    expect(layersAt(place, 0, true)).toEqual(layersOf(place));
  });

  it('has stones and dust', () => {
    const { sheet, first, then, width, behind } = aftershock(place);
    const { cell, clips } = read(sheet);
    expect(cell[0]).toBe(width);
    expect([clips[first].loop, clips[then].loop]).toEqual([false, true]);
    expect(behind).toBe(place === 'arena');
  });
});

it('lets the arena react', () => {
  const { crowd, people } = layersOf('arena');
  expect(Object.keys(read(crowd!.sheet).clips)).toEqual(['calm', 'cheer', 'gasp', 'tense', 'finale']);
  expect(Object.keys(read(people!.sheet).clips)).toEqual(['play', 'cheer', 'gasp', 'tense', 'finale']);
  expect(people!.y + read(people!.sheet).cell[1]).toBe(123);
});

it('keeps the sparks off the Cloud9 board', () => {
  expect(sparks('arena', 4)!.behind).toBe(true);
  expect(sparks('train', 4)!.behind).toBe(false);
});

it('sends up more sparks as it gets tougher', () => {
  expect([0, 1, 2].map((mood) => sparks('room', mood))).toEqual([null, null, null]);
  expect([sparks('room', 3), sparks('room', 4), sparks('room', 4, true)].map((s) => s!.clip)).toEqual(['few', 'many', 'finale']);
  for (const { sheet, clip } of [sparks('room', 3)!, sparks('room', 4)!, sparks('room', 4, true)!]) expect(read(sheet).clips[clip].loop).toBe(true);
});

it('makes the mark on the floor light once the floor is dark, but never in the demo', () => {
  expect(moods.map((mood) => markColour(mood, false) === null)).toEqual([true, true, false, false, false]);
  expect(moods.every((mood) => markColour(mood, true) === null)).toBe(true);
});
