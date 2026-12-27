import { describe, expect, it } from 'vitest';
import { DECOYS, DECOY_KINDS, decoyPath, decoysFor, nextDecoy, type DecoyKind } from '../src/game/decoys';
import { flight, landings } from '../src/game/aftermath';
import { LONGEST } from '../src/game/pace';
import { Round, type RoundEvent } from '../src/game/round';
import { FLOOR_Y, SHELF_Y, WIDTH } from '../src/game/screen';
import { MOODS } from '../src/game/score';

const FRAME = 1 / 60;
const makeRandom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
/** Runs until something is in the air that no trophy is close to. */
function untilDecoy(round: Round, kind?: DecoyKind) {
  for (let i = 0; i < 20_000 && !round.state.over; i++) {
    round.step(FRAME);
    const { decoy, trophies, mouse, clock } = round.state;
    const near = (thing: { x: number; y: number } | null) => !!thing && Math.hypot(thing.x - decoy!.x, thing.y - decoy!.y) < 80;
    if (decoy && (!kind || decoy.kind === kind) && !trophies.some((t) => t.phase === 'falling' && near(t)) && !near(mouse) && !near(clock)) return decoy;
  }
  return null;
}

describe('which distraction falls', () => {
  it('brings them in slowly: none, yarn, then glass, cactus and fishbowl, papers, and the trickiest two with Boss Cat', () => {
    expect([0, 1, 2, 3, 4].map((mood) => decoysFor(mood).length)).toEqual([0, 1, 4, 5, 7]);
    expect(decoysFor(1)).toEqual(['yarn']);
    expect(decoysFor(3)).not.toContain('alarm');
    expect(decoysFor(3)).not.toContain('cardboard');
  });

  it('shows new ones first, and never the same one twice in a row once there is a choice', () => {
    for (let seed = 1; seed < 40; seed++) {
      const random = makeRandom(seed);
      const seen: DecoyKind[] = [];
      for (let i = 0; i < 3; i++) seen.push(nextDecoy(2, seen, random)!);
      expect(new Set(seen).size).toBe(3);
      expect(seen).not.toContain('yarn');
      for (let i = 0; i < 40; i++) {
        const next = nextDecoy(4, seen, random)!;
        expect(next).not.toBe(seen.at(-1));
        seen.push(next);
      }
      expect(new Set(seen).size).toBe(DECOY_KINDS.length);
    }
    expect(nextDecoy(0, [], Math.random)).toBeNull();
    expect(nextDecoy(1, ['yarn'], Math.random)).toBe('yarn');
  });

  it('costs least for the yarn', () => {
    for (const kind of DECOY_KINDS) if (kind !== 'yarn') expect(DECOYS[kind].cost).toBeGreaterThan(DECOYS.yarn.cost);
  });
});

describe('how a distraction falls', () => {
  it.each(DECOY_KINDS)('%s starts on the shelf, ends on the floor and stays beside its place', (kind) => {
    expect(decoyPath(kind, 0)).toMatchObject({ x: 0, up: 0, down: 0 });
    expect(decoyPath(kind, 1).down).toBeCloseTo(1);
    let down = 0;
    for (let share = 0; share <= 1; share += 0.01) {
      const at = decoyPath(kind, share);
      expect(at.down).toBeGreaterThanOrEqual(down);
      expect(Math.abs(at.x)).toBeLessThanOrEqual(24);
      down = at.down;
    }
  });

  it('bounces the yarn twice on the shelf, lower the second time, before it falls', () => {
    const height = (share: number) => decoyPath('yarn', share).up;
    expect(height(0.165)).toBeCloseTo(34);
    expect(height(0.33)).toBeCloseTo(0);
    expect(height(0.43)).toBeCloseTo(15);
    expect(decoyPath('yarn', 0.52).down).toBe(0);
    expect(decoyPath('yarn', 0.6).down).toBeGreaterThan(0);
  });

  it('lets the papers glide, and hang for a moment at the end of each swing', () => {
    const speed = (share: number) => decoyPath('papers', share + 0.01).down - decoyPath('papers', share - 0.01).down;
    expect(speed(1 / 3)).toBeGreaterThan(speed(1 / 6) * 4);
    expect(decoyPath('papers', 1 / 6).x).toBeCloseTo(24);
    expect(decoyPath('papers', 1 / 2).x).toBeCloseTo(-24);
  });
});

