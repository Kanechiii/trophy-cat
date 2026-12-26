import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES, layersOf, lightOf, placeInAddress } from '../src/art/places';

const folder = 'public/assets/sprites/';
const json = (name: string) => JSON.parse(readFileSync(`${folder}${name}.json`, 'utf8'));
const index = json('sheets') as { sheets: string[]; pictures: string[] };
const size = (name: string) => {
  const file = readFileSync(`${folder}${name}.png`);
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
};

it('has six places and starts with the first room', () => {
  expect(PLACES).toEqual(['room', 'aquarium', 'rooftop', 'space', 'train', 'arena']);
});

describe.each(PLACES)('%s', (id) => {
  const place = layersOf(id);

  it('has every picture, at the size the game expects', () => {
    for (const name of [...place.back.map((b) => b.name), place.wall, ...(place.side ? [place.side] : [])]) {
      expect(index.pictures).toContain(name);
      expect(size(name)).toEqual([480, 270]);
    }
    expect(index.pictures).toContain(place.shelf);
    expect(size(place.shelf)).toEqual([440, 36]);
  });

  it('has every clip it plays', () => {
    const loops = [...place.drifters, place.top, ...(place.people ? [place.people] : [])];
    if (place.crowd) loops.push({ ...place.crowd, clip: 'calm', pace: 1 }, { ...place.crowd, clip: 'cheer', pace: 1 });
    for (const { sheet, clip } of loops) {
      expect(index.sheets).toContain(sheet);
      expect(json(sheet).clips[clip], `${sheet}/${clip}`).toBeDefined();
    }
  });

  it('only tints the cat and trophies a little', () => {
    for (const shift of [16, 8, 0]) expect((lightOf(id) >> shift) & 255).toBeGreaterThanOrEqual(0xe0);
  });
});

it('opens the place in the address, and the first room for anything else', () => {
  expect(placeInAddress('?place=train')).toBe('train');
  expect(placeInAddress('')).toBe('room');
  expect(placeInAddress('?place=toString')).toBe('room');
});
