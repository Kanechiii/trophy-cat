import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLICK, judgeClick, settleFalse, type Falling, type Standing } from '../src/game/clicks';

const fall = (id: number, x: number, y: number, age = 0): Falling => ({ id, trail: [{ x, y, age }] });
const stand = (id: number, x: number, y: number): Standing => ({ id, x, y });

describe('saving a falling trophy', () => {
  it('saves at 36 pixels from the middle and not at 37', () => {
    expect(judgeClick(136, 100, [fall(1, 100, 100)], [])).toEqual({ kind: 'save', id: 1 });
    expect(judgeClick(137, 100, [fall(1, 100, 100)], [])).toEqual({ kind: 'nothing' });
  });

  it('measures a circle, not a box', () => {
    expect(judgeClick(130, 130, [fall(1, 100, 100)], [])).toEqual({ kind: 'nothing' });
  });

  it('counts where the trophy was up to 0.10 seconds ago', () => {
    const trail = (age: number): Falling => ({ id: 1, trail: [{ x: 100, y: 200, age: 0 }, { x: 100, y: 100, age }] });
    expect(judgeClick(100, 100, [trail(0.1)], [])).toEqual({ kind: 'save', id: 1 });
    expect(judgeClick(100, 100, [trail(0.11)], [])).toEqual({ kind: 'nothing' });
  });

  it('allows for rounding when frame times add up to 0.10', () => {
    expect(judgeClick(100, 100, [fall(1, 100, 100, 0.1 + 1e-12)], [])).toEqual({ kind: 'save', id: 1 });
  });

  it('saves the nearest of two overlapping trophies, in either order', () => {
    const near = fall(1, 110, 100);
    const far = fall(2, 130, 100);
    expect(judgeClick(100, 100, [near, far], [])).toEqual({ kind: 'save', id: 1 });
    expect(judgeClick(100, 100, [far, near], [])).toEqual({ kind: 'save', id: 1 });
  });

  it('saves a falling trophy even when a standing one is under the click', () => {
    expect(judgeClick(100, 100, [fall(1, 120, 100)], [stand(2, 100, 100)])).toEqual({ kind: 'save', id: 1 });
  });
});

describe('clicking a standing trophy', () => {
  it('may be false anywhere in the box, edges included', () => {
    for (const [x, y] of [[84, 100], [116, 100], [100, 78], [100, 122]] as const) {
      expect(judgeClick(x, y, [], [stand(3, 100, 100)])).toEqual({ kind: 'maybeFalse', id: 3 });
    }
  });

  it('is nothing just outside the box', () => {
    for (const [x, y] of [[83, 100], [117, 100], [100, 77], [100, 123]] as const) {
      expect(judgeClick(x, y, [], [stand(3, 100, 100)])).toEqual({ kind: 'nothing' });
    }
  });

  it('is forgiven within 60 pixels of a falling trophy and not at 61', () => {
    expect(judgeClick(100, 100, [fall(1, 160, 100)], [stand(3, 100, 100)])).toEqual({ kind: 'nothing' });
    expect(judgeClick(100, 100, [fall(1, 161, 100)], [stand(3, 100, 100)])).toEqual({ kind: 'maybeFalse', id: 3 });
  });
});

describe('clicking anything else', () => {
  it('does nothing with an empty shelf, empty space or an empty trail', () => {
    expect(judgeClick(100, 100, [], [])).toEqual({ kind: 'nothing' });
    expect(judgeClick(300, 20, [fall(1, 100, 100)], [stand(2, 100, 100)])).toEqual({ kind: 'nothing' });
    expect(judgeClick(100, 100, [{ id: 1, trail: [] }], [])).toEqual({ kind: 'nothing' });
  });
});

describe('settleFalse', () => {
  it('waits until 0.10 seconds, then calls it false', () => {
    expect(settleFalse(0, false)).toBe('wait');
    expect(settleFalse(0.099, false)).toBe('wait');
    expect(settleFalse(0.1, false)).toBe('false');
  });

  it('ignores a click on a trophy that then started to fall', () => {
    expect(settleFalse(0.05, true)).toBe('ignore');
    expect(settleFalse(0.1, true)).toBe('ignore');
  });
});

describe('the numbers in the art', () => {
  it('match the click areas used here', () => {
    const folder = 'public/assets/sprites/';
    const areas = readdirSync(folder)
      .filter((f) => /^trophy_.*\.json$/.test(f))
      .map((f) => JSON.parse(readFileSync(folder + f, 'utf8')).click_area)
      .filter(Boolean);
    expect(areas.length).toBeGreaterThan(0);
    for (const area of areas) {
      expect(area).toMatchObject({
        catch_circle_radius: CLICK.saveRadius,
        catch_trail_seconds: CLICK.trailSeconds,
        early_click_ignored_seconds: CLICK.settleSeconds,
        near_miss_forgiven_radius: CLICK.forgiveRadius,
        standing_box: { left: -CLICK.boxHalfWidth, right: CLICK.boxHalfWidth, top: -CLICK.boxHalfHeight, bottom: CLICK.boxHalfHeight },
      });
    }
  });
});
