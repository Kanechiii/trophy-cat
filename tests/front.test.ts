import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AHEAD, FRONT, FRONT_LENGTH, JUMP_SECONDS, JUMP_STEPS, VISITS, jumpAt, lookAt, nearness, sideOf, stageAt, visitSeconds, wander } from '../src/game/front';
import { ROUND, Round } from '../src/game/round';
import { SHELF_Y, SLOTS } from '../src/game/screen';
import { BOARD_SECONDS, showingAt } from '../src/game/waiting';

type Sheet = { fps: number; cell: number[]; clips: Record<string, { frames: number; loop: boolean }>; pivot_pixels_from_top_left: [number, number]; frames: { spriteSourceSize: { x: number; w: number } }[] };
const read = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8')) as Sheet;
const [body, paws, glass] = ['cat_front', 'cat_front_paws', 'cat_front_glass'].map(read) as [Sheet, Sheet, Sheet];

describe.each([0, 1])('visit %i to the glass', (visit) => {
  const times = Array.from({ length: Math.floor(visitSeconds(visit) / 0.01) }, (_, i) => i * 0.01);

  it('starts and ends on the desk, and is at the glass in between', () => {
    const seen = times.map((time) => stageAt(visit, time)).map((stage) => (stage.at === 'air' ? stage.way : stage.clip));
    const order = seen.filter((name, i) => name !== seen[i - 1]);
    expect(order.slice(0, 3)).toEqual(['wake', 'come', 'land']);
    expect(order.slice(-3)).toEqual(['back', 'arrive', 'lie']);
    expect(order.length).toBeGreaterThan(8);
  });

  it('never jumps from one place to another', () => {
    const near = times.map((time) => nearness(stageAt(visit, time)));
    near.slice(1).forEach((now, i) => expect(Math.abs(now - near[i]!)).toBeLessThanOrEqual(0.01 / JUMP_SECONDS + 1e-6));
  });

  it('looks ahead before every other move, which all start there', () => {
    for (const [i, move] of VISITS[visit]!.entries()) if (move.clip === 'tap' || move.clip === 'sniff' || move.clip === 'slide') expect(VISITS[visit]![i - 1]!.clip).toBe('watch');
    expect(VISITS[visit]!.at(-1)!.clip).toBe('watch');
  });
});

it('gives every move the time its drawing takes', () => {
  const seconds = (sheet: Sheet, clip: string) => sheet.clips[clip]!.frames / sheet.fps;
  for (const side of ['left', 'right']) for (const clip of ['tap', 'swat'] as const) expect(FRONT_LENGTH[clip]).toBeCloseTo(seconds(paws, `${clip}_${side}`));
  for (const clip of ['sniff', 'slide'] as const) expect(FRONT_LENGTH[clip]).toBeCloseTo(seconds(glass, clip));
  expect(FRONT_LENGTH.land).toBeCloseTo(seconds(body, 'land'));
  expect(FRONT_LENGTH.wake).toBeCloseTo(seconds(read('cat_moods'), 'wake'));
  expect(FRONT_LENGTH.arrive).toBeCloseTo(seconds(read('cat_moods'), 'arrive'));
});

it('has a drawing for every size of the jump, both ways', () => {
  expect(body.clips.come!.frames).toBe(JUMP_STEPS);
  expect(body.clips.back!.frames).toBe(JUMP_STEPS);
  expect(jumpAt(0)).toEqual({ step: 0, y: SHELF_Y });
  expect(jumpAt(1)).toEqual({ step: JUMP_STEPS - 1, y: FRONT.y });
});

it('has five looks that can take over from each other at any frame', () => {
  const looks = [0, 1, 2, 3, 4].map((k) => body.clips[`watch_${k}`]!);
  for (const look of looks) expect(look).toMatchObject({ loop: true, frames: looks[0]!.frames });
  expect([-900, 100, FRONT.x, 380, 900].map(lookAt)).toEqual([0, 0, AHEAD, 4, 4]);
  for (let time = 0; time < 9; time += 0.1) expect(Math.abs(wander(time + 0.1) - wander(time))).toBeLessThanOrEqual(1);
});

it('taps on the side of the pointer', () => {
  expect(sideOf('near', FRONT.x - 50)).toBe('left');
  expect(sideOf('near', FRONT.x + 50)).toBe('right');
  expect(sideOf('far', FRONT.x + 50)).toBe('left');
});

it('never reaches the board with the Cloud9 logo', () => {
  for (const sheet of [body, paws, glass]) {
    for (const { spriteSourceSize: { x, w } } of sheet.frames) expect(FRONT.x - sheet.pivot_pixels_from_top_left[0] + x + w).toBeLessThan(388);
  }
});

it('is back on the desk before the cat of the round does anything', () => {
  const round = new Round(1);
  for (let time = 0; time < JUMP_SECONDS + 0.1; time += ROUND.longestStep) round.step(ROUND.longestStep);
  expect(round.state.cat).toMatchObject({ clip: 'wake', x: SLOTS[3] });
});

it('has the room for itself, without the leaderboard', () => {
  expect(showingAt(BOARD_SECONDS + 1, 6).show).toEqual({ kind: 'visit', visit: 0 });
});
