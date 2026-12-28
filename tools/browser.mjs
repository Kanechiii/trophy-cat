// What the checks in a real browser share: a folder like the one on GitHub Pages, and a hand on the game.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { chromium } from 'playwright-core';

const FOLDER = '/trophy-cat/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

/** Serves the files in dist. `asked` holds every address that a browser wanted. `head` goes into the game's page before anything else in it runs. */
export async function servePage(head = '') {
  const asked = [];
  const server = createServer((request, response) => {
    asked.push(request.url);
    const { pathname } = new URL(request.url, 'http://page');
    let file = `dist/${pathname.slice(FOLDER.length)}`;
    if (file.endsWith('/')) file += 'index.html';
    if (!pathname.startsWith(FOLDER) || pathname.includes('..') || !existsSync(file) || !statSync(file).isFile()) return void response.writeHead(404).end();
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
    const content = readFileSync(file);
    response.end(head && file === 'dist/index.html' ? content.toString().replace('<head>', () => `<head>${head}`) : content);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { address: `http://127.0.0.1:${server.address().port}${FOLDER}`, asked, close: () => server.close() };
}

/** Chrome from this computer. CHROME=/path/to/chrome names another one. */
export const launch = () => chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });

/** Nothing in the page is changed: this only takes hold of the game while Phaser makes it. */
export const holdGame = (page) =>
  page.addInitScript(() => {
    Object.defineProperty(Object.prototype, 'isBooted', {
      configurable: true,
      set(value) {
        delete Object.prototype.isBooted;
        this.isBooted = value;
        window.checked = this;
      },
    });
  });

export const mode = (page) => page.evaluate(() => window.checked.scene.getScene('play').mode);
export const ready = (page, seconds = 60) => page.waitForFunction(() => window.checked?.scene.getScene('landing')?.ready, null, { timeout: seconds * 1000 });
export const until = (page, wanted, seconds) => page.waitForFunction((name) => window.checked.scene.getScene('play').mode === name, wanted, { timeout: seconds * 1000 });

/** Clicks with the real mouse at a place given in the game's own pixels. */
export async function click(page, { x, y }) {
  const { left, top, zoom } = await page.evaluate(() => window.checked.registry.get('view'));
  await page.mouse.click((x - left) * zoom, (y - top) * zoom, { delay: 30 });
}

const wrong = [];
export const expect = (fine, what) => {
  console.log(`${fine ? 'ok   ' : 'WRONG'} ${what}`);
  if (!fine) wrong.push(what);
  return fine;
};
export function finish() {
  if (!wrong.length) return;
  console.error(`${wrong.length} of the checks failed.`);
  process.exitCode = 1;
}
