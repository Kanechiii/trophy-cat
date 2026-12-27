import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** The small script in the page itself, which has to work when the game's own script does not. */
const page = readFileSync('index.html', 'utf8');
const code = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1] ?? '';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function open(href = 'http://booth.test/cat/index.html?place=arena') {
  const shown: string[] = [];
  const dataset: Record<string, string> = {};
  const location = { href, reload: vi.fn() };
  const element = () => ({ id: '', textContent: '', setAttribute() {}, addEventListener() {}, append(...parts: { textContent: string }[]) { shown.push(...parts.map((p) => p.textContent)); } });
  const document = { documentElement: { dataset }, body: { append() {} }, createElement: element, getElementById: () => (shown.length ? {} : null) };
  const window = new EventTarget();
  new Function('window', 'document', 'location', code)(window, document, location);
  const fail = (of: object) => window.dispatchEvent(Object.assign(new Event('error'), of));
  return { shown, dataset, location, fail };
}

it('comes before the game, so it hears about everything that goes wrong', () => {
  expect(code).not.toBe('');
  expect(page.indexOf('<script>')).toBeLessThan(page.indexOf('<script type="module"'));
});

it.each(['http://booth.test/cat/index.html', 'file:///D:/booth/trophy-cat-offline.html'])('says so and tries again when the game fails in %s', (href) => {
  const { shown, location, fail } = open(href);
  fail({ filename: href });
  vi.advanceTimersByTime(1000);
  expect(shown.join(' ')).toContain('could not start');
  expect(location.reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(15000);
  expect(location.reload).toHaveBeenCalledTimes(1);
});

it('notices a game that never arrives', () => {
  const { shown } = open();
  vi.advanceTimersByTime(59000);
  expect(shown).toEqual([]);
  vi.advanceTimersByTime(1000);
  expect(shown).not.toEqual([]);
});

it('stays quiet once the game runs, which has messages of its own', () => {
  const { shown, dataset, fail } = open();
  dataset.started = '';
  fail({ filename: 'http://booth.test/cat/index.html' });
  vi.advanceTimersByTime(120000);
  expect(shown).toEqual([]);
});

it('ignores errors of a browser extension while the game is still loading', () => {
  const { shown, fail } = open();
  fail({ filename: 'chrome-extension://abc/page.js' });
  fail({ filename: '' });
  vi.advanceTimersByTime(5000);
  expect(shown).toEqual([]);
});
