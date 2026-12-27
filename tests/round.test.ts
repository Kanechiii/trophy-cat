import { describe, expect, it } from 'vitest';
import { ROUND, Round, type RoundEvent } from '../src/game/round';
import { FINALE_AT, LONGEST, PACE, moodBy } from '../src/game/pace';
import { SLOTS, TROPHY_Y } from '../src/game/screen';
import { EARLY_COST, GLASS_COST, MOODS } from '../src/game/score';
import { OPENING } from '../src/game/tricks';

const FRAME = 1 / 60;
type Play = (round: Round) => RoundEvent[] | void;

/** Plays a whole round and returns every event. */
function play(round: Round, each: Play = () => {}, frame = FRAME): RoundEvent[] {
  const events: RoundEvent[] = [];
  for (let i = 0; i < 100_000 && !round.state.over; i++) events.push(...round.step(frame), ...(each(round) ?? []));
  expect(round.state.over).toBe(true);
  return events;
}

/** Saves every trophy a fixed time after it starts to fall. */
const saver = (reaction: number): Play => (round) => {
  const t = round.state.trophies.find((x) => x.phase === 'falling' && x.time >= reaction);
  return t && round.click(t.x, t.y);
};
const count = (events: RoundEvent[], kind: RoundEvent['kind']) => events.filter((e) => e.kind === kind).length;

/** Runs until something happens, with a limit. */
function until(round: Round, done: () => boolean, each: Play = () => {}) {
  for (let i = 0; i < 10_000 && !done(); i++) { round.step(FRAME); each(round); }
  expect(done()).toBe(true);
}
const falling = (round: Round) => round.state.trophies.find((t) => t.phase === 'falling');
const standing = (round: Round) => round.state.trophies.find((t) => t.phase === 'standing')!;

describe('time', () => {
  it('ends at 2:00 without a click, once', () => {
    const round = new Round(1);
    const events = play(round);
    expect(round.state.time).toBeCloseTo(120);
    expect(count(events, 'end')).toBe(1);
    expect(round.state).toMatchObject({ left: 0, score: 0, saved: 0, mood: 4 });
    expect(round.step(FRAME)).toEqual([]);
    expect(round.click(SLOTS[0]!, TROPHY_Y)).toEqual([]);
  });

  it('moves by 0.05 seconds at most, so a hidden tab drops nothing at once', () => {
    const round = new Round(1);
    round.step(10);
    expect(round.state.time).toBeCloseTo(0.05);
  });

  it('ignores time that is zero, negative or not a number', () => {
    const round = new Round(1);
    for (const bad of [0, -1, NaN]) expect(round.step(bad)).toEqual([]);
    expect(round.state.time).toBe(0);
  });

  it('gives the same round for the same seed and clicks', () => {
    const run = (seed: number) => play(new Round(seed), saver(0.3));
    expect(run(5)).toEqual(run(5));
    expect(run(5)).not.toEqual(run(6));
  });

  it('plays the same tricks at 30 and 144 frames a second', () => {
    const tricks = (frame: number) => play(new Round(9), undefined, frame).flatMap((e) => (e.kind === 'trick' ? [e.trick] : []));
    const [slow, fast] = [tricks(1 / 30), tricks(1 / 144)];
    expect(slow.slice(0, 8)).toEqual(fast.slice(0, 8));
    expect(Math.abs(slow.length - fast.length)).toBeLessThanOrEqual(1);
  });
});

