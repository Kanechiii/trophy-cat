// Plays the finished game in one browser on this computer, with its window open, and checks what differs from system to system:
// sound, full screen, the mouse in full screen, pausing, and a round up to its result. GitHub runs it on Windows, Mac and Linux.
// npm run check:browser -- <chrome, simple, edge, firefox or safari>. BROWSER=/path/to/browser names another copy of it.
// It measures the sound that the game sends to the loudspeakers. Whether it sounds good is for a person to judge.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { expect, finish, servePage } from './browser.mjs';

const name = process.argv[2] ?? 'chrome';
const PICTURES = 'release/browser-check';
mkdirSync(PICTURES, { recursive: true });

/** Runs in the page before the game. It takes hold of the game while Phaser makes it, and listens to the sound on its way to the loudspeakers. */
function probe() {
  window.faults = [];
  // Why a round may have paused by itself.
  window.breaks = [];
  document.addEventListener('visibilitychange', () => document.hidden && window.breaks.push('the page was hidden'));
  window.addEventListener('webglcontextlost', () => window.breaks.push('the graphics went away'), true);
  const fault = (what) => window.faults.push(`${Math.round(performance.now() / 1000)} s: ${what}`);
  window.addEventListener('error', (event) => fault(event.message ? `${event.message} ${event.error?.stack ?? ''}` : `no answer for ${event.target?.src}`), true);
  window.addEventListener('unhandledrejection', ({ reason }) => fault(`${reason} ${reason?.stack ?? ''}`));
  Object.defineProperty(Object.prototype, 'isBooted', {
    configurable: true,
    set(value) {
      delete Object.prototype.isBooted;
      this.isBooted = value;
      window.checked = this;
    },
  });
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...more) {
    if (!(to instanceof AudioDestinationNode)) return connect.call(this, to, ...more);
    const ear = new AnalyserNode(this.context, { fftSize: 4096 });
    window.ear = ear;
    connect.call(this, ear);
    return connect.call(ear, to);
  };
}

/** Every browser has a program for remote control, and they all speak https://www.w3.org/TR/webdriver2. GitHub's computers have them, and name the folder. */
const { CHROMEWEBDRIVER = '', EDGEWEBDRIVER = '', GECKOWEBDRIVER = '', BROWSER } = process.env;
const own = BROWSER && { binary: BROWSER };
/** GitHub's Linux computers have no graphics card, so Chrome has to calculate WebGL there. "simple" takes WebGL away, as on a computer with hardware acceleration turned off. */
const chromium = (...args) => ({ ...own, excludeSwitches: ['enable-automation'], args: ['disable-infobars', ...args, ...(process.getuid?.() === 0 ? ['no-sandbox', 'test-type'] : [])] });
const CALCULATED = process.platform === 'linux' ? ['use-angle=swiftshader', 'enable-unsafe-swiftshader'] : [];
const chrome = { driver: join(CHROMEWEBDRIVER, 'chromedriver'), browserName: 'chrome' };
const BROWSERS = {
  chrome: { ...chrome, 'goog:chromeOptions': chromium(...CALCULATED) },
  simple: { ...chrome, 'goog:chromeOptions': chromium('disable-3d-apis') },
  edge: { driver: join(EDGEWEBDRIVER, 'msedgedriver'), browserName: 'MicrosoftEdge', 'ms:edgeOptions': chromium(...CALCULATED) },
  firefox: { driver: join(GECKOWEBDRIVER, 'geckodriver'), browserName: 'firefox', 'moz:firefoxOptions': own ?? {} },
  safari: { driver: 'safaridriver', browserName: 'safari' },
};
const KEYS = { Escape: '\uE00C' };

