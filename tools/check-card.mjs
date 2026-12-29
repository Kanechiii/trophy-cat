// Takes a trophy home the way a player does, in real browsers. Run it after a build with: npm run check:card
// The game shows its QR code with the network cut off, the code is read from the screen like a phone reads it, and the link opens on phones.
// With an address, only the card page there is opened: npm run check:card -- https://...
// Phones are Chrome's Pixel, and WebKit's iPhone where Playwright has WebKit: npx playwright-core install webkit
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import jsQR from 'jsqr';
import { devices, webkit } from 'playwright-core';
import { runnerImport } from 'vite';
import { click, expect, finish, holdGame, launch, mode, ready, servePage } from './browser.mjs';

const read = async (file) => (await runnerImport(file, { configFile: false, logLevel: 'error' })).module;
const [{ cardLink, CARD_PAGE, readCard }, { RESULT_BUTTONS }] = await Promise.all(['./src/game/takehome.ts', './src/art/leaderboard.ts'].map(read));
const PICTURES = 'release/card-check';
const OFFLINE = 'dist/trophy-cat-offline.html';
const [NAME, HOME, NEXT] = RESULT_BUTTONS;
mkdirSync(PICTURES, { recursive: true });

const online = process.argv[2];
const server = online ? { address: online, asked: [], close() {} } : await servePage();
const browser = await launch();

/** Reads the code from a screenshot, so what counts is what a camera would see. The game stands still meanwhile: a slow computer needs longer to read than the result stays. */
async function scan(page, name, narrower = 1) {
  // A press changes the picture with the next frame, not at once.
  const frame = await page.evaluate(() => window.checked.loop.frame);
  await page.waitForFunction((from) => window.checked.loop.frame > from + 2, frame);
  const hold = (still) => page.evaluate((stop) => void window.checked.scene[stop ? 'pause' : 'resume']('play'), still);
  await hold(true);
  try {
    return await readCode(page, name, narrower);
  } finally {
    await hold(false);
  }
}

async function readCode(page, name, narrower) {
  const shot = await page.screenshot({ path: `${PICTURES}/${name}.png` });
  const { data, width, height } = await page.evaluate(async ([source, share]) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(image.width * share), Math.round(image.height * share)];
    const pen = canvas.getContext('2d');
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
    let text = '';
    for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000));
    return { data: btoa(text), width: canvas.width, height: canvas.height };
  }, [`data:image/png;base64,${shot.toString('base64')}`, narrower]);
  return jsQR(new Uint8ClampedArray(Buffer.from(data, 'base64')), width, height)?.data ?? null;
}

/** Plays from the first page to a result. The round itself ends early, because `check:page` plays a whole one. */
async function toResult(address, size) {
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  // GitHub's computers are sometimes ten times slower than usual.
  page.setDefaultTimeout(60_000);
  const faults = [];
  const outside = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('request', (request) => /^https?:/.test(request.url()) && !request.url().startsWith(address) && outside.push(request.url()));
  await holdGame(page);
  await page.goto(address);
  await ready(page);
  await click(page, { x: 240, y: 153 });
  await page.waitForFunction(() => window.checked.scene.getScene('landing').state === 'gone', null, { timeout: 60_000 });
  await context.setOffline(true);
  await click(page, { x: 240, y: 200 });
  await page.waitForFunction(() => window.checked.scene.getScene('play').mode === 'round');
  await page.evaluate(() => {
    const play = window.checked.scene.getScene('play');
    Object.assign(play.round.state, { score: 23030, saved: 44, bestStreak: 31, reactions: [0.383, 0.467, 0.51], tries: 46, hits: 44, bluffs: 15, bluffsResisted: 14 });
    play.timeUp();
  });
  await settled(page, false);
  return { context, page, faults, outside };
}

/** The game's own clock, because a slow computer without a graphics card takes longer. `open` is what the button in the middle should have done. */
const settled = (page, open) => page.waitForFunction((wanted) => {
  const { result, modeTime, readyAt } = window.checked.scene.getScene('play');
  return result && modeTime > readyAt + 0.1 && result.takingHome === wanted && (!wanted || modeTime > result.homeSince + 0.6);
}, open, { timeout: 60_000 });
const player = (page) => page.evaluate(() => window.checked.scene.getScene('play').player);

