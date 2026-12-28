import { readFileSync } from 'node:fs';
import { CUT_IN } from '../src/game/cutin';
import { describe, expect, it } from 'vitest';
import { Round, type RoundEvent, type RoundState } from '../src/game/round';
import { SLOTS } from '../src/game/screen';
import type { CatClip } from '../src/game/tricks';
import { DECOYS, DECOY_KINDS } from '../src/game/decoys';
import { DECOY_SOUND, Director, TROPHY_SOUND, heartSeconds } from '../src/sound/director';

const kinds = ['trophy_silver_cup', 'trophy_yarn', 'trophy_statue', 'trophy_cat_tree', 'trophy_star', 'trophy_fish', 'trophy_grand_cup'];
const kind = (id: number) => kinds[id]!;
const fresh = (): RoundState => new Round(1).state;
const heard = (event: RoundEvent, state = fresh()) => new Director().events([event], state, kind).map((c) => c.sound);
const save = (id: number, close = false): RoundEvent => ({ kind: 'save', id, points: 100, x: SLOTS[id]!, y: 190, close, gold: false });

describe('trophies', () => {
  it('sound like what they are made of when they are dropped and caught', () => {
    expect(heard({ kind: 'drop', id: 0 })).toContain('drop_metal');
    expect(heard({ kind: 'drop', id: 1 })).toContain('drop_soft');
    expect(heard({ kind: 'drop', id: 2 })).toContain('drop_stone');
    expect(heard({ kind: 'drop', id: 3 })).toContain('drop_wood');
    expect(heard(save(3))).toContain('catch_wood');
  });

  it('use metal for a trophy nobody has listed yet, and the gold cup for a gold one', () => {
    const director = new Director();
    expect(director.events([{ kind: 'drop', id: 0 }], fresh(), () => 'trophy_brand_new').map((c) => c.sound)).toContain('drop_metal');
    const state = fresh();
    state.trophies[1]!.gold = true;
    expect(heard({ kind: 'drop', id: 1 }, state)).toContain('drop_gold');
  });

  it('slide off when pushed and swish when the tail knocks them', () => {
    const state = fresh();
    state.cat.clip = 'push_right';
    expect(heard({ kind: 'fall', id: 0 }, state)).toEqual(expect.arrayContaining(['slide', 'fall']));
    state.cat.clip = 'tail_left';
    expect(heard({ kind: 'fall', id: 0 }, state)).toEqual(expect.arrayContaining(['swipe', 'fall']));
  });

  it('ring higher as the streak grows, then stop climbing', () => {
    const rate = (streak: number) => {
      const state = fresh();
      state.streak = streak;
      return new Director().events([save(0)], state, kind).find((c) => c.sound === 'blip')!.rate!;
    };
    expect(rate(2)).toBeGreaterThan(rate(1));
    expect(rate(50)).toBe(rate(90));
  });

  it('come from the side of the screen they are on', () => {
    const pan = (id: number) => new Director().events([{ kind: 'drop', id }], fresh(), kind)[0]!.pan!;
    expect(pan(0)).toBeLessThan(0);
    expect(pan(3)).toBeCloseTo(0);
    expect(pan(6)).toBeGreaterThan(0);
  });

  it('knock on the shelf when they are put back', () => {
    const director = new Director();
    const state = fresh();
    director.frame(state, kind);
    state.trophies[2]!.phase = 'back';
    expect(director.frame(state, kind)).toEqual([]);
    state.trophies[2]!.phase = 'standing';
    expect(director.frame(state, kind).map((c) => c.sound)).toEqual(['set_stone']);
  });
});

