// Packs the finished build into one HTML file that opens with a double-click, without Wi-Fi or a server.
// Run it with: npm run build:offline
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';

const art = 'public/assets/sprites/';
const index = JSON.parse(readFileSync(`${art}sheets.json`, 'utf8'));
const png = (name) => `data:image/png;base64,${readFileSync(`${art}${name}.png`).toString('base64')}`;
const pack = {
  index,
  images: Object.fromEntries([...index.sheets, ...index.pictures].map((name) => [name, png(name)])),
  data: Object.fromEntries(index.sheets.map((name) => [name, JSON.parse(readFileSync(`${art}${name}.json`, 'utf8'))])),
};

const scripts = readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (scripts.length !== 1) throw new Error(`Expected one script in dist/assets, found ${scripts.length}.`);
const game = readFileSync(`dist/assets/${scripts[0]}`, 'utf8');

// "</script" inside a script would end it early, and "<" is safe to escape in JSON.
const json = JSON.stringify(pack).replaceAll('<', '\\u003c');
const code = game.replace(/<\/script/gi, '<\\/script');
const page = readFileSync('dist/index.html', 'utf8');
const tag = /<script type="module"[^>]*><\/script>/;
if (!tag.test(page)) throw new Error('The game script was not found in dist/index.html.');
const out = page
  .replace(tag, '')
  // One file has no Home Screen icon beside it.
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
  .replaceAll('./icon.png', `data:image/png;base64,${readFileSync('dist/icon.png').toString('base64')}`)
  .replace('</body>', () => `<script>window.TROPHY_CAT_ART = ${json};</script>\n<script type="module">${code}</script>\n</body>`);

writeFileSync('dist/trophy-cat-offline.html', out);
console.log(`dist/trophy-cat-offline.html, ${(statSync('dist/trophy-cat-offline.html').size / 1e6).toFixed(1)} MB`);
