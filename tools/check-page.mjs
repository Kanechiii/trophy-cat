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
  expect(!(await page.locator('#loading').count()), 'the loading sign made way for the game');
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

/** One file in seven gets no answer or a wrong one the first time, and sometimes the second. */
async function badConnection() {
  const { context, page } = await visit();
  const asked = new Map();
  let [count, pages] = [0, 0];
  page.on('framenavigated', () => pages++);
  await page.route('**/assets/sprites/**', (route) => {
    const url = route.request().url();
    if (!asked.has(url)) asked.set(url, ++count % 7 === 1 ? 1 + (count % 2) : 0);
    const left = asked.get(url);
    if (!left) return route.continue();
    asked.set(url, left - 1);
    return count % 3 ? route.fulfill({ status: 503 }) : route.abort();
  });
  await page.goto(address);
  await ready(page);
  expect(pages === 1 && !(await problem(page)), `a bad connection only made it slower (${pages} page load)`);
  await context.close();
}

/** Old art from an earlier visit must never mix with a newer game, so every piece carries the version of the art. */
async function versions() {
  const { context, page } = await visit();
  const plain = [];
  page.on('request', (request) => request.url().includes('/sprites/') && !/\?v=\w+$/.test(request.url()) && plain.push(request.url()));
  await page.goto(address);
  await ready(page);
  expect(!plain.length, `every piece of art carries its version ${plain.slice(0, 2).join(', ')}`);
  await context.close();
}

/** Turns "it took too long" into a finding, so the other checks still run. */
const run = (check) => check().catch((error) => expect(false, `${check.name}: ${error.message.split('\n')[0]}`));
try {
  await Promise.all([secondScreen, badConnection, versions].map(run));
  await run(wholeRound);
} finally {
  await browser.close();
  server?.close();
}
finish();