describe('the cat', () => {
  const during = (clip: CatClip, change: (s: RoundState) => void = () => {}) => {
    const director = new Director();
    const state = fresh();
    director.frame(state, kind);
    state.cat = { ...state.cat, clip, time: 0, beat: state.cat.beat + 1 };
    change(state);
    return director.frame(state, kind).map((c) => c.sound);
  };

  it('has its own voice for each mood', () => {
    const voices = [1, 2, 3, 4].map((mood) => heard({ kind: 'mood', mood }).filter((s) => !['slash', 'slam', 'sting'].includes(s)).join());
    expect(new Set(voices).size).toBe(4);
    expect(voices.every(Boolean)).toBe(true);
  });

  it('huffs at a false click, chirps after a bluff and purrs with a gift', () => {
    expect(heard({ kind: 'false', id: 0, cost: 50 })).toEqual(expect.arrayContaining(['tap', 'huff']));
    expect(heard({ kind: 'bluff' })).toEqual(['chirp']);
    expect(during('purr')).toEqual(['purr']);
    expect(during('doze')).toEqual(['snore']);
  });

  it('gives nothing away: a push and a bluff sound the same until the trophy falls', () => {
    expect(during('push_right')).toEqual(during('fake_right'));
    expect(during('hold_right')).toEqual(['wobble_metal']); // from slot 3 it touches slot 4, the star
  });

  it('patters as it runs, by distance and not by frame', () => {
    const steps = (frames: number) => {
      const director = new Director();
      const state = fresh();
      state.cat.clip = 'run_right';
      state.cat.x = 100;
      let count = 0;
      for (let i = 0; i <= frames; i++) {
        state.cat.x = 100 + (240 * i) / frames;
        count += director.frame(state, kind).filter((c) => c.sound === 'paw').length;
      }
      return count;
    };
    expect(steps(30)).toBeGreaterThan(5);
    expect(Math.abs(steps(30) - steps(120))).toBeLessThanOrEqual(1);
  });
});

it('ticks once a second in the last ten, but not after the clock is knocked down', () => {
  const ticks = (phase: 'ticking' | 'gone') => {
    const director = new Director();
    const state = fresh();
    state.clock.phase = phase;
    let count = 0;
    for (let left = 12; left > 0; left -= 0.05) {
      state.left = left;
      count += director.frame(state, kind).filter((c) => c.sound === 'tick').length;
    }
    return count;
  };
  expect(ticks('ticking')).toBe(10);
  expect(ticks('gone')).toBe(0);
});

it('has a sound for every kind of event a whole round makes', () => {
  const director = new Director();
  const round = new Round(5);
  const silent = new Set<string>();
  while (!round.state.over) {
    for (const e of round.step(0.016)) if (!director.events([e], round.state, kind).length) silent.add(e.kind);
    const t = round.state.trophies.find((x) => x.phase === 'falling' && x.time > 0.3);
    if (t) for (const e of round.click(t.x, t.y)) if (!director.events([e], round.state, kind).length) silent.add(e.kind);
    director.frame(round.state, kind);
  }
  expect(round.state.saved).toBeGreaterThan(5);
  expect([...silent]).toEqual(['trick']);
});

it('lists a material for every trophy in the art', () => {
  const { sheets } = JSON.parse(readFileSync('public/assets/sprites/sheets.json', 'utf8')) as { sheets: string[] };
  const trophies = sheets.filter((s) => /^trophy_/.test(s) && !/_(worn|gauze)\d$/.test(s));
  expect(Object.keys(TROPHY_SOUND).sort()).toEqual(trophies.sort());
});

describe('the boss', () => {
  const beats = (change: Partial<RoundState>) => {
    const director = new Director();
    const state = { ...fresh(), ...change };
    const at: number[] = [];
    for (let i = 0; i < 600; i++) {
      state.time = 110 + i / 60;
      if (director.frame(state, kind).some((c) => c.sound === 'heart')) at.push(state.time);
    }
    return at;
  };

  it('has a heart that only beats for Boss Cat and races in the finale', () => {
    expect(beats({ mood: 3 })).toEqual([]);
    const [early, late, finale] = [beats({ mood: 4, heat: 0 }), beats({ mood: 4, heat: 1 }), beats({ mood: 4, heat: 1, finale: true })];
    expect(late.length).toBeGreaterThan(early.length);
    expect(finale.length).toBeGreaterThan(late.length);
  });

  it('keeps an even beat, whatever the cat is doing', () => {
    const at = beats({ mood: 4, heat: 0 });
    for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeCloseTo(heartSeconds({ heat: 0, finale: false }), 1);
  });

  it('hears the manga page as it is seen, and shakes the ground only when the game is back', () => {
    const cues = new Director().events([{ kind: 'finale' }], fresh(), kind);
    const at = (sound: string) => cues.filter((c) => c.sound === sound).map((c) => c.delay ?? 0);
    expect(at('slash')).toEqual([0, CUT_IN.cut]);
    expect(at('slam')).toEqual([CUT_IN.slam]);
    expect(at('rumble')).toEqual([CUT_IN.end]);
  });

  it('lands with a stomp, and the finale shakes the ground', () => {
    expect(heard({ kind: 'mood', mood: 4 })).toContain('stomp');
    expect(heard({ kind: 'mood', mood: 3 })).not.toContain('stomp');
    expect(heard({ kind: 'finale' })).toContain('rumble');
  });
});

