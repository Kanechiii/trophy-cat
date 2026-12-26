import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { watchForFreeze } from '../src/watch';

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
