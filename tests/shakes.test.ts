import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Round, type RoundEvent } from '../src/game/round';
import { SLOTS, TROPHY_Y } from '../src/game/screen';
import { EARLY_COST, MOODS } from '../src/game/score';
import { STOMP, makeRandom, nextTrick, planTrick, type Beat, type Cue, type Shelf } from '../src/game/tricks';

const FRAME = 1 / 60;
const full: Shelf = { catX: SLOTS[3]!, standing: Array(7).fill(true), mood: 2, first: false };
const cues = (beats: Beat[]) => beats.flatMap((b) => b.cues ?? []);
/** Every cue with its time from the start of the trick. */
const timed = (beats: Beat[]) => {
  let from = 0;
  return beats.flatMap((b) => {
    const list = (b.cues ?? []).map((cue) => ({ ...cue, at: from + cue.at }) as Cue);
    from += b.seconds;
    return list;
  });
};
const falls = (list: Cue[]) => list.flatMap((c) => (c.kind === 'fall' ? [c] : []));
const shakes = (list: Cue[]) => list.flatMap((c) => (c.kind === 'shake' ? [c] : []));
const seeds = Array.from({ length: 300 }, (_, seed) => seed);

describe('a trophy that only shakes', () => {
  it('stands beside the target of the cat, at least two places away, and never falls while Cheeky', () => {
    for (const seed of seeds) {
      const list = cues(planTrick('shake', { ...full, mood: 1 }, makeRandom(seed)));
      const other = shakes(list).at(-1)!.slot;
      expect(falls(list).length).toBeLessThanOrEqual(1);
      for (const { slot } of falls(list)) expect(Math.abs(slot - other)).toBeGreaterThanOrEqual(2);
    }
  });

  it('may really fall from Scheming on, at the same moment as the target', () => {
    for (const mood of [2, 3, 4]) {
      const ends = seeds.map((seed) => falls(timed(planTrick('shake', { ...full, mood }, makeRandom(seed)))));
      expect(new Set(ends.map((e) => e.length))).toEqual(new Set([0, 1, 2]));
      for (const pair of ends.filter((e) => e.length === 2)) {
        expect(pair[0]!.at).toBe(pair[1]!.at);
        expect(pair[0]!.slot).not.toBe(pair[1]!.slot);
      }
    }
  });

  it('is sometimes one the cat walks past, in every mood, but not before the very first push', () => {
    for (const mood of [0, 1, 2, 3, 4]) {
      const some = seeds.filter((seed) => shakes(cues(planTrick('push', { ...full, mood }, makeRandom(seed)))).length);
      expect(some.length).toBeGreaterThan(50);
      expect(some.length).toBeLessThan(290);
    }
    for (const seed of seeds) expect(shakes(cues(planTrick('push', { ...full, mood: 0, first: true }, makeRandom(seed))))).toEqual([]);
  });

  it('is one of those the cat runs past in Zoomies, while others fall', () => {
    for (const seed of seeds) {
      const list = cues(planTrick('zoomies', { ...full, mood: 3 }, makeRandom(seed)));
      const down = falls(list).map((c) => c.slot);
      expect(shakes(list).length).toBeGreaterThan(0);
      for (const { slot } of shakes(list)) expect(down).not.toContain(slot);
    }
  });

  it('stays where it is, and a click on it costs as much as any early click', () => {
    const round = new Round(4);
    for (let i = 0; i < 9000 && !round.state.trophies.some((t) => t.shake > 0.3); i++) round.step(FRAME);
    const t = round.state.trophies.find((x) => x.shake > 0.3)!;
    expect(t).toMatchObject({ phase: 'standing', y: TROPHY_Y });
    round.click(t.x, t.y);
    const events: RoundEvent[] = [];
    for (let i = 0; i < 9; i++) events.push(...round.step(FRAME));
    expect(events).toContainEqual({ kind: 'false', id: t.id, cost: EARLY_COST * MOODS[round.state.mood]!.points });
    for (let i = 0; i < 60; i++) round.step(FRAME);
    expect(t.shake).toBe(0);
  });
});

