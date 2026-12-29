// Plays the finished web page in a real browser, the way a visitor would. Run it with: npm run check:page
// It checks the files in dist from a folder like the one on GitHub Pages, or a page that is online: npm run check:page -- https://...
// It uses Chrome from this computer. CHROME=/path/to/chrome names another one.
import { mkdirSync } from 'node:fs';
import { click, expect, finish, holdGame, launch, mode, ready, servePage, until } from './browser.mjs';

const PICTURES = 'release/page-check';
const online = process.argv[2];

const server = online ? null : await servePage();
const address = online ?? server.address;
mkdirSync(PICTURES, { recursive: true });

const browser = await launch();

/** A new visitor. Nothing in the page is changed: this only takes hold of the game while Phaser makes it. */
async function visit(size = { width: 1280, height: 720 }) {
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('response', (response) => response.status() >= 400 && faults.push(`${response.status()} ${response.url()}`));
  page.on('requestfailed', (request) => faults.push(`no answer for ${request.url()}`));
  await holdGame(page);
  return { context, page, faults };
}

const problem = (page) => page.evaluate(() => document.getElementById('problem')?.textContent ?? '');

async function wholeRound() {
  const { context, page, faults } = await visit();
  await page.goto(address);
  await ready(page);
  expect(!(await page.locator('#loading').count()), 'the loading screen made way for the game');
  await page.screenshot({ path: `${PICTURES}/1-start.png` });
  await click(page, { x: 240, y: 153 });
  await page.waitForFunction(() => window.checked.scene.getScene('landing').state === 'gone', null, { timeout: 10_000 });
  await click(page, { x: 240, y: 200 });
  await until(page, 'round', 10);
  await page.evaluate(() => {
    const times = (window.waits = []);
    let last = performance.now();
    const note = (now) => {
      times.push(now - last);
      last = now;
      requestAnimationFrame(note);
    };
    requestAnimationFrame(note);
  });

  const moods = new Set();
  const began = Date.now();
  while (Date.now() - began < 200_000) {
    const now = await page.evaluate(() => {
      const play = window.checked.scene.getScene('play');
      const { trophies, clock, mood } = play.round.state;
      const falling = trophies.find((trophy) => trophy.phase === 'falling' && trophy.time > 0.2) ?? (clock.phase === 'falling' ? clock : null);
      return { mode: play.mode, mood, target: falling && { x: falling.x, y: falling.y } };
    });
    if (now.mode !== 'round') break;
    if (!moods.has(now.mood)) await page.screenshot({ path: `${PICTURES}/2-mood-${now.mood}.png` });
    moods.add(now.mood);
    if (now.target) await click(page, now.target);
    await page.waitForTimeout(60);
  }
  const { saved, score, times } = await page.evaluate(() => {
    const { state } = window.checked.scene.getScene('play').round;
    return { saved: state.saved, score: state.score, times: window.waits.sort((a, b) => a - b) };
  });
  await page.screenshot({ path: `${PICTURES}/3-time.png` });
  await until(page, 'result', 10);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${PICTURES}/4-result.png` });
  expect((await mode(page)) === 'result', `a round ran to its result after ${Math.round((Date.now() - began) / 1000)} seconds, with ${saved} saved and ${score} points`);
  expect(moods.size >= 4, `the cat went through ${moods.size} of its 5 moods`);
  const at = (share) => Math.round(times[Math.floor((times.length - 1) * share)]);
  // The computers that run this have no graphics card, so this only catches a game that really stands still.
  expect(at(0.5) <= 50 && at(1) < 2000, `the picture moved every ${at(0.5)} ms, 99 of 100 within ${at(0.99)} ms, and the longest wait was ${at(1)} ms`);
  await until(page, 'nap', 60);
  expect(true, 'the page went back to waiting for the next player by itself');
  await click(page, { x: 240, y: 200 });
  await until(page, 'round', 10);
  expect((await page.evaluate(() => window.checked.scene.getScene('play').round.state.score)) === 0, 'the next round began at zero');
  await page.reload();
  await ready(page);
  expect(!(await problem(page)), 'the page came back after a reload in the middle of a round');
  expect(!faults.length, `nothing failed on the way ${faults.slice(0, 5).join(', ')}`);
  await context.close();
}

async function secondScreen() {
  const { context, page, faults } = await visit();
  await page.goto(`${address}?screen=leaderboard`);
  await page.waitForFunction(() => window.checked?.scene.isActive('crowd'), null, { timeout: 60_000 });
  await page.waitForTimeout(1000);
  expect(!(await problem(page)) && !faults.length, `the second screen opened ${faults.slice(0, 5).join(', ')}`);
  await context.close();
}

/** The loading screen as a visitor on a slow line sees it: there from the start, and the line only grows. */
async function loading() {
  const { context, page, faults } = await visit();
  let let_go;
  const held = new Promise((ready) => (let_go = ready));
  await page.route('**/assets/art.bin*', async (route) => {
    await held;
    await route.continue();
  });
  await page.addInitScript(() => {
    const seen = (window.percents = []);
    const note = () => {
      const now = document.getElementById('loading')?.getAttribute('aria-valuenow');
      if (now !== null && now !== undefined && now !== seen.at(-1)) seen.push(now);
      requestAnimationFrame(note);
    };
    requestAnimationFrame(note);
  });
  await page.goto(address);
  await page.waitForFunction(() => window.percents.length > 5, null, { timeout: 20_000 });
  await page.screenshot({ path: `${PICTURES}/0-loading.png` });
  expect(await page.evaluate(() => window.percents.at(-1) < 40), 'the loading screen shows while the art is on its way');
  let_go();
  await ready(page);
  const percents = (await page.evaluate(() => window.percents)).map(Number);
  expect(percents.at(-1) === 100 && percents.every((p, i) => !i || p > percents[i - 1]), `the line ran from ${percents[0]} to ${percents.at(-1)} percent and never back`);
  expect(!faults.length, `nothing failed while loading ${faults.slice(0, 5).join(', ')}`);
  await context.close();
}

/** Every piece of art gets no answer the first time, a busy server the second time, and half of it the third time. */
async function badConnection() {
  const { context, page } = await visit();
  const asked = new Map();
  let pages = 0;
  page.on('framenavigated', () => pages++);
  await page.route('**/assets/art.*', async (route) => {
    const url = route.request().url();
    const times = (asked.get(url) ?? 0) + 1;
    asked.set(url, times);
    if (times === 1) return route.abort();
    if (times === 2) return route.fulfill({ status: 503 });
    if (times > 3) return route.continue();
    const whole = await (await route.fetch()).body();
    return route.fulfill({ status: 200, body: whole.subarray(0, whole.length / 2) });
  });
  await page.goto(address);
  await ready(page);
  expect(pages === 1 && !(await problem(page)) && [...asked.values()].every((times) => times === 4), `a bad connection only made it slower (${pages} page load, ${[...asked.values()].join(' and ')} tries)`);
  await context.close();
}

/** Old art from an earlier visit must never mix with a newer game, so every piece carries the version of the art. */
async function versions() {
  const { context, page } = await visit();
  const [plain, all] = [[], []];
  page.on('request', (request) => {
    if (request.url().startsWith('http')) all.push(request.url());
    if (/\/art\./.test(request.url()) && !/\?v=\w+$/.test(request.url())) plain.push(request.url());
  });
  await page.goto(address);
  await ready(page);
  expect(!plain.length, `every piece of art carries its version ${plain.slice(0, 2).join(', ')}`);
  // Hundreds of small files once stopped the game online, because it needs every one of them.
  expect(all.length <= 6, `the game came in ${all.length} requests`);
  await context.close();
}

/** Turns "it took too long" into a finding, so the other checks still run. */
const run = (check) => check().catch((error) => expect(false, `${check.name}: ${error.message.split('\n')[0]}`));
try {
  await Promise.all([secondScreen, loading, badConnection, versions].map(run));
  await run(wholeRound);
} finally {
  await browser.close();
  server?.close();
}
finish();
