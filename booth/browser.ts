import { existsSync, lstatSync, readlinkSync } from 'node:fs';
import { join, win32 } from 'node:path';

/** Edge first, because every Windows 11 computer has it. All of them can show one page as an app. */
const WINDOWS = ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'];
const MAC = ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'];
/** Snap has its own folder, and every system names Chromium differently. */
const LINUX = ['google-chrome-stable', 'google-chrome', 'microsoft-edge-stable', 'microsoft-edge', 'brave-browser', 'chromium'].map((name) => `/usr/bin/${name}`);
const SNAP = '/snap/bin/chromium';

function usual(platform: string, env: Record<string, string | undefined>): string[] {
  if (platform === 'win32') {
    const homes = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter((home) => home !== undefined);
    return WINDOWS.flatMap((browser) => homes.map((home) => win32.join(home, browser)));
  }
  if (platform === 'darwin') return MAC.flatMap((name) => ['', env.HOME ?? ''].map((home) => `${home}/Applications/${name}.app/Contents/MacOS/${name}`));
  return [...LINUX, SNAP, '/usr/bin/chromium-browser'];
}

/** TROPHY_CAT_BROWSER is for staff who want another one. With "default" the game opens in a tab of the usual browser, as it does when none of these is there. */
export function findBrowser(platform: string, env: Record<string, string | undefined>, exists: (file: string) => boolean): string | null {
  if (env.TROPHY_CAT_BROWSER === 'default') return null;
  return [env.TROPHY_CAT_BROWSER, ...usual(platform, env)].find((file) => file && exists(file)) ?? null;
}

/** The command that opens a page in the usual browser, such as Safari or Firefox. Windows always has Edge. */
export const openerFor = (platform: string) => ({ darwin: 'open', linux: 'xdg-open' })[platform] ?? null;

/** Chromium from the Snap store may only write into its own folder. */
export const profileFor = (browser: string | null, data: string, home: string) => (browser === SNAP ? join(home, 'snap', 'chromium', 'common', 'trophy-cat') : join(data, 'window'));

/**
 * A folder of its own keeps extensions and open tabs away from the game, and makes the browser stop with its window.
 * The leaderboard on the screen is kept in that folder too.
 */
export const windowArguments = (url: string, profile: string) => [
  `--app=${url}`, `--user-data-dir=${profile}`, '--start-maximized', '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--disable-sync',
];

/** The lock is a link named after the computer and the process, such as booth-1234. It stays behind after a crash, so the process has to be there too. */
function lockedByLink(link: string) {
  const owner = Number(/-(\d+)$/.exec(readlinkSync(link))?.[1]);
  try {
    return owner > 0 && process.kill(owner, 0);
  } catch {
    return false;
  }
}

/** Edge, Chrome and Brave keep a lock while they use a profile folder. Windows removes it even after a crash. On a Mac it says nothing, because a browser goes on there without a window. */
export function isOpen(profile: string) {
  const link = join(profile, 'SingletonLock');
  try {
    return existsSync(join(profile, 'lockfile')) || (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink() === true && lockedByLink(link));
  } catch {
    // It went away between the two looks.
    return false;
  }
}
