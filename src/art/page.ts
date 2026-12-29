import { CUT_IN, type Force } from '../game/cutin';

/**
 * A manga page with speed lines, cut by two slanted gutters, in a frame with slanted sides. It is made pixel by pixel in the
 * colours of `art/source/pixelkit.py`: once as a still, and then every frame copies slanted parts of the still to where
 * they are at that moment and adds the lines that fly outwards.
 */
export type Page = {
  width: number;
  height: number;
  still: Uint32Array;
  /** Where each row of the frame begins and ends. */
  sides: (y: number) => [number, number];
  /** From the middle line to a gutter, and to the farthest corner. Measured straight down. */
  band: number;
  corner: number;
  streaks: Streak[];
  force: Force;
};
type Streak = { angle: number; from: number; speed: number; long: number; thick: number; coloured: boolean };

const colour = (hex: string) => {
  const n = parseInt(hex, 16);
  // A picture's bytes run red, green, blue, alpha, which is the other way round as one number.
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const INK = colour('04121c');
const COAL = colour('12293d');
const SLATE = colour('28475f');
const WHITE = colour('ffffff');
const FROST = colour('cdf1fd');
const SHADE = colour('b4d9ea');
const DEEP = colour('7fb4d0');
/** One accent for each page: blue, dark blue, pink, red and gold, like the letters on it. */
export const ACCENTS = ['00aeef', '0083c4', 'ff9db0', 'e5394e', 'ffd23f'].map(colour);

const TAU = Math.PI * 2;
const GUTTER = 7;
/** Between two rows of the printed dots. */
const DOTS = 4;
/** The ink and the white line round the page. */
const FRAME = { ink: 2, white: 3, inner: 1 };
/** How far the sides of the frame lean, for every pixel down. */
const LEAN = 0.5;

/** The same numbers every time, so a page always looks the same. */
function chance(seed: number) {
  let n = seed;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 2 ** 32;
  };
}

/** Rays round a point: for every direction, what is there and from how far out. */
type Ray = { light: boolean; tip: number };
const STEPS = 2048;
function rays(random: () => number, pairs: number, light: number, tip: () => number): Ray[] {
  const list = Array.from<Ray>({ length: STEPS }).fill({ light: false, tip: 0 });
  const wide = STEPS / pairs;
  for (let i = 0; i < pairs; i++) {
    const middle = (i + 0.5 + (random() - 0.5) * 0.45) * wide;
    const half = (wide * light * (0.55 + random() * 0.8)) / 2;
    const ray = { light: true, tip: tip() };
    for (let k = Math.round(middle - half); k < middle + half; k++) list[(k + STEPS) % STEPS] = ray;
  }
  return list;
}