async function atTheBooth(what, address, size) {
  const { context, page, faults, outside } = await toResult(address, size);
  await click(page, HOME);
  await settled(page, true);
  const link = await scan(page, `${what}-code`);
  const { name, award, trophy } = await player(page);
  const card = link?.startsWith(CARD_PAGE) ? readCard(new URL(link).hash.slice(1)) : null;
  expect(card && card.name === name.toUpperCase() && card.award === award && card.trophy === trophy && card.score === 23030 && card.saved === 44 && card.combo === 31 && card.reaction === 467 && card.rank === 1,
    `${what}: the code on the screen holds the card of ${name}, without a network (${link})`);
  // Half the size is a phone about twice as far away.
  expect((await scan(page, `${what}-code`, 0.5)) === link, `${what}: the code can still be read at half the size`);

  await click(page, { x: 240, y: 120 });
  await page.waitForTimeout(200);
  expect((await mode(page)) === 'result', `${what}: a click beside the buttons does not take the code away`);
  await click(page, HOME);
  await settled(page, false);
  expect((await scan(page, `${what}-back`)) === null, `${what}: the same button brings today's best back`);

  await click(page, NAME);
  await page.keyboard.type('ace7', { delay: 40 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.checked.scene.getScene('play').mode === 'result');
  await settled(page, false);
  await click(page, HOME);
  await settled(page, true);
  const named = await scan(page, `${what}-named`);
  expect(named && readCard(new URL(named).hash.slice(1))?.name === 'ACE7', `${what}: the code follows a new nickname`);
  await click(page, NEXT);
  await page.waitForFunction(() => window.checked.scene.getScene('play').mode === 'nap', null, { timeout: 60_000 });
  expect(!faults.length && !outside.length, `${what}: the next player can start, nothing broke and nothing was sent out ${[...faults, ...outside].slice(0, 3).join(', ')}`);
  await context.close();
  return link;
}

/** Opens the card like the camera app would. Only the address of the page is another one, because this version may not be online yet. */
async function onPhone(what, engine, device, link) {
  const { hash } = new URL(link);
  const context = await engine.newContext(device);
  const page = await context.newPage();
  // GitHub's computers are sometimes ten times slower than usual.
  page.setDefaultTimeout(60_000);
  const faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('console', (message) => message.type() === 'error' && faults.push(message.text()));
  const from = server.asked.length;
  await page.goto(`${server.address}card/${hash}`);
  await page.waitForFunction(() => document.documentElement.dataset.started === 'card', null, { timeout: 60_000 });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PICTURES}/${what}.png` });
  const { name } = readCard(hash.slice(1));
  const seen = await page.evaluate(() => {
    const canvas = document.getElementById('card');
    const box = canvas.getBoundingClientRect();
    const colours = new Set(new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer));
    return { label: canvas.getAttribute('aria-label'), left: box.left, right: innerWidth - box.right, whole: (canvas.width / 212) % 1 === 0, colours: colours.size, wide: document.documentElement.scrollWidth <= innerWidth };
  });
  expect(seen.label.startsWith(name) && seen.colours > 12 && seen.whole && seen.wide && seen.left >= 0 && seen.right >= 0, `${what}: the card of ${name} is drawn, sharp and inside the screen`);

  // The button saves the picture itself. A phone's menu for sharing must never open.
  await page.evaluate(() => Object.assign(navigator, { canShare: () => true, share: async () => void (window.shared = true) }));
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.locator('#download').click()]);
  expect(download.suggestedFilename() === `trophy-cat-${name.toLowerCase().replaceAll(' ', '-')}.png` && !(await page.evaluate(() => window.shared)), `${what}: Download saves ${download.suggestedFilename()} and opens no menu`);
  expect((await page.locator('main a, main button').count()) === 1, `${what}: it is the only button`);
  await download.saveAs(`${PICTURES}/${what}-kept.png`);
  const png = readFileSync(`${PICTURES}/${what}-kept.png`);
  expect(png.readUInt32BE(16) === 212 * 5 && png.length > 20_000, `${what}: the card is saved as a picture (${png.readUInt32BE(16)} x ${png.readUInt32BE(20)})`);
  const told = server.asked.slice(from).filter((url) => url.includes(name.replace(' ', '-')) || url.includes('23030') || url.includes('#'));
  // Only our own server can say what it was asked for.
  if (!online) expect(!told.length, `${what}: the website is never told the name or the score ${told.join(', ')}`);

  await page.goto('about:blank');
  await page.goto(`${server.address}card/#1.7.2.8.2.23030.44.31.467.FUCK`);
  await page.waitForFunction(() => document.documentElement.dataset.started === 'empty', null, { timeout: 60_000 });
  await page.screenshot({ path: `${PICTURES}/${what}-empty.png` });
  expect(await page.locator('#download').isHidden(), `${what}: a link that the game did not make shows no card`);
  expect(!faults.length, `${what}: nothing broke ${faults.slice(0, 3).join(', ')}`);
  await context.close();
}

const run = (check) => check().catch((error) => expect(false, error.message.split('\n')[0]));
const example = cardLink({ name: 'COSMIC WAFFLE', award: 'Perfect Patience', trophy: 'trophy_cat_tree', title: 'Nine Lives Legend', rank: 2, score: 23030, saved: 44, combo: 31, reaction: 467 });
try {
  if (!online) {
    await run(() => atTheBooth('web-page', server.address, { width: 1280, height: 720 }));
    if (existsSync(OFFLINE)) await run(() => atTheBooth('one-file', pathToFileURL(OFFLINE).href, { width: 1920, height: 1080 }));
  }
  await run(() => onPhone('android', browser, devices['Pixel 7'], example));
  if (existsSync(webkit.executablePath())) {
    const safari = await webkit.launch();
    await run(() => onPhone('iphone', safari, devices['iPhone 15'], example));
    await safari.close();
  } else expect(online || !process.env.CI, 'WebKit is not installed, so the iPhone was not checked');
} finally {
  await browser.close();
  server.close();
}
finish();
