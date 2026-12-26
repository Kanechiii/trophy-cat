import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const folder = 'public/assets/sprites/';
const json = (name: string) => JSON.parse(readFileSync(`${folder}${name}.json`, 'utf8'));
const pngSize = (name: string) => {
  const file = readFileSync(`${folder}${name}.png`);
  return { w: file.readUInt32BE(16), h: file.readUInt32BE(20) };
};
const index = json('sheets') as { sheets: string[]; pictures: string[] };
const trophies = index.sheets.filter((name) => name.startsWith('trophy_'));

it('lists every sheet in the folder', () => {
  const files = readdirSync(folder).filter((f) => f.endsWith('.json') && f !== 'sheets.json').map((f) => f.slice(0, -5));
  expect([...index.sheets].sort()).toEqual(files.sort());
  for (const name of index.pictures) expect(existsSync(`${folder}${name}.png`)).toBe(true);
});

describe.each(index.sheets)('%s', (name) => {
  const sheet = json(name);
  it('matches its picture and has every frame its clips need', () => {
    expect(pngSize(name)).toEqual(sheet.meta.size);
    const frames = new Set(sheet.frames.map((f: { filename: string }) => f.filename));
    for (const [clip, { frames: count }] of Object.entries<{ frames: number }>(sheet.clips)) {
      for (let i = 0; i < count; i++) expect(frames.has(`${clip}_${i}`), `${clip}_${i}`).toBe(true);
    }
  });
});

it('gives every trophy the same clips and click area', () => {
  const [first, ...rest] = trophies.map(json);
  for (const sheet of rest) {
    expect(sheet.click_area).toEqual(first.click_area);
    expect(sheet.clips).toEqual(first.clips);
  }
});

it('has a clean sheet, four bandaged ones and four gauze ones for each trophy', () => {
  const clean = trophies.filter((name) => !/_(worn|gauze)\d$/.test(name));
  for (const name of clean) for (const wrap of ['worn', 'gauze']) for (const level of [1, 2, 3, 4]) expect(trophies).toContain(`${name}_${wrap}${level}`);
});