describe('moods', () => {
  it('only pushes while Curious', () => {
    const events = play(new Round(3));
    const tricks = events.slice(0, events.findIndex((e) => e.kind === 'mood')).flatMap((e) => (e.kind === 'trick' ? [e.trick] : []));
    expect(tricks.length).toBeGreaterThan(3);
    expect(new Set(tricks)).toEqual(new Set(['push']));
  });

  it('all come to a player who never clicks, on time and in order', () => {
    const round = new Round(3);
    const at: number[] = [];
    let mood = 0;
    play(round, ({ state }) => { if (state.mood > mood) { mood = state.mood; at.push(state.time); } });
    expect(at).toHaveLength(4);
    at.forEach((time, i) => expect(Math.abs(time - moodBy(i + 1))).toBeLessThan(0.05));
  });

  it('come sooner to a player who saves everything', () => {
    const times = Array.from({ length: 25 }, (_, seed) => {
      const round = new Round(seed);
      until(round, () => round.state.mood === 4, saver(0.2));
      return round.state.time;
    }).sort((a, b) => a - b);
    // The one in the middle, because luck decides a single round.
    expect(times[12]).toBeLessThan(moodBy(4) - 5);
  });

  it('show what is new in each of them', () => {
    for (let seed = 1; seed <= 20; seed++) {
      let mood = 0;
      const seen = MOODS.map(() => new Set<string>());
      for (const e of play(new Round(seed))) {
        if (e.kind === 'mood') mood = e.mood;
        if (e.kind === 'trick') seen[mood]!.add(e.trick);
      }
      OPENING.forEach((tricks, i) => tricks.filter((trick) => trick !== 'gift').forEach((trick) => expect(seen[i]!.has(trick), `seed ${seed}, ${MOODS[i]!.name}: ${trick}`).toBe(true)));
    }
  });

  it('end in one finale of the last seconds', () => {
    const round = new Round(5);
    until(round, () => round.state.finale);
    expect(round.state.time).toBeCloseTo(FINALE_AT, 1);
    expect(round.state).toMatchObject({ mood: 4, heat: 1 });
    const rest = play(round);
    expect(count(rest, 'finale')).toBe(0);
    expect(rest.some((e) => e.kind === 'trick' && ['clock', 'nap', 'gift'].includes(e.trick))).toBe(false);
  });

  it('meets every mood in order and never adds time for points', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const round = new Round(seed);
      const moods = play(round, saver(0.2)).flatMap((e) => (e.kind === 'mood' ? [e.mood] : []));
      expect(moods).toEqual([1, 2, 3, 4]);
      expect(round.state.time).toBeCloseTo(PACE.seconds);
    }
  });
});

describe('trophies', () => {
  it('a save scores, builds the streak and puts the trophy back', () => {
    const round = new Round(2);
    until(round, () => !!falling(round));
    const t = falling(round)!;
    round.step(0.05);
    expect(round.click(t.x, t.y)).toMatchObject([{ kind: 'save', id: t.id }]);
    expect(round.state).toMatchObject({ streak: 1, saved: 1 });
    expect(round.state.score).toBeGreaterThan(130);
    expect(round.state.reactions[0]).toBeCloseTo(0.05, 1);
    until(round, () => t.phase === 'standing');
    expect(t).toMatchObject({ y: TROPHY_Y, drops: 0, saves: 1 });
  });

  it('a drop ends the streak, counts once and comes back', () => {
    const round = new Round(2);
    until(round, () => round.state.saved === 2, saver(0.2));
    expect(round.state.streak).toBe(2);
    until(round, () => round.state.dropped === 1);
    expect(round.state.streak).toBe(0);
    const t = round.state.trophies.find((x) => x.drops === 1)!;
    expect(t.phase).toBe('broken');
    until(round, () => t.phase === 'standing');
    expect(t.y).toBe(TROPHY_Y);
  });
});

