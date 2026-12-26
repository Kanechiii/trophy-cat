import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES, layersAt, layersOf } from '../src/art/places';
import { BOSS_ENTRANCE, bossShadow, catSheet, markColour, sparks } from '../src/art/stages';
import { MOODS } from '../src/game/score';
import { SHELF_Y, WIDTH } from '../src/game/screen';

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

it('keeps the shadow for the boss, behind the shelf and off the arena\'s screens', () => {
  expect(bossShadow('room', 3)).toBeNull();
  expect(bossShadow('arena', 4)).toBeNull();
  for (const finale of [false, true]) {
    const { sheet, clip, x, y } = bossShadow('room', 4, finale)!;
    const { cell, clips } = read(sheet);
    expect(clips[clip].loop).toBe(true);
    expect(2 * x + cell[0]).toBe(WIDTH);
    expect(y + cell[1]).toBeGreaterThanOrEqual(SHELF_Y);
    expect(y + cell[1]).toBeLessThan(SHELF_Y + 12);
  }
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
