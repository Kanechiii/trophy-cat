import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { findBrowser, isOpen, openerFor, profileFor, windowArguments } from '../booth/browser';
import { openBooth, settingsFor, type Booth } from '../booth/booth';
import { runApp } from '../booth/window';

describe('the browser for the app window', () => {
  const env = { 'ProgramFiles(x86)': 'C:\\Program Files (x86)', ProgramFiles: 'C:\\Program Files', LOCALAPPDATA: 'C:\\Users\\cat\\AppData\\Local' };
  const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const chrome = 'C:\\Users\\cat\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';

  it('is Edge, which comes with Windows', () => {
    expect(findBrowser('win32', env, (file) => file === edge || file === chrome)).toBe(edge);
  });

  it('is Chrome when Edge is missing, and none when both are', () => {
    expect(findBrowser('win32', env, (file) => file === chrome)).toBe(chrome);
    expect(findBrowser('win32', env, () => false)).toBeNull();
  });

  it('is the one staff chose', () => {
    expect(findBrowser('win32', { ...env, TROPHY_CAT_BROWSER: 'D:\\my browser.exe' }, () => true)).toBe('D:\\my browser.exe');
  });

  it('is Chrome, Edge, Brave or Chromium on a Mac, for everybody or for one user', () => {
    const everybody = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    const oneUser = '/Users/cat/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
    expect(findBrowser('darwin', { HOME: '/Users/cat' }, (file) => file === everybody || file === oneUser)).toBe(everybody);
    expect(findBrowser('darwin', { HOME: '/Users/cat' }, (file) => file === oneUser)).toBe(oneUser);
  });

  it.each(['/usr/bin/google-chrome-stable', '/usr/bin/microsoft-edge', '/usr/bin/brave-browser', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'])('is %s on Linux', (browser) => {
    expect(findBrowser('linux', {}, (file) => file === browser)).toBe(browser);
  });

  it('is the usual one, such as Safari or Firefox, when there is no other or staff want it', () => {
    expect(findBrowser('darwin', { HOME: '/Users/cat' }, () => false)).toBeNull();
    expect(findBrowser('linux', { TROPHY_CAT_BROWSER: 'default' }, () => true)).toBeNull();
    expect(['darwin', 'linux', 'win32'].map(openerFor)).toEqual(['open', 'xdg-open', null]);
  });

  it('keeps its window beside the scores, except Chromium from Snap, which may not write there', () => {
    expect(profileFor('/usr/bin/google-chrome', '/home/cat/data', '/home/cat')).toBe(join('/home/cat/data', 'window'));
    expect(profileFor('/snap/bin/chromium', '/home/cat/data', '/home/cat')).toBe(join('/home/cat', 'snap', 'chromium', 'common', 'trophy-cat'));
  });

  it('opens as a window of its own, apart from the browser people use', () => {
    const list = windowArguments('http://localhost:4180', 'D:\\trophy cat\\data\\window');
    expect(list).toContain('--app=http://localhost:4180');
    expect(list).toContain('--user-data-dir=D:\\trophy cat\\data\\window');
  });
});

it('knows from the browser\'s own lock whether its window is open', () => {
  const profile = mkdtempSync(join(tmpdir(), 'trophy-cat-window-'));
  expect(isOpen(profile)).toBe(false);
  writeFileSync(join(profile, 'lockfile'), '');
  expect(isOpen(profile)).toBe(true);
  rmSync(join(profile, 'lockfile'));
  expect(isOpen(profile)).toBe(false);
  if (process.platform !== 'win32') {
    // There it is a link that names the process, and a crash leaves it behind.
    const link = join(profile, 'SingletonLock');
    symlinkSync(`booth-${process.pid}`, link);
    expect(isOpen(profile)).toBe(true);
    rmSync(link);
    symlinkSync('booth-99999999', link);
    expect(isOpen(profile)).toBe(false);
  }
  rmSync(profile, { recursive: true });
});

describe('where the scores are', () => {
  const installed = (path: string) => path === resolve('program', 'installed');

  it('is the project folder for a copy of the repository', () => {
    expect(settingsFor('project', {}, () => false).file).toBe(resolve('project', 'data', 'trophy-cat.db'));
  });

  it('is outside the program for the downloaded app, so an update cannot remove them', () => {
    const local = join('home', 'AppData', 'Local');
    const { folder, file } = settingsFor('program', { LOCALAPPDATA: local }, installed, 'win32', 'home');
    expect(folder).toBe(resolve('program', 'dist'));
    expect(file).toBe(resolve(local, 'Trophy Cat', 'trophy-cat.db'));
  });

  it('is where a Mac and Linux keep such files', () => {
    expect(settingsFor('program', {}, installed, 'darwin', 'home').file).toBe(resolve('home', 'Library', 'Application Support', 'Trophy Cat', 'trophy-cat.db'));
    expect(settingsFor('program', {}, installed, 'linux', 'home').file).toBe(resolve('home', '.local', 'share', 'trophy-cat', 'trophy-cat.db'));
    expect(settingsFor('program', { XDG_DATA_HOME: 'elsewhere' }, installed, 'linux', 'home').file).toBe(resolve('elsewhere', 'trophy-cat', 'trophy-cat.db'));
  });
});

