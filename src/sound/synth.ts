/** Building blocks that write sound straight into numbers. No recordings are used anywhere in the game. */

export const RATE = 44100;
const TAU = Math.PI * 2;

export type Sound = Float32Array;
export type Random = () => number;
/** One way an object rings: pitch, loudness, and seconds until it has all but faded. */
export type Ring = readonly [hertz: number, loud: number, fade: number];
type Point = readonly [at: number, value: number];

export const silence = (seconds: number): Sound => new Float32Array(Math.ceil(seconds * RATE));

/** Reads a line drawn through points. Times run from 0 to 1. */
export function along(points: readonly Point[], at: number): number {
  let [t0, v0] = points[0]!;
  for (const [t1, v1] of points) {
    if (at <= t1) return t1 === t0 ? v1 : v0 + ((v1 - v0) * (at - t0)) / (t1 - t0);
    [t0, v0] = [t1, v1];
  }
  return v0;
}

/** Strikes something that rings at several pitches at once, the way real cups, blocks and bells do. */
export function strike(out: Sound, at: number, rings: readonly Ring[], loud: number) {
  const from = Math.floor(at * RATE);
  for (const [hertz, share, fade] of rings) {
    if (hertz >= RATE * 0.45) continue;
    const shrink = Math.exp(-6.9 / (fade * RATE));
    const turn = 2 * shrink * Math.cos((TAU * hertz) / RATE);
    let before = 0;
    let now = Math.sin((TAU * hertz) / RATE) * share * loud;
    const end = Math.min(out.length, from + Math.ceil(fade * RATE));
    for (let i = from; i < end; i++) {
      out[i]! += now;
      const next = turn * now - shrink * shrink * before;
      before = now;
      now = next;
    }
  }
}

type NoiseShape = { at?: number; seconds: number; loud: number; rise?: number; low: number | readonly Point[]; high: number | readonly Point[]; shape?: readonly Point[] };

/** A puff of noise between two pitches: scrapes, thuds, air and breath. */
export function noise(out: Sound, random: Random, { at = 0, seconds, loud, rise = 0.002, low, high, shape }: NoiseShape) {
  const from = Math.floor(at * RATE);
  const count = Math.min(out.length - from, Math.floor(seconds * RATE));
  const value = (v: number | readonly Point[], t: number) => (typeof v === 'number' ? v : along(v, t));
  let [a, b, c, d] = [0, 0, 0, 0];
  let keepHigh = 0;
  let keepLow = 0;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    if (i % 32 === 0) {
      keepHigh = 1 - Math.exp((-TAU * value(high, t)) / RATE);
      keepLow = 1 - Math.exp((-TAU * value(low, t)) / RATE);
    }
    // Two gentle filters each way, one after the other.
    a += keepHigh * (random() * 2 - 1 - a);
    b += keepHigh * (a - b);
    c += keepLow * (b - c);
    d += keepLow * (b - c - d);
    const size = shape ? along(shape, t) : Math.min(1, i / (rise * RATE)) * (1 - t) ** 3;
    out[from + i]! += (b - c - d) * size * loud;
  }
}

/** Mouth shapes as pitches that ring in a cat's throat. */
type Mouth = readonly [at: number, first: number, second: number, third: number];
export type Voice = {
  at?: number;
  seconds: number;
  loud: number;
  pitch: readonly Point[];
  mouth: readonly Mouth[];
  shape: readonly Point[];
  breath?: number;
  /** Rolled r's: how many a second, and how deep from 0 to 1. */
  roll?: readonly [perSecond: number, depth: number];
  /** How many overtones to add. Fewer is quicker to make. */
  overtones?: number;
  /** Roughness from 0 to 1, for growls. */
  rough?: number;
};