describe('false clicks', () => {
  it('cost points and end the streak after 0.10 seconds', () => {
    const round = new Round(2);
    until(round, () => round.state.saved === 1, saver(0.2));
    until(round, () => !falling(round) && round.state.cat.clip === 'idle');
    const { score } = round.state;
    const t = standing(round);
    expect(round.click(t.x, t.y)).toEqual([]);
    round.click(t.x, t.y);
    expect(round.state.streak).toBe(1);
    const events = [0, 1, 2].flatMap(() => round.step(0.05));
    expect(events.filter((e) => e.kind === 'false')).toEqual([{ kind: 'false', id: t.id, cost: EARLY_COST }]);
    expect(round.state).toMatchObject({ score: score - EARLY_COST, streak: 0, falseClicks: 1 });
  });

  it('can bring the score below zero, but cost only once in half a second', () => {
    const round = new Round(1);
    for (let i = 0; i < 5; i++) {
      round.click(standing(round).x, TROPHY_Y);
      for (let k = 0; k < 3; k++) round.step(0.05);
    }
    // Five early clicks in 0.75 seconds. The first and the last one cost points.
    expect(round.state).toMatchObject({ falseClicks: 5, score: -2 * EARLY_COST, mood: 0 });
  });

  it('forgive a click just before the fall', () => {
    const probe = new Round(2);
    until(probe, () => !!falling(probe));
    const { id, x, y } = falling(probe)!;
    const round = new Round(2);
    until(round, () => round.state.time > probe.state.time - 0.06);
    expect(round.state.trophies[id]!.phase).toBe('standing');
    round.click(x, y);
    for (let i = 0; i < 20; i++) round.step(FRAME);
    expect(round.state.falseClicks).toBe(0);
    expect(round.state.trophies[id]!.phase).toBe('falling');
  });

  it('ignore a click that is not a number', () => {
    expect(new Round(1).click(NaN, 5)).toEqual([]);
  });
});

describe('the toy mouse and the clock', () => {
  it('are caught with a click, and a landed clock hides for 5 seconds', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const round = new Round(seed);
      let landedAt = -1;
      const events = play(round, (r) => {
        const { mouse, clock, time } = r.state;
        if (clock.phase === 'gone' && landedAt < 0) landedAt = time;
        if (clock.phase !== 'gone' && landedAt >= 0) { expect(time - landedAt).toBeCloseTo(ROUND.clockHiddenSeconds, 1); landedAt = -1; seen.add('hidden'); }
        if (mouse && mouse.time > 0.3) return r.click(mouse.x, mouse.y);
        if (seed % 2 && clock.phase === 'falling' && clock.time > 0.5) return r.click(clock.x, clock.y);
        return saver(0.25)(r);
      });
      for (const e of events) {
        if (e.kind === 'bonus') { seen.add('mouse'); expect(e.points % 150).toBe(0); }
        if (e.kind === 'time') seen.add('clock');
      }
    }
    expect([...seen].sort()).toEqual(['clock', 'hidden', 'mouse']);
  });
});

describe('time from the clock', () => {
  const clocks: Play = (r) => (r.state.clock.phase === 'falling' && r.state.clock.time > 0.5 ? r.click(r.state.clock.x, r.state.clock.y) : undefined);

  it('adds 30 seconds for all of them, whatever the player does with the trophies, and leaves one finale of the same length', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const round = new Round(seed);
      const finales: number[] = [];
      const score = { before: 0 };
      const events = play(round, (r) => {
        score.before = r.state.score;
        const caught = clocks(r);
        if (caught?.length) expect(r.state.score).toBe(score.before);
        if (r.state.finale && !finales.length) finales.push(r.state.left);
        return caught ?? (seed % 2 ? saver(0.25)(r) : undefined);
      });
      expect(count(events, 'time')).toBe(7);
      expect(round.state.added).toBe(30);
      expect(round.state.time).toBeCloseTo(LONGEST);
      expect(count(events, 'finale')).toBe(1);
      expect(finales[0]).toBeCloseTo(PACE.finaleSeconds, 0);
    }
  });

  it('can be won with the arrow keys from the middle and one place beside it', () => {
    for (const slot of [2, 3, 4]) {
      const round = new Round(1);
      until(round, () => round.state.clock.phase === 'falling' && !falling(round));
      expect(count(round.grab(slot), 'time')).toBe(1);
      expect(round.state.added).toBe(3);
    }
  });
});

