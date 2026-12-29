import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drawPage, makePage } from '../src/art/page';
import { FINALE_SIGN, signFor } from '../src/art/signs';
import { CUT_IN, FINALE_FORCE, PAGE, SHAKE_MOST, forceOf, shakeAt, wordAt, type Force } from '../src/game/cutin';
import { FLOOR_Y, HEIGHT, SHELF_Y, WIDTH } from '../src/game/screen';

const FORCES: Force[] = [1, 2, 3, 4, 5];
const { width: W, height: H } = PAGE;
const frameAt = (force: Force, seconds: number, page = makePage(W, H, force)) => {
  const out = new Uint32Array(page.width * page.height);
  drawPage(page, out, seconds);
  return out;
};
const covered = (out: Uint32Array) => out.reduce((sum, c) => sum + (c ? 1 : 0), 0) / out.length;

describe('the manga page', () => {
  it('is gone in half the time the old cloud took, and leaves time to read the word', () => {
    expect(CUT_IN.end).toBeLessThanOrEqual(1.2);
    expect(CUT_IN.cut - CUT_IN.slam).toBeGreaterThan(0.7);
  });

  it('takes about half the width at the bottom, and never covers a trophy on the shelf', () => {
    expect(PAGE.x).toBe(WIDTH / 2);
    expect(PAGE.width / WIDTH).toBeCloseTo(0.5, 1);
    expect(PAGE.y - H / 2 - SHAKE_MOST).toBeGreaterThanOrEqual(SHELF_Y);
    expect(PAGE.y + H / 2).toBeLessThanOrEqual(HEIGHT);
    expect(PAGE.y).toBeLessThan(FLOOR_Y);
  });

  it('is a frame with slanted sides and no hole while the word is up', () => {
    const page = makePage(W, H, 3);
    for (const t of [CUT_IN.slam, 0.5, CUT_IN.cut - 0.001]) {
      const out = frameAt(3, t, page);
      for (let y = 0; y < H; y++) {
        const [first, end] = page.sides(y);
        for (let x = 0; x < W; x++) if (!!out[y * W + x] !== (x >= first && x < end)) throw new Error(`${x}, ${y} at ${t}`);
      }
      expect(covered(out)).toBeGreaterThan(0.75);
    }
  });

  it('opens out of a line, and leaves the whole game free at the end', () => {
    expect(covered(frameAt(1, 0))).toBe(0);
    expect(covered(frameAt(1, CUT_IN.open - 0.001))).toBeLessThan(0.1);
    const opening = [0.06, 0.08, 0.1, CUT_IN.slam].map((t) => covered(frameAt(1, t)));
    expect(opening).toEqual([...opening].sort((a, b) => a - b));
    expect(covered(frameAt(1, CUT_IN.end))).toBe(0);
  });

  it('uses only colours of the palette', () => {
    const palette = new Set([...readFileSync('art/source/pixelkit.py', 'utf8').matchAll(/"#([0-9a-f]{6})"/g)].map((m) => m[1]));
    for (const force of FORCES) {
      const hex = [...new Set(frameAt(force, 0.5))].filter(Boolean).map((c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((n) => n.toString(16).padStart(2, '0')).join(''));
      expect(hex.filter((c) => !palette.has(c))).toEqual([]);
    }
  });

  // At most three flashes in a second, on at most a quarter of any part of the screen: the usual limit for people who react to flashing light.
  it.each(FORCES.flatMap((force) => [0, 0.004, 0.008, 0.012].map((start) => [force, start] as const)))('does not flash, with force %i and frames from %f', (force, start) => {
    const CELL = 6;
    const page = makePage(W, H, force);
    const [cols, rows] = [W / CELL, H / CELL];
    const light = (c: number) => {
      if (!c) return 0.35; // the game behind it
      const part = (n: number) => { const s = n / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * part(c & 255) + 0.7152 * part((c >> 8) & 255) + 0.0722 * part((c >> 16) & 255);
    };
    const known = new Map<number, number>();
    const last = new Float32Array(cols * rows).fill(0.35);
    // Windows as wide as a third of the screen. In each, the direction of its last change and how often that turned.
    const parts: { x: number; y: number; way: number; turns: number }[] = [];
    for (let y = 0; y + 15 <= rows; y += 1) for (let x = 0; x + 26 <= cols; x += 4) parts.push({ x, y, way: 0, turns: 0 });
    for (let t = start; t <= CUT_IN.end + 0.02; t += 1 / 60) {
      const out = frameAt(force, t, page);
      const { x: sx, y: sy } = shakeAt(t, force);
      const now = new Float32Array(cols * rows);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = out[Math.min(H - 1, Math.max(0, y - sy)) * W + Math.min(W - 1, Math.max(0, x - sx))]!;
        if (!known.has(c)) known.set(c, light(c));
        now[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]! += known.get(c)! / CELL ** 2;
      }
      // Only a clear change of something that is not bright before and after counts.
      const ways = now.map((n, i) => (Math.abs(n - last[i]!) >= 0.1 && Math.min(n, last[i]!) < 0.8 ? Math.sign(n - last[i]!) : 0));
      ways.forEach((w, i) => w && (last[i] = now[i]!));
      for (const part of parts) {
        const count = { up: 0, down: 0 };
        for (let j = 0; j < 15; j++) for (let i = 0; i < 26; i++) {
          const way = ways[(part.y + j) * cols + part.x + i]!;
          if (way) count[way > 0 ? 'up' : 'down']++;
        }
        // Rays that swap places are not a flash. The window as a whole has to get lighter or darker.
        const way = Math.sign(count.up - count.down);
        if (Math.max(count.up, count.down) / (15 * 26) >= 0.25 && way && part.way !== way) [part.way, part.turns] = [way, part.turns + 1];
      }
    }
    // A flash is there and back, so three flashes are six turns.
    expect(Math.max(...parts.map((p) => p.turns))).toBeLessThanOrEqual(6);
  });
});

describe('the word on it', () => {
  const frames = { pop: 4, hold: 6, gone: 4 };

  it('hits the page, stays, and is cut with it', () => {
    expect(wordAt(0, frames)).toBeNull();
    expect(wordAt(CUT_IN.slam, frames)).toBe('pop_0');
    expect(wordAt(CUT_IN.slam + 0.2, frames)).toBe('hold_0');
    expect(wordAt(CUT_IN.cut, frames)).toBe('gone_0');
    expect(wordAt(CUT_IN.end, frames)).toBeNull();
    const seen = new Set(Array.from({ length: 240 }, (_, i) => wordAt((i / 240) * CUT_IN.end, frames)));
    expect(seen.size).toBe(1 + 4 + 6 + 4);
  });

  it('has a drawing for every frame', () => {
    for (const sheet of [1, 2, 3, 4].map(signFor).concat(FINALE_SIGN)) {
      const { clips } = JSON.parse(readFileSync(`public/assets/sprites/${sheet}.json`, 'utf8')) as { clips: Record<string, { frames: number }> };
      expect(Object.fromEntries(Object.entries(clips).map(([clip, c]) => [clip, c.frames]))).toEqual(frames);
    }
  });

  it('hits harder with every mood, and the page is still again soon', () => {
    const jump = (force: Force) => Math.max(...Array.from({ length: 60 }, (_, i) => Math.abs(shakeAt(i / 60, force).y)));
    expect([1, 2, 3, 4].map(forceOf)).toEqual([1, 2, 3, 4]);
    expect(jump(FINALE_FORCE)).toBeGreaterThan(jump(1));
    expect(jump(FINALE_FORCE)).toBeLessThanOrEqual(SHAKE_MOST);
    expect(shakeAt(CUT_IN.slam + 0.25, FINALE_FORCE)).toEqual({ x: 0, y: 0 });
  });
});