describe('the app', () => {
  let place = '';
  let port = 0;
  let booth: Booth | undefined;
  const settings = () => ({ folder: join(place, 'dist'), file: join(place, 'data', 'test.db'), port });
  const answers = () => fetch(`http://localhost:${port}/`).then((answer) => answer.ok, () => false);

  const isFree = (wanted: number) => new Promise<boolean>((done) => {
    const probe = createServer().once('error', () => done(false));
    probe.listen(wanted, '127.0.0.1', () => probe.close(() => done(true)));
  });
  /**
   * One that is free, and the next one too. Asking the system for any port is not enough: Windows hands them out in order,
   * so another test that runs at the same moment could get the next one. No system hands out these low ones by itself.
   */
  async function freePort() {
    for (;;) {
      const wanted = 20_000 + Math.floor(Math.random() * 10_000);
      if ((await isFree(wanted)) && (await isFree(wanted + 1))) return wanted;
    }
  }

  beforeEach(async () => {
    place = mkdtempSync(join(tmpdir(), 'trophy-cat-app-'));
    mkdirSync(join(place, 'dist'));
    writeFileSync(join(place, 'dist', 'index.html'), '<head></head>');
    port = await freePort();
  });
  afterEach(async () => {
    await booth?.close();
    booth = undefined;
    rmSync(place, { recursive: true });
  });

  /** A browser like the real ones. `page` keeps the connection that an open page keeps. */
  const page = async (url: string) => {
    const closing = new AbortController();
    const answer = await fetch(`${url}/open`, { signal: closing.signal });
    void answer.text().catch(() => {});
    return () => closing.abort();
  };
  const quick = { look: 10, start: 400, end: 150 };
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  it('has the database ready before the window opens, and stops when it closes', async () => {
    let ready = false;
    let open = true;
    await runApp(settings(), async (url) => {
      ready = existsSync(settings().file) && (await (await fetch(url)).text()).includes('trophy-cat-booth');
      setTimeout(() => (open = false), 50);
    }, () => open, quick);
    expect([ready, await answers()]).toEqual([true, false]);
  });

  it('goes on when the browser hands the window to another process and the lock comes late', async () => {
    let open = false;
    const app = runApp(settings(), async () => void setTimeout(() => (open = true), 200), () => open, quick);
    await pause(350);
    expect(await answers()).toBe(true);
    open = false;
    await app;
    expect(await answers()).toBe(false);
  });

  it('goes on while a page is open, also when the browser shows no lock at all', async () => {
    let close = () => {};
    const app = runApp(settings(), async (url) => void (close = await page(url)), () => false, quick);
    await pause(700);
    expect(await answers()).toBe(true);
    close();
    await app;
    expect(await answers()).toBe(false);
  });

  it('goes on when the window is closed and opened again at once', async () => {
    let open = true;
    const app = runApp(settings(), async () => {}, () => open, quick);
    await pause(100);
    open = false;
    await pause(60);
    open = true;
    await pause(300);
    expect(await answers()).toBe(true);
    open = false;
    await app;
  });

  it('uses the one that is running, and takes over when that one stops', async () => {
    booth = await openBooth(settings());
    const opened: string[] = [];
    let open = true;
    const app = runApp(settings(), async (url) => void opened.push(url), () => open, quick);
    await pause(100);
    expect(opened).toEqual([booth.url]);
    await booth.close();
    booth = undefined;
    await pause(200);
    expect(await answers()).toBe(true);
    open = false;
    await app;
  });

  it('takes the next address when another program has its own', async () => {
    const other = createServer((_, response) => response.end('something else'));
    await new Promise<void>((done) => other.listen(port, '127.0.0.1', done));
    const opened: string[] = [];
    await runApp(settings(), async (url) => void opened.push(url), () => false, quick);
    expect(opened).toEqual([`http://localhost:${port + 1}`]);
    other.closeAllConnections();
    await new Promise((done) => other.close(done));
  });

  it('says what to do when the game was never built', async () => {
    rmSync(join(place, 'dist', 'index.html'));
    await expect(openBooth(settings())).rejects.toThrow('npm run app:install');
  });
});

it('has an icon with every size Windows asks for', () => {
  const icon = readFileSync(new URL('../booth/trophy-cat.ico', import.meta.url));
  const sizes = Array.from({ length: icon.readUInt16LE(4) }, (_, i) => icon[6 + 16 * i]! || 256);
  expect(sizes).toEqual([16, 24, 32, 48, 64, 128, 256]);
});

it('has an icon with the sizes a Mac asks for, and one for Linux', () => {
  const icon = readFileSync(new URL('../booth/trophy-cat.icns', import.meta.url));
  expect([icon.toString('latin1', 0, 4), icon.readUInt32BE(4)]).toEqual(['icns', icon.length]);
  const pictures: Record<string, number> = {};
  for (let at = 8; at < icon.length; at += icon.readUInt32BE(at + 4)) pictures[icon.toString('latin1', at, at + 4)] = icon.readUInt32BE(at + 8 + 16);
  expect(pictures).toEqual({ ic11: 32, ic12: 64, ic07: 128, ic08: 256, ic09: 512, ic10: 1024 });
  expect(readFileSync(new URL('../booth/trophy-cat.png', import.meta.url)).readUInt32BE(16)).toBe(256);
});
