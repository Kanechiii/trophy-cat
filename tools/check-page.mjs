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
async function visit(size = { width: 1280, height: 720 }, more = {}) {
  const context = await browser.newContext({ viewport: size, ...more });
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

/** Things that go wrong while somebody plays, one after the other, on purpose. */
async function trouble() {
  const { context, page, faults } = await visit();
  await page.goto(address);
  await ready(page);
  await click(page, { x: 240, y: 153 });
  await page.waitForFunction(() => window.checked.scene.getScene('landing').state === 'gone', null, { timeout: 10_000 });
  await click(page, { x: 240, y: 200 });
  await until(page, 'round', 10);
  /** Makes one part of the game fail this many times. */
  const fail = (part, times) => page.evaluate(([name, count]) => {
    const play = window.checked.scene.getScene('play');
    window.failed = 0;
    play[name] = function (...given) {
      if (window.failed++ < count) throw new Error(`${name} fails on purpose`);
      delete play[name];
      return play[name](...given);
    };
  }, [part, times]);
  const failed = (times) => page.waitForFunction((count) => window.failed >= count, times, { timeout: 20_000 });
  const time = () => page.evaluate(() => window.checked.scene.getScene('play').round.state.time);
  const goesOn = async () => {
    const before = await time();
    await page.waitForTimeout(500);
    return (await mode(page)) === 'round' && (await time()) > before;
  };
  for (const part of ['drawTrophy', 'drawClock', 'show']) {
    await fail(part, 1);
    await failed(2);
    expect(await goesOn(), `a fault in ${part} did not end the round`);
    await page.waitForTimeout(2000);
  }
  const menu = (what) => page.evaluate((name) => window.checked.scene.getScene('menu')[name](), what);
  await menu('pause');
  const held = await time();
  await page.waitForTimeout(400);
  expect(held === (await time()), 'the menu holds the round');
  await menu('restart');
  await until(page, 'round', 10);
  expect((await time()) < held && (await goesOn()), 'and Restart begins a new one');
  // The news that time is up gets lost, and the result must still come.
  await page.evaluate(() => {
    const { round } = window.checked.scene.getScene('play');
    const step = round.step.bind(round);
    round.step = (seconds) => step(seconds).filter((e) => e.kind !== 'end');
    round.length = round.state.time + 0.3;
  });
  await until(page, 'result', 10);
  expect(true, 'the result came although the news of the end was lost');
  await until(page, 'nap', 40);
  await click(page, { x: 240, y: 200 });
  await until(page, 'round', 10);
  await fail('drawCat', 1_000);
  await until(page, 'nap', 10);
  await page.evaluate(() => delete window.checked.scene.getScene('play').drawCat);
  await click(page, { x: 240, y: 200 });
  await until(page, 'round', 10);
  expect((await goesOn()) && !(await problem(page)), 'a part that stays broken sends the round back to the sleeping cat, and the next one plays');
  expect(!faults.length, `nothing else failed ${faults.slice(0, 5).join(', ')}`);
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

/** Safari on a computer that has just started can freeze when it has to give a drawing back, and fail. The game must start without that. */
async function noPixels() {
  const { context, page, faults } = await visit();
  await page.addInitScript(() => {
    window.reads = [];
    for (const [of, name] of [[CanvasRenderingContext2D, 'getImageData'], [HTMLCanvasElement, 'toDataURL'], [HTMLCanvasElement, 'toBlob']])
      of.prototype[name] = () => {
        window.reads.push(name);
        throw new DOMException('The object is in an invalid state.', 'InvalidStateError');
      };
  });
  await page.goto(address);
  await ready(page, 30).catch(() => {});
  expect(await page.evaluate(() => !!window.checked?.scene.getScene('landing')?.ready), `the game starts where no pixel can be read back ${faults.slice(0, 2).join(', ')}`);
  const reads = await page.evaluate(() => window.reads);
  expect(!reads.length, `the game starts without reading a drawing back ${reads.join(', ')}`);
  expect(await page.evaluate(() => document.documentElement.classList.contains('own-cursor') && document.querySelector('.cursor').naturalWidth > 0), 'the game has its own cursor there too');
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

/** A phone, first upright and then on its side. Only a real one can show the browser's own bars. */
async function phones() {
  const kinds = {
    android: [412, 915, 2.625, 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'],
    small: [360, 800, 2, 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'],
    iphone: [390, 844, 3, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'],
  };
  await Promise.all(Object.entries(kinds).map(async ([name, [width, height, deviceScaleFactor, userAgent]]) => {
    const { context, page, faults } = await visit({ width, height }, { deviceScaleFactor, userAgent, isMobile: true, hasTouch: true });
    // An iPhone has no full screen for a page.
    if (name === 'iphone') await page.addInitScript(() => delete Element.prototype.requestFullscreen);
    const picture = (what) => page.screenshot({ path: `${PICTURES}/phone-${name}-${what}.png` });
    const tap = async ({ x, y }) => {
      const { left, top, zoom } = await page.evaluate(() => window.checked.registry.get('view'));
      await page.touchscreen.tap((x - left) * zoom, (y - top) * zoom);
    };
    const paused = () => page.evaluate(() => window.checked.isPaused);
    await page.goto(address);
    await ready(page);
    await page.waitForFunction(() => window.checked.isPaused, null, { timeout: 5000 });
    expect(await page.locator('#turn').isVisible(), `${name}: held upright, the page asks to turn the phone and the game waits`);
    await picture('1-upright');
    await page.setViewportSize({ width: height, height: width });
    await page.waitForFunction(() => !window.checked.isPaused, null, { timeout: 5000 });
    await page.waitForTimeout(1500);
    expect(!(await page.locator('#turn').isVisible()), `${name}: on its side, the game goes on`);
    await picture('2-start');
    await tap({ x: 240, y: 191 });
    await page.waitForTimeout(700);
    await picture('3-settings');
    const full = await page.evaluate(() => !!document.fullscreenElement);
    expect(full === (name !== 'iphone'), `${name}: the first tap ${full ? 'filled the screen' : 'did no harm where full screen does not exist'}`);
    const words = await page.evaluate(() => {
      const found = [];
      const look = (part) => (part.list ? part.list.forEach(look) : part.type === 'BitmapText' && found.push(part.text));
      look(window.checked.scene.getScene('menu').pages.settings);
      return found;
    });
    expect(words.includes('MUSIC') && !words.some((word) => /CONTROLS|MOUSE|KEYS|SCREEN 2/.test(word)), `${name}: the settings offer no mouse and no keys`);
    await page.evaluate(() => window.checked.scene.getScene('menu').done());
    await page.waitForTimeout(400);
    await tap({ x: 343, y: 229 });
    await page.waitForTimeout(1500);
    await picture('4-help');
    await tap({ x: 240, y: 145 });
    await page.waitForTimeout(500);
    await tap({ x: 240, y: 153 });
    await page.waitForFunction(() => window.checked.scene.getScene('landing').state === 'gone', null, { timeout: 10_000 });
    await page.waitForTimeout(800);
    await picture('5-waiting');
    await tap({ x: 240, y: 200 });
    await until(page, 'round', 10);
    const falling = () => page.waitForFunction(() => window.checked.scene.getScene('play').round.state.trophies.find((t) => t.phase === 'falling' && t.time > 0.25) ?? false, null, { timeout: 15_000 }).then((found) => found.jsonValue());
    const trophy = await falling();
    await picture('6-round');
    await tap(trophy);
    await page.waitForTimeout(200);
    const now = await falling().catch(() => null);
    if (now) await tap(now);
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.checked.scene.getScene('play').round.state.saved)) > 0, `${name}: a tap saved a falling trophy`);
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => window.checked.isPaused, null, { timeout: 5000 });
    const at = await page.evaluate(() => window.checked.scene.getScene('play').round.state.time);
    await page.waitForTimeout(700);
    expect((await paused()) && at === (await page.evaluate(() => window.checked.scene.getScene('play').round.state.time)), `${name}: turned back in a round, the round waits`);
    await page.setViewportSize({ width: height, height: width });
    await page.waitForTimeout(900);
    await picture('7-paused');
    expect(await page.evaluate(() => window.checked.scene.getScene('menu').isOpen), `${name}: and it goes on from the pause menu`);
    await page.evaluate(() => {
      window.checked.scene.getScene('menu').restart();
      window.checked.scene.getScene('play').timeUp();
    });
    await until(page, 'result', 10);
    await page.waitForTimeout(2500);
    await picture('8-result');
    await context.route('https://kanechiii.github.io/**', (route) => route.fulfill({ contentType: 'text/html', body: 'card' }));
    const card = context.waitForEvent('page', { timeout: 5000 });
    await tap({ x: 271, y: 254 });
    expect((await card).url().includes('/card/#1.'), `${name}: Take it home opened the card, as a phone can't scan its own screen`);
    expect(!faults.length, `${name}: nothing failed on the way ${faults.slice(0, 5).join(', ')}`);
    await context.close();
  }));
  // The same phone with "Desktop site" switched on.
  const { context, page } = await visit({ width: 980, height: 2176 }, { hasTouch: true, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' });
  await page.goto(address);
  await ready(page);
  await page.waitForTimeout(500);
  expect(!(await page.locator('#turn').count()) && !(await page.evaluate(() => window.checked.isPaused || !window.checked.scene.getScene('menu').controlsButton)), 'a phone that asks for the desktop site gets the normal game with all its settings');
  await page.screenshot({ path: `${PICTURES}/phone-desktop-site.png` });
  await context.close();
}

/** Turns "it took too long" into a finding, so the other checks still run. */
const run = (check) => check().catch((error) => expect(false, `${check.name}: ${error.message.split('\n')[0]}`));
try {
  await Promise.all([secondScreen, loading, badConnection, versions, noPixels].map(run));
  // One after the other, or a slow computer lets a trophy fall before the tap arrives.
  await run(phones);
  await run(trouble);
  await run(wholeRound);
} finally {
  await browser.close();
  server?.close();
}
finish();
