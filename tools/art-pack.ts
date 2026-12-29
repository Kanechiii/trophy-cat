import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import type { ArtPack } from '../src/art/packed.ts';

const ART = 'public/assets/sprites';
const read = (file: string) => readFileSync(`${ART}/${file}`);
const json = (name: string) => JSON.parse(read(`${name}.json`).toString());

/** The card page for phones takes only these, one by one. Everything else travels in the pack. */
export const ofCard = (name: string) => /^(cat_moods|result_card|bold_ink|bold_white|letters|panels|medals|icons|effects|points_(edge|red|gold)|take_home_title|landing_sky)$/.test(name) || /^trophy_[a-z_]*[a-z]$/.test(name);

/** Changes with the art, so a browser never mixes art it kept from an earlier visit with a newer game. */
export function artVersion(): string {
  const art = createHash('sha256');
  for (const file of readdirSync(ART).sort()) art.update(file).update(read(file));
  return art.digest('hex').slice(0, 10);
}

/** All art as two files: the pictures one after the other, and where each of them starts with the facts about the sheets. */
export function packArt(): { facts: Buffer; pictures: Buffer } {
  const index = json('sheets') as ArtPack['index'];
  const files = [...index.sheets, ...index.pictures].map((name) => [name, read(`${name}.png`)] as const);
  let at = 0;
  const places = Object.fromEntries(files.map(([name, { length }]) => [name, [(at += length) - length, length] as [number, number]]));
  const pack: ArtPack = { index, places, data: Object.fromEntries(index.sheets.map((name) => [name, json(name)])) };
  return { facts: Buffer.from(JSON.stringify(pack)), pictures: Buffer.concat(files.map(([, file]) => file)) };
}

/** The loading screen goes into the page itself, so nothing has to arrive before it. */
export function loadingScreen(): string {
  const picture = readFileSync('src/loading/art.png').toString('base64');
  const code = readFileSync('src/loading/screen.js', 'utf8')
    .replace("'%PICTURE%'", () => `'data:image/png;base64,${picture}'`)
    .replace("'%PLACES%'", () => readFileSync('src/loading/art.json', 'utf8').trim());
  // The phone's part comes first, because the size of the loading screen depends on it.
  const part = (name: string) => readFileSync(`src/loading/${name}.js`, 'utf8');
  return `<script>\n${part('phone')}${code}${part('turn')}</script>`;
}

/** Hundreds of small files are hundreds of chances to lose one, and the game needs them all. So the page asks for two. */
export function artPack(): Plugin {
  return {
    name: 'art-pack',
    transformIndexHtml: (page) => page.replace('<!-- loading-screen -->', loadingScreen),
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const wanted = /^\/assets\/art\.(json|bin)(\?|$)/.exec(request.url ?? '')?.[1];
        if (!wanted) return next();
        const { facts, pictures } = packArt();
        response.setHeader('content-type', wanted === 'json' ? 'application/json' : 'application/octet-stream');
        response.end(wanted === 'json' ? facts : pictures);
      });
    },
    writeBundle({ dir }) {
      const { facts, pictures } = packArt();
      mkdirSync(`${dir}/assets`, { recursive: true });
      writeFileSync(`${dir}/assets/art.json`, facts);
      writeFileSync(`${dir}/assets/art.bin`, pictures);
      for (const file of readdirSync(`${dir}/assets/sprites`)) if (!ofCard(file.replace(/\.\w+$/, ''))) rmSync(`${dir}/assets/sprites/${file}`);
    },
  };
}