async function openBrowser() {
  const { driver, ...wanted } = BROWSERS[name];
  // Not above 4999: fetch refuses a few ports as unsafe, and 5060 and 5061 are among them.
  const port = 4500 + Math.floor(Math.random() * 500);
  const program = spawn(driver, name === 'safari' || name === 'firefox' ? ['--port', String(port)] : [`--port=${port}`], { stdio: ['ignore', 'ignore', 'inherit'] });
  program.once('error', (error) => console.error(error.message));
  const ask = async (path, body, method = 'POST') => {
    const answer = await fetch(`http://127.0.0.1:${port}/session${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(60_000) });
    const { value } = await answer.json();
    if (!answer.ok) throw new Error(`${path}: ${value.message || value.error}`);
    return value;
  };
  let session;
  for (let i = 0; !session; i++) {
    await wait(1000);
    session = await ask('', { capabilities: { alwaysMatch: wanted } }).catch((error) => {
      if (i >= 10) throw error;
    });
  }
  const at = `/${session.sessionId}`;
  const act = (type, id, actions, more) => ask(`${at}/actions`, { actions: [{ type, id, actions, ...more }] });
  return {
    version: session.capabilities.browserVersion,
    open: (url) => ask(`${at}/url`, { url }),
    run: (work, ...args) => ask(`${at}/execute/sync`, { script: `return (${work}).apply(null, arguments)`, args }),
    click: (x, y) => act('pointer', 'mouse', [{ type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 30 }, { type: 'pointerUp', button: 0 }], { parameters: { pointerType: 'mouse' } }),
    key: (key) => act('key', 'keys', [{ type: 'keyDown', value: KEYS[key] ?? key }, { type: 'keyUp', value: KEYS[key] ?? key }]),
    picture: async (file) => writeFileSync(file, Buffer.from(await ask(`${at}/screenshot`, undefined, 'GET'), 'base64')),
    close: async () => {
      await ask(at, undefined, 'DELETE').catch(() => {});
      program.kill();
    },
  };
}

const server = await servePage(`<script>(${probe})()</script>`);
const browser = await openBrowser();
console.log(`${name} ${browser.version} on ${process.platform} ${process.arch}`);

const { run, key } = browser;
async function until(what, work, seconds = 10, ...args) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    if (await run(work, ...args)) return true;
    await wait(100);
  }
  expect(false, `${what} (waited ${seconds} seconds)`);
  return false;
}
/** A check that may need a moment. */
const soon = async (what, work, seconds, ...args) => (await until(what, work, seconds, ...args)) && expect(true, what);
const mode = (wanted) => window.checked.scene.getScene('play').mode === wanted;
async function picture(file) {
  const started = Date.now();
  await browser.picture(`${PICTURES}/${name}-${file}.png`).catch((error) => console.log(`no picture: ${error.message.split('\n')[0]}`));
  const seconds = Math.round((Date.now() - started) / 1000);
  if (seconds >= 5) console.log(`note  the picture ${file} took ${seconds} seconds`);
}

/** Clicks with the real mouse at a place given in the game's own pixels. */
async function click({ x, y }) {
  const { left, top, zoom } = await run(() => window.checked.registry.get('view'));
  await browser.click((x - left) * zoom, (y - top) * zoom);
}
/** The loudest moment within these seconds, in decibels below the most a loudspeaker can take. */
async function loudest(seconds) {
  let peak = 0;
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(50)) {
    peak = Math.max(peak, await run(() => {
      if (!window.ear || window.ear.context.state !== 'running') return 0;
      const samples = new Float32Array(window.ear.fftSize);
      window.ear.getFloatTimeDomainData(samples);
      return samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
    }));
  }
  return Math.round(20 * Math.log10(Math.max(peak, 1e-6)));
}
/** Anything quieter than this is silence. The quiet music of the waiting screen is far above it. */
const SILENT = -70;
const HEARD = -45;
/** GitHub's Windows computers have no sound device. Chrome and Edge pretend to have one, but Firefox then plays nothing on any page. */
let deaf = false;
const hears = async (what, seconds = 4) => {
  if (deaf) return;
  const level = await loudest(seconds);
  expect(level > HEARD && level <= 0, `${what}: ${level} dB`);
};
const size = () => run(() => {
  const canvas = document.querySelector('canvas').getBoundingClientRect();
  const [width, height] = [window.innerWidth, window.innerHeight];
  return { width, height, screen: [window.screen.width, window.screen.height], full: !!document.fullscreenElement, canvas: [canvas.left, canvas.top, canvas.right, canvas.bottom].map(Math.round), covered: canvas.left <= 0 && canvas.top <= 0 && canvas.right >= width - 1 && canvas.bottom >= height - 1 };
});
/** The trophy, or the clock, that is in the air now. */
const falling = () => {
  const play = window.checked.scene.getScene('play');
  const { trophies, clock, saved, mood } = play.round.state;
  const target = trophies.find((trophy) => trophy.phase === 'falling' && trophy.time > 0.2) ?? (clock.phase === 'falling' ? clock : null);
  return { mode: play.mode, saved, mood, target: target && { x: target.x, y: target.y } };
};
async function play(seconds, enough) {
  const moods = new Set();
  let now;
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(40)) {
    now = await run(falling);
    moods.add(now.mood);
    if (now.mode !== 'round' || enough?.(now)) break;
    if (now.target) await click(now.target);
  }
  return { ...now, moods: moods.size };
}

/**
 * Safari on a Mac that has just started can freeze for about 15 seconds the first time anything reads a drawing back, and a
 * picture of the window does that too. The game never reads one, so players don't meet this, but the pictures of this check
 * stopped a round in the middle. So the first reading happens here, on an empty page.
 */
async function warmUp() {
  await browser.open('about:blank');
  const started = Date.now();
  const answer = await run(() => {
    try {
      const pen = document.createElement('canvas').getContext('2d');
      pen.fillRect(0, 0, 9, 9);
      pen.getImageData(0, 0, 1, 1);
      return 'works';
    } catch (error) {
      return `fails: ${error.message}`;
    }
  });
  console.log(`note  reading a drawing back ${answer}, after ${((Date.now() - started) / 1000).toFixed(1)} seconds`);
  await picture('0-empty');
}

async function check() {
  await warmUp();
  await browser.open(server.address);
  if (!(await soon('the game starts', () => !!window.checked?.scene.getScene('landing')?.ready, 60))) {
    // Says how far it came, or nobody could tell a fault of the game from a computer that hangs.
    const far = () => run(() => ({
      percent: document.getElementById('loading')?.getAttribute('aria-valuenow'), problem: document.getElementById('problem')?.textContent, hidden: document.hidden, focus: document.hasFocus(),
      frame: window.checked?.loop.frame, state: window.checked?.scene.getScene('landing')?.state, faults: window.faults,
    }));
    console.log('note  after the wait:', JSON.stringify(await far()));
    await wait(2000);
    console.log('note  two seconds later:', JSON.stringify(await far()));
    return void (await picture('problem'));
  }
  const drawnBy = await run(() => (window.checked.renderer.gl ? 'WebGL' : 'the simple renderer'));
  // GitHub's Macs with an Intel chip have no graphics card, so WebGL is missing there, or Phaser does not get it. The game must do without it.
  const free = process.platform === 'darwin' && process.arch === 'x64';
  expect(free || (name === 'simple') === (drawnBy !== 'WebGL'), `it is drawn by ${drawnBy}`);
  const before = await size();
  expect(before.covered && !before.full, `it fills its window of ${before.width} x ${before.height}`);
  await click({ x: 240, y: 153 });
  await soon('Play opens the waiting screen', () => window.checked.scene.getScene('landing').state === 'gone');
  if (name === 'firefox' && process.platform === 'win32') {
    // A sound context that has nothing to do with the game. Without a sound device it never starts.
    await run(() => void (window.plain = new AudioContext()));
    for (let i = 0; i < 50 && !(await run(() => window.plain.state === 'running')); i++) await wait(100);
    deaf = await run(() => window.plain.state !== 'running');
    if (deaf) console.log('note  Firefox can play no sound at all on this computer, so only the rest is checked');
  }
  await hears('its quiet music plays');

  await key('m');
  await wait(400);
  const muted = await loudest(1);
  expect(muted < SILENT, `M turns the sound off: ${muted} dB`);
  await key('m');
  await hears('M turns it on again');

  await key('f');
  await soon('F fills the screen', () => !!document.fullscreenElement && window.innerWidth === window.screen.width && window.innerHeight === window.screen.height);
  // The browser tells the page about its new size in its own time, and a slow computer needs longer. The game has to fill the screen in the end.
  const started = Date.now();
  await wait(1500);
  let full = await size();
  while (!full.covered && Date.now() - started < 10000) {
    await wait(100);
    full = await size();
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  expect(full.covered, `the game covers all of ${full.width} x ${full.height}, on a screen of ${full.screen.join(' x ')} (its picture is at ${full.canvas.join(', ')} after ${seconds} seconds)`);
  await picture('1-full-screen');

  await click({ x: 240, y: 200 });
  await soon('a click starts a round', mode, 10, 'round');
  const clock = () => run(() => ({ frame: window.checked.loop.frame, round: Math.round(window.checked.scene.getScene('play').round.state.time), at: Math.round(performance.now() / 1000) }));
  const from = await clock();
  let first = await play(40, ({ saved }) => saved >= 3);
  // The Mac sometimes hides the window for a moment while it fills the screen. Then the game has to pause, and a player presses Resume.
  const paused = await run(() => window.checked.scene.isPaused('play') && window.checked.scene.getScene('menu').isOpen && window.breaks.join(', '));
  if (first.saved < 3 && paused) {
    console.log(`note  the round paused by itself, because ${paused}`);
    await click({ x: 240, y: 101 });
    first = await play(40, ({ saved }) => saved >= 3);
  }
  if (first.saved < 3) {
    const to = await clock();
    console.log(`note  the page drew ${to.frame - from.frame} frames in ${to.at - from.at} seconds, and the round went from second ${from.round} to ${to.round}`);
    console.log('note  what stopped it:', JSON.stringify(await run(() => ({ paused: window.checked.scene.isPaused('play'), menu: window.checked.scene.getScene('menu').isOpen, page: window.checked.scene.getScene('play').cutIn.up, breaks: window.breaks, hidden: document.hidden, focus: document.hasFocus() }))));
  }
  expect(first.saved >= 3, `the mouse saves trophies in full screen: ${first.saved}`);
  await hears('the round has sound');
  await picture('2-round');

  await key('Escape');
  await soon('Esc pauses the round', () => window.checked.scene.isPaused('play') && window.checked.scene.getScene('menu').isOpen);
  await wait(500);
  // Some browsers leave at the first Esc. The others show a question first.
  if ((await size()).full) await key('Escape');
  await soon('and leaves full screen', () => !document.fullscreenElement);
  await wait(1500);
  const after = await size();
  expect(after.covered && Math.abs(after.width - before.width) < 3 && Math.abs(after.height - before.height) < 3, `the window is as before: ${after.width} x ${after.height}`);
  await picture('3-pause');

  // What a browser does when headphones are pulled out or the sound device goes away.
  await run(() => void window.ear.context.close());
  await wait(300);
  await click({ x: 240, y: 101 });
  await soon('Resume goes on', () => !window.checked.scene.isPaused('play'));
  await hears('the sound comes back after its device was gone');

  const last = await play(200);
  await soon(`a round runs to its result, with ${last.saved} saved in ${last.moods} moods`, mode, 10, 'result');
  await wait(1500);
  await picture('4-result');
  // On Linux the check can also listen to the sound card itself. See desktop.sh.
  if (process.env.SOUND) {
    const recorded = readFileSync(process.env.SOUND);
    let peak = 0;
    for (let i = 44; i + 1 < recorded.length; i += 2) peak = Math.max(peak, Math.abs(recorded.readInt16LE(i)));
    const level = Math.round(20 * Math.log10(Math.max(peak, 1) / 32768));
    expect(level > HEARD, `the sound reached the sound card: ${level} dB`);
  }
  // Safari on GitHub's Mac with an Apple chip cannot read any canvas back. Phaser tries it once at the start and copes without.
  const blind = await run(() => {
    const pen = document.createElement('canvas').getContext('2d');
    pen.fillRect(0, 0, 9, 9);
    return pen.canvas.toDataURL() === 'data:,';
  });
  if (blind) console.log('note  this browser cannot read a canvas back, on any page');
  const faults = (await run(() => window.faults)).filter((fault) => !(blind && fault.includes('getImageData')));
  expect(!faults.length, `nothing failed on the way ${faults.slice(0, 5).join('\n      ')}`);
}

try {
  await check();
} catch (error) {
  expect(false, error.message.split('\n')[0]);
  await picture('problem');
} finally {
  await browser.close();
  server.close();
}
finish();
