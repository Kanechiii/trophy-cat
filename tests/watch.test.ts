import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { watchForFreeze, watchGraphics } from '../src/watch';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setUp() {
  const loop = { frame: 10 };
  const page = Object.assign(new EventTarget(), { document: { hidden: false }, setTimeout: (work: () => void, ms: number) => setTimeout(work, ms) });
  const onFreeze = vi.fn();
  watchForFreeze(() => loop, page as unknown as Window, onFreeze);
  return { loop, page, onFreeze, fail: () => page.dispatchEvent(new Event('error')) };
}

it('restarts once when an error stopped the picture', () => {
  const { onFreeze, fail } = setUp();
  fail();
  fail();
  vi.advanceTimersByTime(5000);
  expect(onFreeze).toHaveBeenCalledTimes(1);
});

it('leaves a game alone that still draws after an error', () => {
  const { loop, onFreeze, fail } = setUp();
  fail();
  loop.frame++;
  vi.advanceTimersByTime(5000);
  expect(onFreeze).not.toHaveBeenCalled();
});

it('does not take a hidden page for a frozen one, but looks again when it is back', () => {
  const { loop, page, onFreeze, fail } = setUp();
  page.document.hidden = true;
  fail();
  vi.advanceTimersByTime(5000);
  expect(onFreeze).not.toHaveBeenCalled();
  page.document.hidden = false;
  vi.advanceTimersByTime(500);
  loop.frame++;
  vi.advanceTimersByTime(1000);
  expect(onFreeze).not.toHaveBeenCalled();
});

function withGraphics() {
  const page = Object.assign(new EventTarget(), { setTimeout: (work: () => void, ms: number) => setTimeout(work, ms), clearTimeout: (id: number) => clearTimeout(id) });
  const [onLost, onGone] = [vi.fn(), vi.fn()];
  watchGraphics(onLost, page as unknown as Window, onGone);
  return { onLost, onGone, say: (what: 'lost' | 'restored') => page.dispatchEvent(new Event(`webglcontext${what}`)) };
}

it('pauses when the graphics are gone, and carries on when they come back', () => {
  const { onLost, onGone, say } = withGraphics();
  say('lost');
  expect(onLost).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(3000);
  say('restored');
  vi.advanceTimersByTime(60000);
  expect(onGone).not.toHaveBeenCalled();
});

it('starts again when the graphics stay away', () => {
  const { onGone, say } = withGraphics();
  say('lost');
  say('restored');
  say('lost');
  vi.advanceTimersByTime(4900);
  expect(onGone).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(onGone).toHaveBeenCalledTimes(1);
});