describe('after a click or a landing', () => {
  it('water needs as long to the floor as anything that falls', () => {
    expect(flight(FLOOR_Y)).toBe(0);
    expect(flight(SHELF_Y)).toBeGreaterThan(0.4);
    expect(flight(SHELF_Y)).toBeLessThan(0.6);
    expect(flight(SHELF_Y, 100)).toBeGreaterThan(flight(SHELF_Y));
  });

  it('the ball and the toy fish bounce four times, sooner each time, and are done in three seconds', () => {
    for (const kind of ['yarn', 'fishbowl'] as const) for (const y of [SHELF_Y - 40, FLOOR_Y]) {
      const times = landings(kind, y);
      expect(times).toHaveLength(4);
      const gaps = times.slice(1).map((time, i) => time - times[i]!);
      expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
      expect(times.at(-1)!).toBeLessThan(3);
    }
    expect(landings('glass', SHELF_Y)).toEqual([]);
  });
});

describe('distractions in a round', () => {
  it('only ever has one in the air, and shows each kind in its own mood or later', () => {
    const met = new Set<DecoyKind>();
    for (let seed = 1; seed <= 12; seed++) {
      const round = new Round(seed);
      let up = 0;
      const events: RoundEvent[] = [];
      while (!round.state.over && round.state.time < LONGEST + 5) {
        for (const e of round.step(FRAME)) {
          events.push(e);
          if (e.kind === 'decoy') {
            expect(++up).toBe(1);
            expect(DECOYS[e.what].from).toBeLessThanOrEqual(round.state.mood);
            met.add(e.what);
          } else if (e.kind === 'decoyLanded') up--;
        }
        const { decoy } = round.state;
        if (decoy) {
          expect(decoy.x).toBeGreaterThan(20);
          expect(decoy.x).toBeLessThan(WIDTH - 20);
          expect(decoy.y).toBeGreaterThan(SHELF_Y - 60);
          expect(decoy.y).toBeLessThanOrEqual(FLOOR_Y);
        }
      }
      expect(events.filter((e) => e.kind === 'decoy').length).toBeGreaterThanOrEqual(4);
    }
    expect([...met].sort()).toEqual([...DECOY_KINDS].sort());
  });

  it('costs nothing to leave alone', () => {
    const round = new Round(3);
    while (!round.state.over) round.step(FRAME);
    expect(round.state.score).toBe(0);
  });

  it('costs its price times the mood when clicked, and keeps the combo', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const round = new Round(seed);
      const decoy = untilDecoy(round)!;
      const { score, streak, mood } = round.state;
      const hit = round.click(decoy.x, decoy.y).find((e) => e.kind === 'decoyHit')!;
      expect(hit).toMatchObject({ what: decoy.kind, cost: DECOYS[decoy.kind].cost * MOODS[mood]!.points });
      expect(round.state.score).toBe(score - DECOYS[decoy.kind].cost * MOODS[mood]!.points);
      expect(round.state.streak).toBe(streak);
      expect(round.state.decoy).toBeNull();
    }
  });

  it('is not hit by a click beside it', () => {
    const round = new Round(5);
    const decoy = untilDecoy(round, 'glass') ?? untilDecoy(round)!;
    expect(round.click(decoy.x + 24, decoy.y).some((e) => e.kind === 'decoyHit')).toBe(false);
    expect(round.state.decoy).not.toBeNull();
  });

  it('loses to a trophy that falls in the same spot', () => {
    const round = new Round(9);
    while (!round.state.over && !round.state.trophies.some((t) => t.phase === 'falling' && t.time > 0.25)) round.step(FRAME);
    const t = round.state.trophies.find((x) => x.phase === 'falling')!;
    round.state.decoy = { kind: 'cardboard', x: t.x, y: t.y, from: t.x, time: 0.3 };
    const kinds = round.click(t.x, t.y).map((e) => e.kind);
    expect(kinds).toContain('save');
    expect(kinds).not.toContain('decoyHit');
  });
});
