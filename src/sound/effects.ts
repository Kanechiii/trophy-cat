import { makeRandom } from '../game/tricks';
import { RATE, layer, noise, polish, pulse, silence, strike, voice, type Random, type Ring, type Sound } from './synth';

export { RATE };
export const MATERIALS = ['metal', 'gold', 'stone', 'wood', 'soft'] as const;
export type Material = (typeof MATERIALS)[number];

/** How each material rings when hit. Thin metal rings long and unevenly, wood and yarn stop at once. */
const RINGS: Record<Material, readonly Ring[]> = {
  metal: [[618, 0.7, 0.5], [934, 1, 0.42], [1497, 0.8, 0.36], [1708, 0.55, 0.3], [2411, 0.6, 0.24], [3153, 0.45, 0.18], [4142, 0.35, 0.12], [5069, 0.22, 0.09], [6890, 0.14, 0.06]],
  gold: [[436, 0.8, 0.95], [659, 1, 0.85], [1101, 0.8, 0.7], [1213, 0.5, 0.6], [1764, 0.6, 0.45], [2476, 0.45, 0.34], [3308, 0.35, 0.24], [4527, 0.2, 0.15], [6110, 0.12, 0.09]],
  stone: [[742, 0.7, 0.07], [1287, 1, 0.09], [2066, 0.8, 0.07], [2934, 0.6, 0.05], [4215, 0.45, 0.04], [5880, 0.3, 0.03]],
  wood: [[212, 1, 0.13], [548, 0.8, 0.09], [987, 0.5, 0.06], [1510, 0.3, 0.04], [2320, 0.16, 0.03]],
  soft: [[118, 1, 0.11], [236, 0.35, 0.07]],
};
/** Every trophy stands on the same dark wooden block, so every hit has some of it. */
const BLOCK: readonly Ring[] = [[158, 1, 0.12], [391, 0.55, 0.08], [713, 0.3, 0.05]];
const FLOOR: readonly Ring[] = [[74, 1, 0.16], [121, 0.6, 0.12]];

/** The same object never rings the same way twice, because it is never hit in the same spot. */
const spot = (rings: readonly Ring[], random: Random, pitch = 1): Ring[] =>
  rings.map(([hertz, loud, fade]) => [hertz * pitch * (0.994 + random() * 0.012), loud * (0.35 + random() * 0.9), fade]);

function drop(material: Material) {
  return (random: Random): Sound => {
    const out = silence(material === 'gold' ? 1.5 : material === 'metal' ? 1.1 : 0.85);
    const soft = material === 'soft';
    noise(out, random, { seconds: 0.09, loud: soft ? 2.6 : 2.2, rise: 0.0008, low: 40, high: soft ? 420 : 1800 });
    if (!soft) noise(out, random, { seconds: 0.018, loud: 1.6, rise: 0.0003, low: 1800, high: 9000 });
    strike(out, 0, FLOOR, soft ? 3 : 1.1);
    // It lands, then hops and settles faster and faster.
    let at = 0;
    let gap = (soft ? 0.12 : 0.15) + random() * 0.03;
    let loud = 1;
    for (let hop = 0; hop < (soft ? 3 : 6); hop++) {
      strike(out, at, spot(RINGS[material], random), loud * (soft ? 2.2 : 1));
      strike(out, at + 0.002, spot(BLOCK, random), loud * (material === 'wood' || soft ? 1.3 : 0.6));
      if (hop) noise(out, random, { at, seconds: 0.012, loud: loud * 0.7, rise: 0.0004, low: 700, high: soft ? 1500 : 6000 });
      at += gap;
      gap *= 0.62 + random() * 0.1;
      loud *= 0.5 + random() * 0.12;
    }
    if (material === 'stone') {
      // Small chips scatter across the floor.
      for (let chip = 0; chip < 16; chip++) {
        strike(out, 0.03 + random() ** 1.6 * 0.5, spot(RINGS.stone, random, 1.6 + random() * 1.6), 0.34 * random());
      }
    }
    if (material === 'wood') for (let i = 0; i < 4; i++) strike(out, 0.05 + random() * 0.3, spot(RINGS.wood, random, 1.4 + random()), 0.4 * random());
    return out;
  };
}

/** A paw closes on it: a soft pat, then the trophy sings in the hand. */
function caught(material: Material) {
  return (random: Random): Sound => {
    const out = silence(material === 'gold' ? 0.8 : 0.45);
    noise(out, random, { seconds: 0.05, loud: 2, rise: 0.0008, low: 90, high: 1300 });
    strike(out, 0.001, spot(RINGS[material], random, 1.12).map(([h, l, f]) => [h, l, f * 0.75] as const), 0.8);
    strike(out, 0, BLOCK, 0.7);
    return out;
  };
}

/** Back on the shelf: the block knocks on wood twice. */
function setDown(material: Material) {
  return (random: Random): Sound => {
    const out = silence(0.4);
    for (const [at, loud] of [[0, 1], [0.062 + random() * 0.012, 0.42]] as const) {
      strike(out, at, spot(BLOCK, random), loud * 1.6);
      strike(out, at, spot(RINGS.wood, random, 0.8), loud * 0.7);
      strike(out, at + 0.001, spot(RINGS[material], random), loud * (material === 'soft' ? 0.3 : 0.22));
      noise(out, random, { at, seconds: 0.014, loud: loud * 0.8, rise: 0.0005, low: 300, high: 3000 });
    }
    return out;
  };
}