describe('distractions', () => {
  it.each(DECOY_KINDS)('%s has sounds of its own', (what) => {
    const at = { what, x: 200, y: 180 } as const;
    expect(heard({ kind: 'decoy', what, x: 200 })).toEqual([DECOY_SOUND[what].leaves]);
    expect(heard({ kind: 'decoyHit', cost: DECOYS[what].cost, ...at })).toEqual(expect.arrayContaining([...DECOY_SOUND[what].hit, 'lose']));
    expect(heard({ kind: 'decoyLanded', what, x: 200 })).toContain(DECOY_SOUND[what].lands);
  });

  it('never leave the shelf or break with the sound of another one', () => {
    for (const key of ['leaves', 'hit'] as const) expect(new Set(DECOY_KINDS.map((kind) => String(DECOY_SOUND[kind][key]))).size).toBe(DECOY_KINDS.length);
  });

  it('let water reach the floor whether the glass and the bowl were clicked or not', () => {
    for (const what of ['glass', 'fishbowl'] as const) {
      const cues = (event: RoundEvent) => new Director().events([event], fresh(), kind).filter((c) => c.sound === 'splash').map((c) => c.delay);
      expect(cues({ kind: 'decoyLanded', what, x: 200 })).toEqual([0]);
      const clicked = cues({ kind: 'decoyHit', what, cost: 100, x: 200, y: 180 }).at(-1)!;
      expect(clicked).toBeGreaterThan(0.2);
    }
  });

  it('make one cat hiss at the cactus and huff at the rest', () => {
    const hit = (what: 'cactus' | 'yarn') => heard({ kind: 'decoyHit', what, cost: 50, x: 200, y: 180 });
    expect(hit('cactus')).toContain('hiss');
    expect(hit('yarn')).toContain('huff');
  });
});

describe('the combo and the clock', () => {
  const at = (streak: number) => Object.assign(fresh(), { streak });

  it('sound once when the cloud changes its colour, higher each time, and once when it is over', () => {
    const director = new Director();
    const steps: number[] = [];
    for (let streak = 1; streak <= 30; streak++) {
      const cue = director.events([save(0)], at(streak), kind).find((c) => c.sound === 'combo');
      if (cue) steps.push(streak, cue.rate!);
    }
    expect(steps.filter((_, i) => i % 2 === 0)).toEqual([3, 8, 15, 25]);
    const rates = steps.filter((_, i) => i % 2 === 1);
    expect(rates).toEqual([...rates].sort((a, b) => a - b));
    const over = () => director.events([{ kind: 'drop', id: 0 }], at(0), kind).map((c) => c.sound);
    expect(over()).toContain('combo_over');
    expect(over()).not.toContain('combo_over');
  });

  it('rings the clock when time is up, and only then plays the last tune', () => {
    const cues = new Director().events([{ kind: 'end' }], at(0), kind);
    const bells = cues.filter(({ sound }) => sound === 'ding').map(({ delay = 0 }) => delay);
    expect(bells).toHaveLength(3);
    expect(cues.find(({ sound }) => sound === 'finish')!.delay).toBeGreaterThan(Math.max(...bells));
  });

  it('winds up once for every second won', () => {
    const heardFor = (seconds: number) => heard({ kind: 'time', seconds, x: 200, y: 180 } as RoundEvent).filter((sound) => sound === 'wind').length;
    expect(heardFor(2)).toBe(2);
    expect(heardFor(6)).toBe(6);
  });
});