describe('the drinking glass', () => {
  const withGlass = (seed = 1) => {
    const round = new Round(seed);
    until(round, () => !!round.state.glass && round.state.glass.time > 0.4 && round.state.clock.phase === 'ticking' && !falling(round));
    return round;
  };

  it('costs points for a click right on it, once', () => {
    const round = withGlass();
    const { score, mood, glass, streak } = round.state;
    const { x, y } = glass!;
    expect(round.click(x, y)).toEqual([{ kind: 'glassHit', cost: GLASS_COST * MOODS[mood]!.points, x, y }]);
    expect(round.state).toMatchObject({ glass: null, score: score - GLASS_COST * MOODS[mood]!.points, streak });
    expect(round.click(x, y)).toEqual([]);
  });

  it('costs nothing when it is left alone or a click is just beside it', () => {
    const round = withGlass();
    const { score } = round.state;
    expect(count(round.click(round.state.glass!.x, round.state.glass!.y + 21), 'glassHit')).toBe(0);
    let landed = 0;
    until(round, () => landed > 0 || !round.state.glass, () => { landed += count(round.step(FRAME), 'glassLanded'); });
    expect(round.state.score).toBe(score);
  });

  it('never gets in the way of a falling trophy', () => {
    const round = new Round(1);
    until(round, () => !!falling(round));
    const { x, y } = falling(round)!;
    round.state.glass = { x, y, time: 0.1 };
    const events = round.click(x, y);
    expect(count(events, 'save')).toBe(1);
    expect(count(events, 'glassHit')).toBe(0);
  });

  it('costs the arrow keys the same, but only right in front of it', () => {
    const round = withGlass();
    const near = SLOTS.findIndex((x) => Math.abs(x - round.state.glass!.x) <= 29);
    const far = near < 3 ? 6 : 0;
    expect(count(round.grab(far), 'glassHit')).toBe(0);
    expect(count(round.grab(near), 'glassHit')).toBe(1);
  });
});

describe('wild clicking', () => {
  it('never breaks a round', () => {
    for (let seed = 1; seed <= 100; seed++) {
      let i = seed;
      const round = new Round(seed);
      play(round, (r) => {
        i = (i * 16807) % 2147483647;
        const { cat, score, left, trophies } = r.state;
        // One plain check a step. Four expect() calls a step took seconds over 100 rounds.
        const fine = Number.isFinite(cat.x + score + left) && cat.x >= SLOTS[0]! && cat.x <= SLOTS[6]! && trophies.length === 7;
        if (!fine) expect.fail(`seed ${seed} broke: cat at ${cat.x}, score ${score}, ${left} left, ${trophies.length} trophies`);
        const t = trophies[i % 7]!;
        return r.click(i % 3 ? i % 480 : t.x, i % 3 ? i % 270 : t.y);
      }, seed % 2 ? 1 / 30 : 0.05);
      expect(round.state.time).toBeLessThanOrEqual(LONGEST + 0.001);
    }
  });
});

describe('the arrow keys', () => {
  const nextFall = (seed = 1) => {
    const round = new Round(seed);
    until(round, () => !!falling(round));
    until(round, () => falling(round)!.time > 0.3);
    return { round, id: falling(round)!.id };
  };

  it('save a falling trophy from its own place and from the one beside it, and no further', () => {
    for (let away = 0; away <= 6; away++) for (const side of [-1, 1]) {
      const { round, id } = nextFall();
      if (id + side * away < 0 || id + side * away > 6) continue;
      expect(count(round.grab(id + side * away), 'save')).toBe(away <= 1 ? 1 : 0);
    }
  });

  it('do the same as a click on a trophy that stands, so guessing costs the streak', () => {
    const round = new Round(1);
    round.step(FRAME);
    expect(round.grab(0)).toEqual([]);
    for (let i = 0; i < 12; i++) round.step(FRAME);
    expect(round.state.falseClicks).toBe(1);
  });

  it('do nothing for a place that is not there', () => {
    for (const slot of [-1, 7, NaN, 0.5]) expect(new Round(1).grab(slot)).toEqual([]);
  });

  it('catch the toy mouse and the clock, and never break a round', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      let i = seed;
      for (const e of play(new Round(seed), (r) => {
        i = (i * 16807) % 2147483647;
        return i % 20 ? undefined : r.grab(i % 7);
      })) if (e.kind === 'bonus' || e.kind === 'time') seen.add(e.kind);
    }
    expect([...seen].sort()).toEqual(['bonus', 'time']);
  });
});
