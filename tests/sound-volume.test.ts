import { describe, expect, it } from 'vitest';
import { DEFAULT_VOLUMES, Volumes, gainFor } from '../src/sound/volume';

const memory = (text: string | null = null) => {
  const store = { text, getItem: () => store.text, setItem: (_: string, value: string) => { store.text = value; } };
  return store;
};

it('keeps the three volumes for the next time the page opens', () => {
  const store = memory();
  const first = new Volumes(store);
  expect(first.now).toEqual(DEFAULT_VOLUMES);
  first.set('music', 3);
  first.set('master', 10);
  expect(new Volumes(store).now).toEqual({ ...DEFAULT_VOLUMES, music: 3, master: 10 });
});

it('keeps every volume a whole number from 0 to 10', () => {
  const volumes = new Volumes(memory());
  volumes.set('effects', 14);
  expect(volumes.now.effects).toBe(10);
  volumes.set('effects', -2);
  expect(volumes.now.effects).toBe(0);
  volumes.set('effects', 4.4);
  expect(volumes.now.effects).toBe(4);
  volumes.set('effects', NaN);
  expect(volumes.now.effects).toBe(4);
});

describe('damaged or blocked storage', () => {
  it.each(['', '{', 'null', '7', '[]', '{"master":"loud","music":null}'])('ignores %j', (text) => {
    expect(new Volumes(memory(text)).now).toEqual(DEFAULT_VOLUMES);
  });
  it('keeps the good values and repairs the rest', () => {
    expect(new Volumes(memory('{"master":2,"music":99,"effects":"x"}')).now).toEqual({ master: 2, music: 10, effects: DEFAULT_VOLUMES.effects });
  });
  it('still works for this visit when the browser blocks saving', () => {
    const blocked = () => { throw new Error('blocked'); };
    const volumes = new Volumes({ getItem: blocked, setItem: blocked });
    volumes.set('master', 1);
    expect(volumes.now.master).toBe(1);
    expect(new Volumes(null).now).toEqual(DEFAULT_VOLUMES);
  });
});

it('is silent at 0, full at 10, and halfway sounds like about half', () => {
  expect(gainFor(0)).toBe(0);
  expect(gainFor(10)).toBe(1);
  expect(gainFor(5)).toBeCloseTo(0.25);
});