/** The block rocks from corner to corner under a paw. */
function rattle(material: Material) {
  return (random: Random): Sound => {
    const out = silence(0.4);
    for (let i = 0; i < 4; i++) {
      const at = 0.004 + i * 0.088 + random() * 0.012;
      const loud = 0.6 + random() * 0.4;
      strike(out, at, spot(BLOCK, random, 1.25), loud);
      strike(out, at, spot(RINGS[material], random).map(([h, l, f]) => [h, l, f * 0.35] as const), loud * 0.4);
      noise(out, random, { at, seconds: 0.01, loud: loud * 0.5, rise: 0.0005, low: 500, high: 3500 });
    }
    return out;
  };
}

const scene = (seconds: number, draw: (out: Sound, random: Random) => void) => (random: Random): Sound => {
  const out = silence(seconds);
  draw(out, random);
  return out;
};

/** The little hammer bell of the round clock. */
const BELL: readonly Ring[] = [[1865, 1, 0.5], [2793, 0.6, 0.42], [4480, 0.5, 0.28], [6020, 0.3, 0.16]];
/** Thin glass: high, and not in tune with itself. */
const GLASS: readonly Ring[] = [[2480, 1, 0.16], [4310, 0.7, 0.11], [6870, 0.45, 0.07], [9150, 0.25, 0.04]];
/** A clay pot: dull, and gone at once. */
const POT: readonly Ring[] = [[520, 1, 0.07], [890, 0.7, 0.05], [1430, 0.45, 0.035], [2210, 0.25, 0.02]];
/** The tin gong of a cheap alarm clock, next to the round clock's clean bell. */
const TIN: readonly Ring[] = [[1410, 1, 0.12], [2230, 0.9, 0.1], [3370, 0.7, 0.07], [5210, 0.4, 0.05]];
const SPRING: readonly Ring[] = [[330, 1, 0.12], [670, 0.6, 0.09], [1360, 0.35, 0.05]];
const semitones = (n: number) => 2 ** (n / 12);
/** Notes of the console sounds, one after the other. */
const notes = (out: Sound, list: readonly number[], every: number, long: number, base = 440, duty = 0.25) =>
  list.forEach((n, i) => pulse(out, i * every, i === list.length - 1 ? long : every * 1.05, base * semitones(n), duty, 1));
/** A sheet that bends: many tiny cracks. */
function crackle(out: Sound, random: Random, { at = 0, seconds, cracks, loud, low, high }: { at?: number; seconds: number; cracks: number; loud: number; low: number; high: number }) {
  for (let i = 0; i < cracks; i++) noise(out, random, { at: at + random() * seconds, seconds: 0.006 + random() * 0.02, loud: loud * (0.2 + random() * 0.8), rise: 0.0006, low, high });
}
/** Drops that fall back one by one after a splash. */
function drips(out: Sound, random: Random, from: number, seconds: number, many: number) {
  for (let i = 0; i < many; i++) {
    const pitch = 700 + random() * 1500;
    strike(out, from + random() ** 1.4 * seconds, [[pitch, 1, 0.03], [pitch * 1.5, 0.5, 0.018]], 0.12 + random() * 0.3);
  }
}
/** Everyday mouth shapes for "me-ow". */
const MEOW = [[0, 420, 1500, 2900], [0.14, 520, 2300, 3300], [0.4, 1050, 1900, 3200], [0.72, 860, 1350, 2900], [1, 430, 900, 2600]] as const;

/** Many hands. `shape` says how many clap at each moment. */
function clapping(out: Sound, random: Random, claps: number, loud: number, shape: (share: number) => number) {
  const seconds = out.length / RATE;
  for (let i = 0; i < claps; i++) {
    const at = random() * (seconds - 0.05);
    const size = shape(at / seconds);
    if (random() > size) continue;
    // Every pair of hands is cupped a little differently and stands somewhere else.
    const pitch = 700 + random() * 900;
    noise(out, random, { at, seconds: 0.016 + random() * 0.018, loud: loud * (0.25 + random() * 0.75), rise: 0.0006, low: pitch * 0.6, high: pitch * 2.2 });
  }
}

/** People calling out together: a few made-up voices, layered at different pitches, moments and distances. */
function calling(out: Sound, random: Random, people: number, spread: number, pitch: Parameters<typeof voice>[2]['pitch'], mouth: Parameters<typeof voice>[2]['mouth']) {
  const voices = Array.from({ length: 3 }, () => {
    const one = silence(1.5);
    const own = 0.85 + random() * 0.3;
    voice(one, random, { seconds: 1.5, loud: 1, breath: 0.5, overtones: 11, pitch: pitch.map(([t, h]) => [t, h * own * (0.95 + random() * 0.1)] as const), mouth, shape: [[0, 0], [0.1, 0.9], [0.45, 1], [0.8, 0.5], [1, 0]] });
    return one;
  });
  for (let i = 0; i < people; i++) {
    // Lower and higher voices, and people who join late.
    layer(out, voices[i % voices.length]!, random() ** 1.4 * spread, 0.62 + random() * 0.95, 0.3 + random() * 0.7);
  }
  // The whole hall quietens together, so no single voice is left hanging.
  for (let i = 0; i < out.length; i++) out[i]! *= Math.min(1, ((1 - i / out.length) / 0.5) ** 1.5);
}
const swell = (share: number) => Math.min(1, share / 0.12) * (1 - Math.max(0, (share - 0.45) / 0.55)) ** 1.4;

type Recipe = { peak: number; takes: number; make: (random: Random) => Sound };
const each = <P extends string>(prefix: P, peak: number, takes: number, make: (m: Material) => Recipe['make']) =>
  Object.fromEntries(MATERIALS.map((m) => [`${prefix}_${m}`, { peak, takes, make: make(m) }])) as Record<`${P}_${Material}`, Recipe>;