/** A cat's voice: throat pitches with their overtones, coloured by a mouth that opens and closes. */
export function voice(out: Sound, random: Random, v: Voice) {
  const from = Math.floor((v.at ?? 0) * RATE);
  const count = Math.min(out.length - from, Math.floor(v.seconds * RATE));
  const block = 64;
  const overtones = v.overtones ?? 26;
  let turn = 0;
  let wander = 0;
  const sizes = new Float32Array(overtones + 1);
  const targets = new Float32Array(overtones + 1);
  const air = silence(v.seconds);
  if (v.breath) noise(air, random, { seconds: v.seconds, loud: v.breath * 0.35, low: 900, high: 5200, shape: v.shape });
  for (let start = 0; start < count; start += block) {
    const t = start / count;
    const time = start / RATE;
    wander = wander * 0.93 + (random() - 0.5) * 0.012;
    const growl = v.rough ? 1 + v.rough * 0.05 * Math.sin(TAU * 31 * time) : 1;
    const hertz = along(v.pitch, t) * (1 + wander + 0.007 * Math.sin(TAU * 6.3 * time)) * growl;
    const formants = ([1, 2, 3] as const).map((k) => along(v.mouth.map((m) => [m[0], m[k]] as const), t));
    const roll = v.roll ? 1 - v.roll[1] * (0.5 + 0.5 * Math.cos(TAU * v.roll[0] * time)) : 1;
    const flutter = v.rough ? 1 - v.rough * 0.55 * (0.5 + 0.5 * Math.sin(TAU * 31 * time)) - v.rough * 0.2 * random() : 1;
    const size = along(v.shape, t) * roll * flutter * v.loud;
    for (let k = 1; k <= overtones; k++) {
      const h = hertz * k;
      const colour = formants.reduce((sum, f, i) => sum + [1, 0.95, 0.7][i]! / (1 + ((h - f) / (130 + f * 0.1)) ** 2), 0.05);
      targets[k] = h < RATE * 0.42 ? (size * colour) / k ** 0.15 : 0;
    }
    const end = Math.min(block, count - start);
    for (let i = 0; i < end; i++) {
      turn += hertz / RATE;
      let sample = 0;
      for (let k = 1; k <= overtones; k++) {
        const now = sizes[k]! + (targets[k]! - sizes[k]!) * (i / block);
        if (now > 1e-5) sample += Math.sin(TAU * turn * k) * now;
      }
      out[from + start + i]! += sample + air[start + i]! * roll;
    }
    sizes.set(targets);
  }
}

/** Adds a sound again at another speed and moment. A few voices become a crowd this way. */
export function layer(out: Sound, sound: Sound, at: number, speed: number, loud: number) {
  const from = Math.floor(at * RATE);
  const end = Math.min(out.length, from + Math.floor((sound.length - 1) / speed));
  for (let i = from; i < end; i++) {
    const place = (i - from) * speed;
    const whole = Math.floor(place);
    out[i]! += (sound[whole]! + (sound[whole + 1]! - sound[whole]!) * (place - whole)) * loud;
  }
}

/** An old console's square wave. `duty` is how much of each turn is high, which changes its colour. */
export function pulse(out: Sound, at: number, seconds: number, hertz: number, duty: number, loud: number) {
  const from = Math.floor(at * RATE);
  const count = Math.min(out.length - from, Math.floor(seconds * RATE));
  // Only overtones the speaker can play, so high notes stay clean.
  const overtones = Math.min(24, Math.floor((RATE * 0.4) / hertz));
  for (let k = 1; k <= overtones; k++) {
    const size = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty) * loud;
    for (let i = 0; i < count; i++) {
      const fade = Math.min(1, i / 90, (count - i) / 300) * (1 - (0.6 * i) / count);
      out[from + i]! += Math.cos((TAU * hertz * k * i) / RATE) * size * fade;
    }
  }
}

/** Sets the loudest point, and rounds off both ends so nothing clicks. */
export function polish(sound: Sound, peak: number): Sound {
  let most = 0;
  for (const v of sound) most = Math.max(most, Math.abs(v));
  const size = most > 0 ? peak / most : 0;
  const start = 40;
  const end = Math.min(sound.length >> 1, 700);
  for (let i = 0; i < sound.length; i++) {
    sound[i]! *= size * Math.min(1, i / start, (sound.length - 1 - i) / end);
  }
  return sound;
}
