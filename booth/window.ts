import { setTimeout } from 'node:timers/promises';
import { openBooth, PortTaken, runningAt, type Booth, type Settings } from './booth.ts';

/** Milliseconds: between two looks, for a slow computer to show the first window, and after the last sign of a window. */
const TIMES = { look: 500, start: 120_000, end: 8000 };
/** Tries the next address when another program has the usual one. */
const ADDRESSES = 5;

/** A Trophy Cat of our own, or the address of one that runs already. */
async function find(settings: Settings): Promise<{ booth?: Booth; url: string; port: number }> {
  for (let port = settings.port; ; port++) {
    try {
      const booth = await openBooth({ ...settings, port });
      return { booth, url: booth.url, port };
    } catch (error) {
      if (!(error instanceof PortTaken)) throw error;
      const url = await runningAt(port);
      if (url) return { url, port };
      if (port + 1 >= settings.port + ADDRESSES) throw error;
    }
  }
}

/**
 * Database, game and window together, until the window is closed.
 *
 * The browser that `show` starts says little about the window. It may hand it to another process and end at once, before `isOpen` can see anything.
 * So a page that is connected counts as well, and a short time without any sign changes nothing.
 */
export async function runApp(settings: Settings, show: (url: string) => Promise<void>, isOpen: () => boolean, times = TIMES, log = (_: string) => {}) {
  let { booth, url, port } = await find(settings);
  log(booth ? `ready at ${url}` : `one is running at ${url}`);
  try {
    await show(url);
    let seen = false;
    let loaded = false;
    let last = performance.now();
    for (;;) {
      const pages = booth?.pages.size ?? 0;
      if (pages > 0 || isOpen()) {
        if (!seen) log('the window is open');
        if (pages > 0 && !loaded) log('the game is on the screen');
        seen = true;
        loaded ||= pages > 0;
        last = performance.now();
      } else if (performance.now() - last > (seen ? times.end : times.start)) break;
      // The other one may have been about to stop when this window opened.
      if (!booth && !(await runningAt(port))) {
        booth = await openBooth({ ...settings, port }).catch(() => undefined);
        if (booth) log('the other one stopped, so this one goes on');
      }
      await setTimeout(times.look);
    }
    log(seen ? 'the window was closed' : 'no window came');
  } finally {
    await booth?.close();
  }
}
