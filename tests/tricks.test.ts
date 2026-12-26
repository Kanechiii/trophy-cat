import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SLOTS } from '../src/game/screen';
import { LEAVES, LENGTH, makeRandom, nextTrick, planTrick, type Shelf, type Trick } from '../src/game/tricks';

const ALL: Trick[] = ['push', 'tap', 'stare', 'double', 'tail', 'nap', 'gift', 'clock', 'zoomies'];
const full: Shelf = { catX: SLOTS[3]!, standing: Array(7).fill(true), gold: null, mood: 2, first: false };
const falls = (beats: ReturnType<typeof planTrick>) => beats.flatMap((b) => b.cues ?? []).flatMap((c) => (c.kind === 'fall' ? [c.slot] : []));
const art = (sheet: string) => JSON.parse(readFileSync(`public/assets/sprites/${sheet}.json`, 'utf8'));

describe('makeRandom', () => {
  it('repeats for the same seed and stays from 0 up to 1', () => {
    const [a, b, other] = [makeRandom(7), makeRandom(7), makeRandom(8)];
    const list = Array.from({ length: 1000 }, a);
    expect(Array.from({ length: 1000 }, b)).toEqual(list);
    expect(Array.from({ length: 1000 }, other)).not.toEqual(list);
    expect(Math.min(...list)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...list)).toBeLessThan(1);
  });
});

describe('nextTrick', () => {
  it('only pushes when Curious', () => {
    const random = makeRandom(1);
    for (let i = 0; i < 200; i++) expect(nextTrick(0, 'push', random)).toBe('push');
  });

  it('repeats nothing but a push', () => {
    const random = makeRandom(2);
    for (let mood = 1; mood < 5; mood++) {
      let last: Trick | null = null;
      for (let i = 0; i < 500; i++) {
        const trick: Trick = nextTrick(mood, last, random);
        if (trick !== 'push') expect(trick).not.toBe(last);
        last = trick;
      }
    }
  });

  it('reaches every trick by the last moods', () => {
    const random = makeRandom(3);
    const seen = new Set([1, 2, 3, 4].flatMap((mood) => Array.from({ length: 300 }, () => nextTrick(mood, null, random))));
    expect([...seen].sort()).toEqual([...ALL].sort());
  });
});

describe('planTrick', () => {
  it('never moves the cat off the shelf and never drops an empty slot', () => {
    const random = makeRandom(4);
    for (let i = 0; i < 5000; i++) {
      const standing = SLOTS.map(() => random() < 0.5);
      const shelf: Shelf = { catX: SLOTS[Math.floor(random() * 7)]!, standing, gold: 2, mood: Math.floor(random() * 5), first: false };
      const beats = planTrick(ALL[i % ALL.length]!, shelf, random);
      expect(beats.length).toBeGreaterThan(0);
      for (const beat of beats) {
        expect(beat.seconds).toBeGreaterThan(0);
        if (beat.to !== undefined) expect(SLOTS).toContain(beat.to);
        for (const cue of beat.cues ?? []) expect(cue.at).toBeLessThanOrEqual(beat.seconds);
      }
      for (const slot of falls(beats)) expect(standing[slot]).toBe(true);
    }
  });

  it('waits when nothing is standing', () => {
    const beats = planTrick('push', { ...full, standing: Array(7).fill(false) }, makeRandom(1));
    expect(beats.map((b) => b.clip)).toEqual(['idle']);
  });

  it('drops one for a push, two for a double, none for a tap and up to three for zoomies', () => {
    for (let seed = 0; seed < 100; seed++) {
      expect(falls(planTrick('push', full, makeRandom(seed)))).toHaveLength(1);
      expect(new Set(falls(planTrick('double', full, makeRandom(seed)))).size).toBe(2);
      expect(falls(planTrick('tap', full, makeRandom(seed)))).toHaveLength(0);
      const zoomies = falls(planTrick('zoomies', full, makeRandom(seed)));
      expect(new Set(zoomies).size).toBe(3);
    }
  });

  it('holds the first push longer', () => {
    const hold = (first: boolean) => planTrick('push', { ...full, mood: 0, first }, makeRandom(5)).find((b) => b.clip.startsWith('hold'))!.seconds;
    expect(hold(true)).toBeGreaterThan(hold(false) * 2);
  });
});

describe('timing in the art', () => {
  it('matches when trophies leave the shelf and how long clips last', () => {
    const [right, tricks, moods] = [art('cat_right'), art('cat_tricks'), art('cat_moods')];
    const seconds = (sheet: any, clip: string) => sheet.clips[clip].frames / sheet.fps;
    const leaves = (sheet: any, clip: string) => sheet.clips[clip].events.trophy_leaves_shelf / sheet.fps;
    expect(leaves(right, 'push_right')).toBeCloseTo(LEAVES.push);
    expect(leaves(tricks, 'tail_right')).toBeCloseTo(LEAVES.tail);
    expect(leaves(tricks, 'nap_push_right')).toBeCloseTo(LEAVES.nap_push);
    expect(seconds(right, 'reach_right')).toBeCloseTo(LENGTH.reach);
    expect(seconds(right, 'fake_right')).toBeCloseTo(LENGTH.fake);
    expect(seconds(moods, 'doze_off')).toBeCloseTo(LENGTH.doze_off);
    expect(seconds(moods, 'arrive')).toBeCloseTo(LENGTH.arrive);
    expect(seconds(moods, 'boss_rise')).toBeCloseTo(LENGTH.boss_rise);
  });
});
