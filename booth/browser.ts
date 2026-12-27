import { lstatSync } from 'node:fs';
import { join, win32 } from 'node:path';

/** Edge first, because every Windows 11 computer has it. All of them can show one page as an app. */
const WINDOWS = ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'];
const OTHERS = ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'];

/** TROPHY_CAT_BROWSER is for staff who want another one. */
export function findBrowser(platform: string, env: Record<string, string | undefined>, exists: (file: string) => boolean): string | null {
  const homes = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter((home) => home !== undefined);
  const usual = platform === 'win32' ? WINDOWS.flatMap((browser) => homes.map((home) => win32.join(home, browser))) : OTHERS;
  return [env.TROPHY_CAT_BROWSER, ...usual].find((file) => file && exists(file)) ?? null;
}

/**
 * A folder of its own keeps extensions and open tabs away from the game, and makes the browser stop with its window.
 * The leaderboard on the screen is kept in that folder too.
 */
export const windowArguments = (url: string, profile: string) => [
  `--app=${url}`, `--user-data-dir=${profile}`, '--start-maximized', '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--disable-sync',
];

/** Edge, Chrome and Brave keep one of these files while they use a profile folder. Windows removes it even after a crash. */
export const isOpen = (profile: string) => ['lockfile', 'SingletonLock'].some((lock) => lstatSync(join(profile, lock), { throwIfNoEntry: false }) !== undefined);
