import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { HEIGHT, WIDTH, fitView, phoneZoom } from '../src/game/screen';

const code = readFileSync('src/loading/phone.js', 'utf8');
const AGENTS = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1',
  chrome: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0',
  // These get the same game as a computer. The first two are phones that ask for the desktop site.
  chromeDesktopSite: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  iphoneDesktopSite: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
  tablet: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
};

function open(userAgent: string, { width = 412, height = 915, search = '', canFill = true } = {}) {
  const heard: Record<string, () => void> = {};
  const lock = vi.fn(async () => {});
  const requestFullscreen = vi.fn(async () => {});
  const classes = new Set<string>();
  const window: Record<string, unknown> = { innerWidth: width, innerHeight: height, addEventListener: (name: string, then: () => void) => (heard[name] = then) };
  const orientation = { lock, addEventListener: (_: string, then: () => void) => (heard.turn = then) };
  const document = { fullscreenElement: null as unknown, documentElement: { classList: { add: (name: string) => classes.add(name) }, ...(canFill ? { requestFullscreen } : {}) } };
  runInNewContext(code, { window, document, navigator: { userAgent }, location: { search }, screen: { orientation }, setTimeout: (then: () => void) => then() });
  return { phone: window.trophyPhone as { on: boolean; upright(): boolean }, window, document, heard, lock, requestFullscreen, classes };
}

describe('what counts as a phone', () => {
  it.each(['iphone', 'iphoneChrome', 'chrome', 'samsung', 'firefox'] as const)('%s', (name) => {
    const { phone, classes } = open(AGENTS[name]);
    expect(phone.on).toBe(true);
    expect(classes.has('phone')).toBe(true);
  });
  it.each(['chromeDesktopSite', 'iphoneDesktopSite', 'tablet', 'windows'] as const)('not %s, which never turns or fills the screen by itself', (name) => {
    const { phone, heard, classes } = open(AGENTS[name]);
    expect([phone.on, phone.upright(), classes.size, Object.keys(heard).length]).toEqual([false, false, 0, 0]);
  });
  it('leaves the second screen alone', () => expect(open(AGENTS.chrome, { search: '?screen=leaderboard' }).phone.on).toBe(false));
});

describe('full screen on a phone', () => {
  it('follows the first tap, and lays the game on its side', async () => {
    const { heard, requestFullscreen, lock } = open(AGENTS.chrome);
    heard.pointerup!();
    await Promise.resolve();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(lock).toHaveBeenCalledWith('landscape'));
  });
  it('is asked for as the phone turns, but not as it turns back', () => {
    const { heard, requestFullscreen, window } = open(AGENTS.chrome);
    heard.turn!();
    expect(requestFullscreen).not.toHaveBeenCalled();
    [window.innerWidth, window.innerHeight] = [915, 412];
    heard.turn!();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });
  it('is not asked for twice, and an iPhone without it plays on', () => {
    const full = open(AGENTS.chrome);
    full.document.fullscreenElement = {};
    full.heard.pointerup!();
    expect(full.requestFullscreen).not.toHaveBeenCalled();
    expect(() => open(AGENTS.iphone, { canFill: false }).heard.pointerup!()).not.toThrow();
  });
});

describe('the size on a phone', () => {
  const none = { left: 0, bottom: 0 };
  // Width and height in the page's pixels, held on its side, and how many screen pixels one of them has.
  const phones = [[915, 412, 2.625], [800, 360, 3], [800, 360, 2], [852, 393, 3], [734, 331, 3], [667, 375, 2], [568, 270, 2], [932, 430, 3]] as const;

  it.each(phones)('%i by %i at %f holds the whole game and uses at least 90 percent of the height', (w, h, ratio) => {
    for (const safe of [none, { left: 59, bottom: 21 }]) {
      const view = fitView(w, h, ratio, safe);
      expect(HEIGHT * view.zoom).toBeLessThanOrEqual(h - safe.bottom + 0.01);
      expect(HEIGHT * view.zoom).toBeGreaterThanOrEqual(0.9 * Math.min(h - safe.bottom, (w * HEIGHT) / WIDTH) - 0.01);
      expect(view.width * view.zoom).toBeGreaterThanOrEqual(w - 0.01);
      expect(view.height * view.zoom).toBeGreaterThanOrEqual(h - 0.01);
      expect((view.edge - view.left) * view.zoom).toBeGreaterThanOrEqual(safe.left);
    }
  });
  it('keeps whole pixels where they nearly fill the height', () => {
    expect(phoneZoom(915, 412, 2.625) * 2.625).toBeCloseTo(4);
    expect(phoneZoom(800, 360, 2) * 2).toBeCloseTo(8 / 3);
  });
  it('is the same before and after the turn', () => expect(fitView(412, 915, 2.625, none)).toEqual(fitView(915, 412, 2.625, none)));
});