export function makePage(width: number, height: number, force: Force): Page {
  const random = chance(force * 7919);
  const [cx, cy] = [width / 2, height / 2];
  const corner = cy + cx / 2;
  const band = Math.round(corner * 0.6);
  const reach = Math.hypot(cx, cy);
  const wedges = rays(random, 9 + force, 0.62, () => 0);
  // Thin lines that come in from the edge and stop short of the middle.
  const lines = rays(random, 46 + force * 6, 0.3, () => 0.34 + random() * 0.5);
  const flanks = rays(random, 74, 0.8, () => random() * 0.35);
  const accent = ACCENTS[force - 1]!;
  const still = new Uint32Array(width * height);
  const sides = (y: number): [number, number] => [Math.floor((height - 1 - y) * LEAN), width - Math.floor(y * LEAN)];
  const edge = FRAME.ink + FRAME.white + FRAME.inner;

  for (let y = 0; y < height; y++) {
    const dy = y + 0.5 - cy;
    const [first, end] = sides(y);
    for (let x = first; x < end; x++) {
      const inside = Math.min(y, height - 1 - y, x - first, end - 1 - x);
      if (inside < edge) {
        still[y * width + x] = inside >= FRAME.ink && inside < FRAME.ink + FRAME.white ? WHITE : INK;
        continue;
      }
      const dx = x + 0.5 - cx;
      const across = Math.floor(dy + dx / 2);
      const off = Math.abs(across) - band;
      let c: number;
      if (off >= 0 && off < GUTTER) c = off < 1 || off >= GUTTER - 1 ? INK : WHITE;
      else {
        // The dots stand on a slanted grid, and grow with `share`.
        const [u, v] = [((x + y) % DOTS) - 1.5, ((x - y + height * DOTS) % DOTS) - 1.5];
        const dot = u * u + v * v;
        if (off < 0) {
          const far = Math.hypot(dx, dy) / reach;
          const at = Math.floor(((Math.atan2(dy, dx) + TAU) % TAU) / TAU * STEPS) % STEPS;
          const line = lines[at]!;
          if (wedges[at]!.light) {
            const size = Math.max(0, far - 0.16) * 5.5;
            c = dot < size ? SLATE : far < 0.3 ? WHITE : far < 0.55 ? SHADE : DEEP;
            if (line.light && far > line.tip) c = INK;
          } else {
            c = dot < (far - 0.3) * 2.2 ? COAL : INK;
            if (line.light && far > line.tip + 0.12) c = line.tip > 0.7 ? accent : WHITE;
          }
        } else {
          // The panels at the sides have lines of their own, which come out of the far corner of the page.
          const way = across < 0 ? 1 : -1;
          const [px, py] = [dx * way - cx * 0.55, dy * way - cy * 0.9];
          // A thin gutter splits each of them once more.
          const split = Math.floor(dy * way - (dx * way) / 2 + cy * 0.1 - cx * 0.12);
          if (split >= 0 && split < 4) c = split < 1 || split >= 3 ? INK : WHITE;
          else {
            const at = Math.floor(((Math.atan2(py, px) + TAU) % TAU) / TAU * STEPS) % STEPS;
            const side = flanks[at]!;
            const upper = split < 0;
            c = side.light ? (upper ? FROST : SHADE) : upper ? DEEP : SLATE;
            if (side.light && dot < (off / (corner - band)) * 2.6) c = upper ? SHADE : DEEP;
          }
        }
      }
      still[y * width + x] = c;
    }
  }
  const streaks = Array.from({ length: 26 + force * 8 }, (_, i) => ({
    angle: ((i + random()) / (26 + force * 8)) * TAU, from: random(), speed: 1.5 + random() * 1.3, long: 0.16 + random() * 0.24, thick: 0.8 + random() * (0.6 + force * 0.15), coloured: random() < 0.35,
  }));
  return { width, height, still, sides, band, corner, streaks, force };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Shoots in and lands softly. */
const landing = (n: number) => 1 - (1 - clamp(n)) ** 3;

/** Copies the part of the still between two slanted lines, moved by dx and dy. */
function copy({ width, height, still }: Page, out: Uint32Array, from: number, to: number, dx: number, dy: number) {
  const [cx, cy] = [width / 2, height / 2];
  for (let y = Math.max(0, -dy); y < Math.min(height, height - dy); y++) {
    // The still is slanted two pixels across for one down, so each row of a part is one run of pixels.
    const down = y + 0.5 - cy;
    const left = Math.max(0, -dx, Math.ceil(2 * (from - down) + cx - 0.5));
    const right = Math.min(width, width - dx, Math.ceil(2 * (to - down) + cx - 0.5));
    if (right > left) out.set(still.subarray(y * width + left, y * width + right), (y + dy) * width + left + dx);
  }
}

/** The bright line that opens the page, and the one that cuts it. `share` is how much of the page it has crossed. */
function slash({ width, height, force, still }: Page, out: Uint32Array, share: number, thick: number) {
  const [cx, cy] = [width / 2, height / 2];
  for (let x = 0; x < Math.min(width, Math.ceil(width * share)); x++) {
    // Thin at both ends.
    const half = thick * Math.sin(Math.PI * clamp((x / width) * 0.9 + 0.05)) + 1;
    const middle = Math.round(cy - (x - cx) / 2);
    for (let y = Math.max(0, Math.ceil(middle - half - 3)); y < Math.min(height, middle + half + 3); y++) {
      if (!still[y * width + x]) continue;
      const off = Math.abs(y - middle);
      out[y * width + x] = off <= half ? WHITE : off <= half + 2 ? ACCENTS[force - 1]! : INK;
    }
  }
}

/** The bright edges of the two halves. */
const EDGE = 4;
function edges({ width, height, force, still }: Page, out: Uint32Array, gap: number) {
  const [cx, cy] = [width / 2, height / 2];
  for (let x = 0; x < width; x++) {
    const middle = cy - (x + 0.5 - cx) / 2;
    for (let i = 0; i < EDGE; i++) {
      for (const y of [Math.floor(middle - gap) - i, Math.floor(middle + gap) + i]) {
        if (y >= 0 && y < height && still[y * width + x]) out[y * width + x] = i < 2 ? WHITE : i < 3 ? ACCENTS[force - 1]! : INK;
      }
    }
  }
}

function fly(page: Page, out: Uint32Array, seconds: number, band: number) {
  const { width, height, streaks, force, sides } = page;
  const edge = FRAME.ink + FRAME.white + FRAME.inner;
  const [cx, cy] = [width / 2, height / 2];
  const reach = Math.hypot(cx, cy);
  for (const s of streaks) {
    const head = 0.24 + ((s.from + seconds * s.speed) % 1) * 1.1;
    const [cos, sin] = [Math.cos(s.angle), Math.sin(s.angle)];
    for (let r = head * reach; r < (head + s.long) * reach; r++) {
      const share = (r / reach - head) / s.long;
      const half = (s.thick * Math.sin(Math.PI * share ** 0.7)) / 2;
      for (let k = -half; k <= half; k++) {
        const x = Math.floor(cx + cos * r - sin * k);
        const y = Math.floor(cy + sin * r + cos * k);
        if (y < edge || y >= height - edge) continue;
        const [first, end] = sides(y);
        if (x < first + edge || x >= end - edge || Math.abs(y + 0.5 - cy + (x + 0.5 - cx) / 2) >= band) continue;
        const at = y * width + x;
        const under = page.still[at]!;
        const dark = under === INK || under === COAL;
        out[at] = dark ? (s.coloured ? ACCENTS[force - 1]! : WHITE) : INK;
      }
    }
  }
}

/** Draws the page as it is at this moment into `out`, which has one number for each pixel. Where it is 0, the game shows. */
export function drawPage(page: Page, out: Uint32Array, seconds: number) {
  const { band, corner } = page;
  out.fill(0);
  if (seconds < CUT_IN.open) return slash(page, out, seconds / CUT_IN.open, 1 + page.force / 2);
  if (seconds < CUT_IN.cut) {
    const share = landing((seconds - CUT_IN.open) / (CUT_IN.slam - CUT_IN.open));
    const half = band * share;
    // The side panels come in from their corners and meet the band.
    const away = Math.round(((corner - band) * (1 - share)) / 2.5);
    copy(page, out, -corner - 1, -band, -away, -2 * away);
    copy(page, out, band, corner + 1, away, 2 * away);
    copy(page, out, -half, half, 0, 0);
    fly(page, out, seconds, half);
    return;
  }
  const share = clamp((seconds - CUT_IN.cut) / (CUT_IN.end - CUT_IN.cut));
  // The gap opens faster than the halves move. Rays that rush past would flicker.
  const gap = share ** 1.5 * (corner + EDGE);
  const away = Math.round(gap / 10);
  for (const way of [-1, 1]) {
    const [near, far] = [gap - away * 2.5, corner + 1];
    if (way < 0) copy(page, out, -far, -near, -away, -2 * away);
    else copy(page, out, near, far, away, 2 * away);
  }
  edges(page, out, gap);
  if (share < 0.35) slash(page, out, 1, (1 + page.force / 2) * (1 - share / 0.35));
}