/** Every sound effect. `peak` is its loudest point, and `takes` how many slightly different versions exist. */
export const SOUNDS = {
  ...each('drop', 0.85, 3, drop),
  ...each('catch', 0.6, 2, caught),
  ...each('set', 0.35, 2, setDown),
  ...each('wobble', 0.28, 2, rattle),

  /** A block scraping over the shelf's edge. */
  slide: { peak: 0.4, takes: 2, make: scene(0.24, (out, random) => {
    noise(out, random, { seconds: 0.2, loud: 1.5, low: [[0, 260], [1, 600]], high: [[0, 1500], [1, 3400]], shape: [[0, 0], [0.12, 1], [0.7, 0.7], [1, 0]] });
    for (let i = 0; i < 9; i++) strike(out, 0.01 + i * 0.019 + random() * 0.006, spot(BLOCK, random, 1.5), 0.2 + random() * 0.25);
  }) },
  /** A tail through the air. */
  swipe: { peak: 0.45, takes: 2, make: scene(0.28, (out, random) =>
    noise(out, random, { seconds: 0.27, loud: 2, low: [[0, 250], [0.45, 900], [1, 300]], high: [[0, 700], [0.45, 3600], [1, 800]], shape: [[0, 0], [0.4, 1], [0.6, 0.6], [1, 0]] })) },
  /** Air rushing past something that falls. */
  fall: { peak: 0.24, takes: 2, make: scene(0.6, (out, random) =>
    noise(out, random, { seconds: 0.6, loud: 2, low: [[0, 200], [1, 700]], high: [[0, 600], [1, 2400]], shape: [[0, 0], [0.5, 0.35], [0.85, 1], [1, 0]] })) },
  /** A finger on a trophy that was not falling. */
  tap: { peak: 0.4, takes: 2, make: scene(0.16, (out, random) => {
    strike(out, 0, spot(BLOCK, random, 1.7), 1);
    noise(out, random, { seconds: 0.014, loud: 1, rise: 0.0004, low: 400, high: 3500 });
  }) },
  /** A mouse button, for clicks that hit nothing and for the volume panel. */
  click: { peak: 0.22, takes: 1, make: scene(0.07, (out, random) => {
    for (const [at, loud] of [[0, 1], [0.034, 0.5]] as const) {
      strike(out, at, [[2350, 1, 0.012], [3900, 0.6, 0.008], [820, 0.5, 0.014]], loud);
      noise(out, random, { at, seconds: 0.005, loud: loud * 0.9, rise: 0.0002, low: 1500, high: 9000 });
    }
  }) },

  /** The toy mouse. */
  squeak: { peak: 0.38, takes: 2, make: scene(0.3, (out, random) => {
    for (const [at, high] of [[0, 1], [0.13, 1.12]] as const) {
      voice(out, random, { at, seconds: 0.11, loud: 1, breath: 0.5, pitch: [[0, 1250 * high], [0.4, 1900 * high], [1, 1500 * high]], mouth: [[0, 1700, 3400, 5200], [1, 2000, 3900, 5600]], shape: [[0, 0], [0.12, 1], [0.7, 0.8], [1, 0]] });
    }
  }) },
  tick: { peak: 0.3, takes: 1, make: scene(0.09, (out, random) => {
    strike(out, 0, [[2650, 1, 0.022], [4100, 0.6, 0.014], [1180, 0.7, 0.03]], 1);
    noise(out, random, { seconds: 0.004, loud: 0.8, rise: 0.0002, low: 1500, high: 8000 });
  }) },
  ding: { peak: 0.42, takes: 1, make: scene(0.65, (out) => { strike(out, 0, BELL, 1); strike(out, 0.09, BELL, 0.7); }) },
  /** The clock comes off its hook. */
  unhook: { peak: 0.4, takes: 1, make: scene(0.45, (out, random) => {
    strike(out, 0, spot(RINGS.metal, random, 1.7), 0.8);
    for (let i = 0; i < 5; i++) strike(out, 0.05 + i * 0.055, spot(BELL, random), 0.32);
  }) },
  clock_crash: { peak: 0.8, takes: 1, make: scene(1.2, (out, random) => {
    out.set(drop('metal')(random).subarray(0, out.length));
    for (let i = 0; i < 9; i++) strike(out, 0.01 + i * 0.047 + random() * 0.012, spot(BELL, random), 0.8 * 0.8 ** i);
    for (let i = 0; i < 7; i++) strike(out, 0.15 + random() * 0.6, [[3000 + random() * 3500, 1, 0.05]], 0.4 * random());
  }) },

  /** A drinking glass tips against the shelf. */
  clink: { peak: 0.34, takes: 2, make: scene(0.5, (out, random) => {
    strike(out, 0, spot(GLASS, random), 1);
    strike(out, 0.07, spot(GLASS, random, 1.12), 0.45);
  }) },
  /** The glass in pieces: one crack, then splinters that ring on. */
  shatter: { peak: 0.62, takes: 2, make: scene(0.9, (out, random) => {
    noise(out, random, { seconds: 0.07, loud: 1.4, rise: 0.0004, low: 1800, high: 11000 });
    strike(out, 0, spot(GLASS, random, 0.8), 0.9);
    for (let i = 0; i < 16; i++) strike(out, 0.02 + random() ** 1.6 * 0.55, spot(GLASS, random, 1 + random() * 1.4), 0.55 * random());
  }) },

  /** A startled bird: three quick notes that jump up. */
  tweet: { peak: 0.3, takes: 3, make: scene(0.34, (out, random) => {
    const high = 2500 + random() * 500;
    [0, 0.085, 0.16].forEach((at, i) => {
      const from = high * (1 + i * 0.12);
      voice(out, random, { at, seconds: 0.075, loud: 1 - i * 0.18, pitch: [[0, from], [0.45, from * 1.45], [1, from * 0.95]], mouth: [[0, 2800, 4300, 6000], [1, 3200, 4800, 6400]], shape: [[0, 0], [0.15, 1], [0.7, 0.6], [1, 0]] });
    });
    // Wings.
    for (let i = 0; i < 4; i++) noise(out, random, { at: 0.03 + i * 0.065, seconds: 0.045, loud: 0.5 * 0.8 ** i, low: 500, high: 2600, shape: [[0, 0], [0.4, 1], [1, 0]] });
  }) },
  /** The yarn ball hops up. */
  boing: { peak: 0.34, takes: 2, make: scene(0.36, (out, random) => {
    voice(out, random, { seconds: 0.32, loud: 1, pitch: [[0, 210], [0.25, 330], [0.5, 270], [1, 520]], mouth: [[0, 500, 1100, 2400], [1, 800, 1700, 2800]], shape: [[0, 0], [0.05, 1], [0.6, 0.5], [1, 0]] });
    strike(out, 0, RINGS.soft, 0.8);
  }) },
  /** It comes undone: a thread whips round and round. */
  unravel: { peak: 0.5, takes: 2, make: scene(0.6, (out, random) => {
    for (let i = 0; i < 9; i++) noise(out, random, { at: i * 0.052, seconds: 0.05, loud: 1.4 * 0.9 ** i, low: 300 + i * 130, high: 1500 + i * 420, shape: [[0, 0], [0.5, 1], [1, 0]] });
    strike(out, 0, RINGS.soft, 1.6);
  }) },
  /** A clay pot scrapes over the wood. */
  pot: { peak: 0.36, takes: 2, make: scene(0.32, (out, random) => {
    strike(out, 0, spot(POT, random), 1);
    noise(out, random, { at: 0.02, seconds: 0.18, loud: 0.9, low: 300, high: 1600, shape: [[0, 0], [0.2, 1], [1, 0]] });
    strike(out, 0.13, spot(POT, random, 1.2), 0.5);
  }) },
  pot_break: { peak: 0.6, takes: 2, make: scene(0.7, (out, random) => {
    noise(out, random, { seconds: 0.06, loud: 1.8, rise: 0.0005, low: 200, high: 4000 });
    strike(out, 0, spot(POT, random, 0.8), 1.4);
    for (let i = 0; i < 11; i++) strike(out, 0.02 + random() ** 1.5 * 0.4, spot(POT, random, 1.1 + random()), 0.5 * random());
    // Loose soil.
    noise(out, random, { at: 0.04, seconds: 0.4, loud: 0.5, low: 500, high: 3800, shape: [[0, 0], [0.1, 1], [1, 0]] });
  }) },
  /** The cactus goes off: a round pop, and prickles that patter everywhere. */
  burst: { peak: 0.62, takes: 2, make: scene(0.75, (out, random) => {
    noise(out, random, { seconds: 0.13, loud: 2.6, rise: 0.0006, low: 60, high: [[0, 5000], [1, 500]], shape: [[0, 1], [0.3, 0.6], [1, 0]] });
    strike(out, 0, [[74, 1, 0.2], [121, 0.6, 0.12]], 1.6);
    for (let i = 0; i < 20; i++) {
      const at = 0.05 + random() ** 1.6 * 0.55;
      strike(out, at, [[2900 + random() * 3200, 1, 0.014]], 0.5 * (1 - at));
      noise(out, random, { at, seconds: 0.005, loud: 0.7 * (1 - at), rise: 0.0002, low: 2200, high: 9500 });
    }
  }) },
  /** Four spines. */
  prick: { peak: 0.5, takes: 2, make: scene(0.3, (out, random) => {
    for (let i = 0; i < 4; i++) {
      strike(out, i * 0.045, [[3300 + i * 420, 1, 0.02], [5200 + random() * 900, 0.6, 0.014]], 1 - i * 0.15);
      noise(out, random, { at: i * 0.045, seconds: 0.006, loud: 1, rise: 0.0002, low: 2500, high: 10000 });
    }
  }) },
  /** The cat puffs up. */
  hiss: { peak: 0.48, takes: 2, make: scene(0.62, (out, random) => {
    noise(out, random, { seconds: 0.6, loud: 2, low: 1700, high: [[0, 5200], [0.3, 8200], [1, 4200]], shape: [[0, 0], [0.06, 1], [0.5, 0.75], [1, 0]] });
    noise(out, random, { seconds: 0.09, loud: 0.8, rise: 0.001, low: 250, high: 1200 });
  }) },
  /** Water rocks in the bowl. */
  slosh: { peak: 0.36, takes: 2, make: scene(0.55, (out, random) => {
    for (const [at, loud] of [[0, 1], [0.22, 0.7]] as const) noise(out, random, { at, seconds: 0.26, loud: 1.8 * loud, low: [[0, 180], [0.5, 420], [1, 220]], high: [[0, 600], [0.5, 1500], [1, 700]], shape: [[0, 0], [0.4, 1], [1, 0]] });
    drips(out, random, 0.1, 0.3, 5);
  }) },
  splash: { peak: 0.62, takes: 2, make: scene(0.95, (out, random) => {
    noise(out, random, { seconds: 0.1, loud: 2.4, rise: 0.001, low: 120, high: 1600 });
    noise(out, random, { at: 0.02, seconds: 0.55, loud: 1.9, low: 500, high: [[0, 6500], [1, 2200]], shape: [[0, 0], [0.12, 1], [0.4, 0.5], [1, 0]] });
    drips(out, random, 0.15, 0.6, 16);
  }) },
  /** The red clock rattles away in tin. */
  alarm: { peak: 0.42, takes: 1, make: scene(1.05, (out, random) => {
    for (let i = 0; i < 24; i++) strike(out, i * 0.04, spot(TIN, random, i % 2 ? 1.12 : 1), 0.8 - i * 0.015);
  }) },
  /** Its spring jumps out. */
  sproing: { peak: 0.58, takes: 2, make: scene(0.85, (out, random) => {
    strike(out, 0, spot(TIN, random, 0.8), 1);
    for (let i = 0; i < 15; i++) strike(out, 0.02 + i * 0.045, spot(SPRING, random, 1 + 0.5 * Math.sin(i * 1.35) * 0.9 ** i), 0.9 * 0.85 ** i);
    for (let i = 0; i < 5; i++) strike(out, 0.2 + random() * 0.4, [[2600 + random() * 2600, 1, 0.03]], 0.25);
  }) },
  /** Thin cardboard knocks on the shelf. Nothing in it rings. */
  flap: { peak: 0.36, takes: 2, make: scene(0.26, (out, random) => {
    for (const [at, loud] of [[0, 1], [0.09, 0.55]] as const) {
      noise(out, random, { at, seconds: 0.05, loud: 2 * loud, rise: 0.001, low: 140, high: 1500 });
      strike(out, at, [[190, 1, 0.03], [330, 0.6, 0.02]], loud);
    }
  }) },
  crumple: { peak: 0.55, takes: 2, make: scene(0.55, (out, random) => {
    noise(out, random, { seconds: 0.08, loud: 2, rise: 0.001, low: 150, high: 1800 });
    crackle(out, random, { seconds: 0.42, cracks: 46, loud: 2, low: 400, high: 5200 });
    // Tape comes off.
    noise(out, random, { at: 0.2, seconds: 0.22, loud: 0.8, low: [[0, 900], [1, 2600]], high: [[0, 3000], [1, 8000]], shape: [[0, 0], [0.7, 1], [1, 0]] });
  }) },
  rustle: { peak: 0.32, takes: 2, make: scene(0.42, (out, random) => {
    noise(out, random, { seconds: 0.36, loud: 1.1, low: 900, high: 6500, shape: [[0, 0], [0.2, 1], [0.45, 0.35], [0.7, 0.8], [1, 0]] });
    crackle(out, random, { seconds: 0.34, cracks: 14, loud: 1, low: 1500, high: 8000 });
  }) },
  /** Sheets go everywhere. */
  flutter: { peak: 0.5, takes: 2, make: scene(0.95, (out, random) => {
    for (let i = 0; i < 13; i++) noise(out, random, { at: i * 0.055 + random() * 0.02, seconds: 0.075, loud: 1.7 * 0.9 ** i, low: 500, high: 5200 - i * 180, shape: [[0, 0], [0.3, 1], [1, 0]] });
    crackle(out, random, { seconds: 0.6, cracks: 22, loud: 1, low: 1200, high: 7000 });
  }) },

  /** The cat takes off, and comes down on all four paws. */
  leap: { peak: 0.46, takes: 2, make: scene(0.42, (out, random) => {
    noise(out, random, { seconds: 0.4, loud: 2, low: [[0, 200], [0.6, 1100], [1, 500]], high: [[0, 700], [0.6, 4200], [1, 1500]], shape: [[0, 0], [0.45, 1], [1, 0]] });
    for (let i = 0; i < 3; i++) noise(out, random, { at: i * 0.02, seconds: 0.02, loud: 0.9, rise: 0.0006, low: 400, high: 3000 });
  }) },
  land: { peak: 0.5, takes: 2, make: scene(0.34, (out, random) => {
    for (const [at, loud] of [[0, 1], [0.028, 0.8], [0.075, 0.6], [0.1, 0.45]] as const) {
      strike(out, at, spot(BLOCK, random, 0.75), loud * 1.2);
      noise(out, random, { at, seconds: 0.035, loud: loud * 1.6, rise: 0.0015, low: 70, high: 900 });
    }
  }) },
  /** Winding the clock up: one of these for every second won. */
  wind: { peak: 0.36, takes: 2, make: scene(0.07, (out, random) => {
    strike(out, 0, [[1650, 1, 0.014], [2900, 0.8, 0.01], [640, 0.6, 0.02]], 1);
    noise(out, random, { seconds: 0.012, loud: 1.1, rise: 0.0003, low: 900, high: 6000 });
  }) },
  /** Soft toe beans on wood. */
  paw: { peak: 0.17, takes: 4, make: scene(0.09, (out, random) => {
    strike(out, 0, spot(BLOCK, random, 0.9), 0.6);
    noise(out, random, { seconds: 0.03, loud: 1.4, rise: 0.002, low: 80, high: 900 });
  }) },
  /** A sleepy "mm-ew" when the round wakes it. */
  yawn: { peak: 0.5, takes: 1, make: scene(0.95, (out, random) => voice(out, random, {
    seconds: 0.92, loud: 1, breath: 0.4, pitch: [[0, 390], [0.3, 560], [0.6, 520], [1, 330]], mouth: MEOW, shape: [[0, 0], [0.12, 0.35], [0.4, 1], [0.75, 0.6], [1, 0]] })) },
  /** "Mrrp?" after a bluff. */
  chirp: { peak: 0.42, takes: 3, make: scene(0.34, (out, random) => {
    const high = 0.92 + random() * 0.2;
    voice(out, random, { seconds: 0.32, loud: 1, breath: 0.2, roll: [27, 0.8], pitch: [[0, 360 * high], [0.6, 520 * high], [1, 840 * high]], mouth: [[0, 420, 1300, 2700], [0.6, 600, 1800, 3000], [1, 900, 2200, 3300]], shape: [[0, 0], [0.12, 0.7], [0.75, 1], [1, 0]] });
  }) },
  mew: { peak: 0.5, takes: 1, make: scene(0.55, (out, random) => voice(out, random, {
    seconds: 0.52, loud: 1, breath: 0.2, pitch: [[0, 620], [0.3, 830], [0.6, 790], [1, 560]], mouth: MEOW, shape: [[0, 0], [0.1, 0.4], [0.35, 1], [0.75, 0.7], [1, 0]] })) },
  /** Long, low and up to something. */
  sly: { peak: 0.5, takes: 1, make: scene(0.95, (out, random) => voice(out, random, {
    seconds: 0.92, loud: 1, breath: 0.25, rough: 0.35, pitch: [[0, 420], [0.25, 510], [0.55, 430], [0.8, 480], [1, 600]], mouth: MEOW, shape: [[0, 0], [0.12, 0.5], [0.4, 1], [0.85, 0.8], [1, 0]] })) },
  /** Zoomies: a rolled trill that takes off. */
  yowl: { peak: 0.55, takes: 1, make: scene(0.95, (out, random) => {
    voice(out, random, { seconds: 0.3, loud: 0.8, roll: [30, 0.75], pitch: [[0, 480], [1, 720]], mouth: [[0, 450, 1400, 2800], [1, 800, 2000, 3200]], shape: [[0, 0], [0.2, 1], [0.9, 0.7], [1, 0]] });
    voice(out, random, { at: 0.29, seconds: 0.64, loud: 1, breath: 0.3, rough: 0.2, pitch: [[0, 720], [0.3, 1010], [0.65, 930], [1, 640]], mouth: MEOW, shape: [[0, 0], [0.05, 0.6], [0.25, 1], [0.7, 0.8], [1, 0]] });
  }) },
  /** The boss: a big chest and a growl under it. */
  boss: { peak: 0.68, takes: 1, make: scene(1.6, (out, random) => {
    voice(out, random, { seconds: 1.55, loud: 1, breath: 0.4, rough: 0.9, pitch: [[0, 150], [0.3, 235], [0.6, 215], [1, 120]], mouth: [[0, 320, 900, 2300], [0.35, 780, 1450, 2600], [0.7, 640, 1100, 2400], [1, 300, 760, 2200]], shape: [[0, 0], [0.12, 0.5], [0.4, 1], [0.75, 0.75], [1, 0]] });
    noise(out, random, { seconds: 1.4, loud: 0.5, low: 50, high: 220, shape: [[0, 0], [0.4, 1], [1, 0]] });
  }) },
  /** The heart under the boss music: two soft thumps, high enough for small speakers. */
  heart: { peak: 0.5, takes: 1, make: scene(0.42, (out, random) => {
    for (const [at, loud] of [[0, 1], [0.17, 0.7]] as const) {
      strike(out, at, [[62, 1, 0.09], [124, 0.8, 0.07], [186, 0.35, 0.05]], loud);
      noise(out, random, { at, seconds: 0.05, loud: loud * 0.25, rise: 0.004, low: 80, high: 420 });
    }
  }) },
  /** The boss lands: the whole shelf jumps. */
  stomp: { peak: 0.75, takes: 1, make: scene(1.1, (out, random) => {
    strike(out, 0, [[58, 1, 0.3], [116, 0.8, 0.22], [174, 0.4, 0.14]], 1);
    noise(out, random, { seconds: 0.5, loud: 0.8, rise: 0.003, low: 60, high: 700 });
    for (let i = 0; i < 6; i++) strike(out, 0.08 + random() * 0.4, spot(BLOCK, random), 0.12 + random() * 0.12);
  }) },
  /** The aftershock: the ground growls and stones come down. */
  rumble: { peak: 0.8, takes: 1, make: scene(2.4, (out, random) => {
    noise(out, random, { seconds: 2.3, loud: 1.4, low: 45, high: 260, shape: [[0, 0], [0.08, 1], [0.35, 0.8], [1, 0]] });
    noise(out, random, { at: 0.1, seconds: 1.4, loud: 0.4, low: 500, high: 2600, shape: [[0, 0], [0.1, 1], [1, 0]] });
    for (let i = 0; i < 16; i++) {
      const at = 0.1 + random() ** 1.5 * 1.7;
      strike(out, at, spot(RINGS.stone, random, 0.55), (1 - at / 2.2) * (0.25 + random() * 0.4));
      noise(out, random, { at, seconds: 0.03, loud: 0.5 * random(), rise: 0.001, low: 200, high: 1800 });
    }
  }) },
  /** An offended sniff through the nose. */
  huff: { peak: 0.42, takes: 2, make: scene(0.42, (out, random) => {
    noise(out, random, { seconds: 0.12, loud: 1, low: 900, high: 3200, shape: [[0, 0], [0.7, 1], [1, 0]] });
    noise(out, random, { at: 0.14, seconds: 0.27, loud: 2.2, low: 700, high: [[0, 5200], [1, 1500]], shape: [[0, 0], [0.08, 1], [0.35, 0.5], [1, 0]] });
  }) },
  /** One breath in, one breath out, 26 small beats a second. */
  purr: { peak: 0.36, takes: 1, make: scene(1.7, (out, random) => {
    for (const [at, seconds, loud, pitch] of [[0, 0.75, 0.75, 1.15], [0.82, 0.86, 1, 1]] as const) {
      for (let t = 0; t < seconds; t += (1 / 26) * (0.96 + random() * 0.08)) {
        const size = loud * Math.sin((Math.PI * t) / seconds) ** 0.6;
        strike(out, at + t, [[92 * pitch, 1, 0.045], [178 * pitch, 0.9, 0.035], [327 * pitch, 0.6, 0.026], [604 * pitch, 0.25, 0.016]], size * (0.8 + random() * 0.4));
        noise(out, random, { at: at + t, seconds: 0.02, loud: size * 0.6, low: 150, high: 1100 });
      }
    }
  }) },
  snore: { peak: 0.24, takes: 2, make: scene(1.5, (out, random) => {
    noise(out, random, { seconds: 0.6, loud: 1.2, low: 250, high: [[0, 700], [1, 1500]], shape: [[0, 0], [0.7, 1], [1, 0]] });
    for (let t = 0.05; t < 0.55; t += 1 / 34) strike(out, t, [[140, 1, 0.03], [310, 0.5, 0.02]], 0.35 * Math.sin((Math.PI * t) / 0.6));
    voice(out, random, { at: 0.8, seconds: 0.6, loud: 0.12, breath: 1.2, pitch: [[0, 900], [1, 620]], mouth: [[0, 900, 1800, 3000], [1, 600, 1300, 2700]], shape: [[0, 0], [0.2, 1], [1, 0]] });
  }) },

  /** The arena's audience. No words, and no real event was recorded. */
  crowd_cheer: { peak: 0.42, takes: 2, make: scene(2.9, (out, random) => {
    calling(out, random, 34, 1.1, [[0, 210], [0.25, 330], [0.6, 310], [1, 220]], [[0, 420, 1500, 2600], [0.25, 760, 1350, 2600], [1, 620, 1150, 2500]]);
    clapping(out, random, 260, 5, swell);
    noise(out, random, { seconds: 2.8, loud: 4, low: 400, high: 1700, shape: [[0, 0], [0.12, 1], [0.45, 0.8], [1, 0]] });
  }) },
  crowd_woo: { peak: 0.4, takes: 2, make: scene(2.5, (out, random) => {
    calling(out, random, 26, 0.8, [[0, 230], [0.35, 430], [0.7, 400], [1, 250]], [[0, 330, 800, 2400], [0.4, 440, 980, 2500], [1, 320, 760, 2300]]);
    clapping(out, random, 120, 5, swell);
    noise(out, random, { seconds: 2.4, loud: 2.6, low: 350, high: 1300, shape: [[0, 0], [0.15, 1], [0.45, 0.7], [1, 0]] });
  }) },
  /** "Ohh!" as a trophy hits the floor. */
  crowd_gasp: { peak: 0.36, takes: 2, make: scene(1.7, (out, random) => {
    calling(out, random, 22, 0.18, [[0, 330], [0.2, 300], [1, 190]], [[0, 520, 950, 2500], [0.4, 460, 860, 2400], [1, 380, 760, 2300]]);
    noise(out, random, { seconds: 1.2, loud: 1.6, low: 400, high: 1600, shape: [[0, 0], [0.08, 1], [0.4, 0.5], [1, 0]] });
  }) },
  applause: { peak: 0.38, takes: 2, make: scene(3, (out, random) => {
    clapping(out, random, 620, 5, swell);
    noise(out, random, { seconds: 2.9, loud: 1.3, low: 500, high: 2200, shape: [[0, 0], [0.15, 1], [0.5, 0.7], [1, 0]] });
  }) },

  /** Console sounds that belong to the music: a save, a new mood, the end of a round. */
  blip: { peak: 0.24, takes: 1, make: scene(0.17, (out) => { pulse(out, 0, 0.06, 880, 0.25, 1); pulse(out, 0.055, 0.11, 1318.5, 0.25, 1); }) },
  rise: { peak: 0.34, takes: 1, make: scene(0.55, (out) => [0, 4, 7, 12, 16, 19].forEach((n, i) => pulse(out, i * 0.06, i === 5 ? 0.24 : 0.07, 440 * semitones(n), 0.25, 1))) },
  /** The manga page: a blade runs across the window. */
  slash: { peak: 0.62, takes: 2, make: scene(0.5, (out, random) => {
    noise(out, random, { seconds: 0.15, loud: 2.4, rise: 0.002, low: [[0, 900], [0.5, 3200], [1, 1600]], high: [[0, 3500], [0.4, 11000], [1, 5000]], shape: [[0, 0], [0.25, 1], [1, 0]] });
    // The steel sings on after the cut.
    strike(out, 0.02, spot([[3120, 1, 0.16], [4685, 0.8, 0.13], [6240, 0.5, 0.1], [7910, 0.35, 0.07]], random), 0.55);
  }) },
  /** The word hits the page: a deep drum that falls, a crack on top, and the hall around it. */
  slam: { peak: 0.88, takes: 1, make: scene(0.95, (out, random) => {
    for (let i = 0; i < 9; i++) strike(out, i * 0.011, [[150 - i * 12, 1, 0.05 + i * 0.024], [300 - i * 22, 0.5, 0.04]], 1.1 - i * 0.05);
    strike(out, 0, [[52, 1, 0.34], [104, 0.8, 0.24], [208, 0.35, 0.1]], 1.3);
    noise(out, random, { seconds: 0.045, loud: 2.6, rise: 0.0006, low: 300, high: 7500 });
    noise(out, random, { at: 0.01, seconds: 0.8, loud: 1.1, low: 90, high: [[0, 3800], [0.3, 1400], [1, 300]], shape: [[0, 1], [0.25, 0.5], [1, 0]] });
  }) },
  /** A power chord of the console, bent up into its note, like the title of a fighting game. */
  sting: { peak: 0.46, takes: 1, make: scene(0.85, (out) => {
    for (const [n, loud] of [[0, 1], [7, 0.75], [12, 0.7], [19, 0.35]] as const) {
      const hertz = 146.83 * semitones(n);
      pulse(out, 0, 0.05, hertz * semitones(-2), 0.25, loud);
      // Two that are not quite in tune beat against each other.
      pulse(out, 0.045, 0.62, hertz, 0.25, loud);
      pulse(out, 0.045, 0.62, hertz * 1.007, 0.5, loud * 0.6);
    }
  }) },
  /** Points gone. */
  lose: { peak: 0.3, takes: 1, make: scene(0.34, (out) => notes(out, [0, -3, -8], 0.08, 0.16, 392, 0.5)) },
  /** The combo changes its colour, and falls apart. */
  combo: { peak: 0.3, takes: 1, make: scene(0.36, (out) => notes(out, [0, 7, 12, 19], 0.045, 0.18, 523.25, 0.125)) },
  combo_over: { peak: 0.22, takes: 1, make: scene(0.3, (out) => notes(out, [7, 4, 0, -5], 0.05, 0.12, 392, 0.5)) },
  /** The golden trophy appears, and is saved. */
  glitter: { peak: 0.36, takes: 1, make: scene(1.1, (out, random) => {
    [0, 4, 7, 11, 12, 16, 19, 24].forEach((n, i) => strike(out, i * 0.06, [[1046.5 * semitones(n), 1, 0.3], [2093 * semitones(n) * 1.003, 0.4, 0.16]], 0.55 + random() * 0.3));
  }) },
  fanfare: { peak: 0.42, takes: 1, make: scene(1.05, (out) => {
    for (const [at, seconds, n] of [[0, 0.09, 0], [0.1, 0.09, 0], [0.2, 0.09, 0], [0.3, 0.6, 5]] as const) for (const [up, loud] of [[0, 1], [4, 0.6], [7, 0.6]] as const) pulse(out, at, seconds, 523.25 * semitones(n + up), 0.25, loud);
  }) },

  /** The result: a card turns, a line is written, and a stamp comes down on the title. */
  flip: { peak: 0.36, takes: 1, make: scene(0.34, (out, random) => {
    noise(out, random, { seconds: 0.3, loud: 1.6, low: [[0, 400], [0.5, 1400], [1, 600]], high: [[0, 1800], [0.5, 6000], [1, 2400]], shape: [[0, 0], [0.45, 1], [1, 0]] });
    noise(out, random, { at: 0.27, seconds: 0.03, loud: 1.2, rise: 0.0006, low: 200, high: 2500 });
  }) },
  count: { peak: 0.16, takes: 1, make: scene(0.06, (out) => pulse(out, 0, 0.045, 1046.5, 0.25, 1)) },
  stamp: { peak: 0.55, takes: 1, make: scene(0.4, (out, random) => {
    strike(out, 0, FLOOR, 1.6);
    strike(out, 0, spot(BLOCK, random), 1);
    noise(out, random, { seconds: 0.05, loud: 1.8, rise: 0.0008, low: 90, high: 1600 });
  }) },
  ribbon: { peak: 0.3, takes: 1, make: scene(0.36, (out, random) => noise(out, random, { seconds: 0.34, loud: 1.4, low: [[0, 700], [1, 2600]], high: [[0, 2200], [1, 9000]], shape: [[0, 0], [0.7, 1], [1, 0]] })) },

  /** Pages of the menu, and a letter of a name. */
  open: { peak: 0.24, takes: 1, make: scene(0.17, (out) => notes(out, [0, 7], 0.06, 0.09, 587.33, 0.5)) },
  close: { peak: 0.22, takes: 1, make: scene(0.17, (out) => notes(out, [7, 0], 0.06, 0.09, 587.33, 0.5)) },
  key: { peak: 0.26, takes: 3, make: scene(0.08, (out, random) => {
    strike(out, 0, [[980 + random() * 160, 1, 0.012], [2300, 0.5, 0.008], [310, 0.8, 0.018]], 1);
    noise(out, random, { seconds: 0.007, loud: 0.9, rise: 0.0003, low: 900, high: 7000 });
  }) },
  no: { peak: 0.28, takes: 1, make: scene(0.3, (out) => notes(out, [0, 0], 0.13, 0.13, 196, 0.5)) },

  finish: { peak: 0.42, takes: 1, make: scene(1.6, (out) => {
    for (const [at, seconds, n] of [[0, 0.11, 0], [0.13, 0.11, 0], [0.26, 0.11, 5], [0.4, 0.2, 4], [0.64, 0.12, 7], [0.8, 0.75, 12]] as const) {
      pulse(out, at, seconds, 523.25 * semitones(n), 0.25, 1);
      pulse(out, at, seconds, 523.25 * semitones(n - (n === 5 ? 3 : 5)), 0.5, 0.45);
    }
  }) },
} satisfies Record<string, Recipe>;

export type SoundName = keyof typeof SOUNDS;

/** The same name and take always make exactly the same sound. */
export function makeSound(name: SoundName, take: number): Sound {
  const { peak, make } = SOUNDS[name] as Recipe;
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, take + 1);
  return polish(make(makeRandom(seed)), peak);
}