describe('the stomp', () => {
  it('shakes everything with one paw, then drops two or three at once with the other', () => {
    const counts = new Set<number>();
    for (const seed of seeds) {
      const list = timed(planTrick('stomp', { ...full, mood: 4 }, makeRandom(seed)));
      expect(list.flatMap((c) => (c.kind === 'stomp' ? [c.at] : []))).toEqual([STOMP.first, STOMP.second]);
      expect(new Set(shakes(list).map((c) => c.slot)).size).toBe(7);
      const down = falls(list);
      expect(new Set(down.map((c) => c.slot)).size).toBe(down.length);
      for (const c of down) expect(c.at).toBe(STOMP.second);
      counts.add(down.length);
    }
    expect(counts).toEqual(new Set([2, 3]));
  });

  it('becomes a push when fewer than two trophies stand', () => {
    const list = cues(planTrick('stomp', { ...full, mood: 4, standing: [true, false, false, false, false, false, false] }, makeRandom(1)));
    expect(list.some((c) => c.kind === 'stomp')).toBe(false);
    expect(falls(list)).toHaveLength(1);
  });

  it('belongs to Boss Cat and the finale alone, and both of them open with it, unless it just came', () => {
    const random = makeRandom(2);
    for (const mood of [0, 1, 2, 3]) for (let i = 0; i < 300; i++) expect(nextTrick(mood, null, random)).not.toBe('stomp');
    for (let seed = 1; seed <= 30; seed++) {
      const round = new Round(seed);
      const after: Record<string, string> = {};
      let news = '';
      let last = '';
      while (!round.state.over) for (const e of round.step(FRAME)) {
        if (e.kind === 'mood') news = String(e.mood);
        else if (e.kind === 'finale') news = 'finale';
        else if (e.kind === 'trick' && !['clock', 'golden'].includes(e.trick) && news) { after[news] ??= last === 'stomp' ? 'stomp' : e.trick; news = ''; }
        if (e.kind === 'trick') last = e.trick;
      }
      expect(after).toMatchObject({ 4: 'stomp', finale: 'stomp' });
    }
  });

  it('gives a little more time for each trophy that falls with another one', () => {
    const times = new Map<number, number>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = new Round(seed, 4);
      while (!round.state.over) {
        const down = round.step(FRAME).filter((e) => e.kind === 'fall').map((e) => round.state.trophies[(e as { id: number }).id]!);
        if (round.state.time > 20 || !down.length || round.state.cat.clip !== 'stomp') continue;
        const start = round.state.time;
        while (down[0]!.phase === 'falling') round.step(FRAME);
        times.set(down.length, Math.max(times.get(down.length) ?? 0, round.state.time - start));
        for (const t of down) expect(t.phase).toBe('broken');
      }
    }
    expect(times.get(2)).toBeGreaterThan(0.95);
    expect(times.get(3)).toBeGreaterThan(times.get(2)!);
  });

  it('can be saved whole by a quick hand', () => {
    let whole = 0;
    let all = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const round = new Round(seed);
      let next = 0;
      let group: number[] = [];
      while (!round.state.over) {
        const events = round.step(FRAME);
        const { state } = round;
        if (state.cat.clip === 'stomp') {
          const down = events.flatMap((e) => (e.kind === 'fall' ? [e.id] : []));
          if (down.length) { group = down; all++; next = state.time + 0.35; }
        }
        // 0.35 seconds to see it, then 0.22 for each flick to the next one.
        if (state.time < next) continue;
        const t = state.trophies.find((x) => x.phase === 'falling' && x.time > 0.3);
        if (!t) continue;
        round.click(t.x, t.y);
        next = state.time + 0.22;
        group = group.filter((id) => id !== t.id);
        if (!group.length) { whole++; group = [-1]; }
      }
    }
    expect(whole / all).toBeGreaterThan(0.8);
  });

  it('matches the art', () => {
    const { clips, fps } = JSON.parse(readFileSync('public/assets/sprites/cat_moods.json', 'utf8'));
    expect(clips.stomp.frames / fps).toBeCloseTo(STOMP.seconds);
    expect(clips.stomp.events.first_paw / fps).toBeCloseTo(STOMP.first);
    expect(clips.stomp.events.second_paw / fps).toBeCloseTo(STOMP.second);
  });
});
