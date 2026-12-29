// Makes the downloads for judges: the game in one page that opens anywhere, and a zip with that page, pictures and all the art.
// Run it with: npm run judge-kit. It needs zip.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { addLicences, empty, say, version } from './app-files.mjs';

const page = 'release/Trophy-Cat-Play-In-Browser.html';
const work = 'release/judges';
const kit = `${work}/Trophy Cat Judge Kit`;
empty(work);
mkdirSync(kit);
cpSync('dist/trophy-cat-offline.html', page);
say(page);
cpSync(page, `${kit}/Play Trophy Cat.html`);

/** Copies the files with these endings, without the folders inside. */
function copy(from, to, ...ends) {
  mkdirSync(`${kit}/${to}`, { recursive: true });
  for (const file of readdirSync(from)) if (ends.some((end) => file.endsWith(end))) cpSync(`${from}/${file}`, `${kit}/${to}/${file}`);
}
copy('docs/media', 'Pictures and GIFs', '.png', '.gif');
for (const button of ['download', 'play']) rmSync(`${kit}/Pictures and GIFs/${button}.gif`);
copy('game-assets', 'Game art/One picture of each asset', '.png');
copy('public/assets/sprites', 'Game art/Sprite sheets', '.png', '.json');
cpSync('public/icon.png', `${kit}/Game art/Icon.png`);
addLicences(`${kit}/Licences`);

writeFileSync(`${kit}/Start here.txt`, `TROPHY CAT ${version}
Save the trophies. Don't trust the cat.
Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3: Event Mini Game

PLAY IT NOW, ON WINDOWS, MAC OR LINUX
Open "Play Trophy Cat.html". Nothing is installed, and it works without internet.
Click a trophy only when it falls. A round takes 2 minutes, or 2:30 at most.
This page keeps today's leaderboard in the browser. The app also saves every round in a database and makes a report.

GET THE APP
https://github.com/Kanechiii/trophy-cat/releases/latest

WHAT IS IN THIS FOLDER
Pictures and GIFs     The real game, recorded with a scripted player, and two diagrams. Scores named Sample are examples.
Game art              Every asset, all drawn for this game: one picture of each, and the sprite sheets the game uses.
Licences              The game's MIT licence, and the licences and sources of everything that is not ours.

READ MORE
How it was made       https://github.com/Kanechiii/trophy-cat#readme
The JetBrains story   https://github.com/Kanechiii/trophy-cat/blob/main/AI_SHOWCASE.md
All the source code   https://github.com/Kanechiii/trophy-cat

This is an official entry for the Cloud9 x JetBrains: Sky's The Limit Hackathon 2026. Neither Cloud9 nor JetBrains owns or endorses it.
The Cloud9 logo in the arena is Cloud9's own unchanged file and trademark. The MIT licence does not cover it.
`.replaceAll('\n', '\r\n'));
const zip = resolve('release/Trophy-Cat-Judge-Kit.zip');
rmSync(zip, { force: true });
execFileSync('zip', ['-q', '-r', '-X', zip, 'Trophy Cat Judge Kit'], { cwd: work, stdio: 'inherit' });
say('release/Trophy-Cat-Judge-Kit.zip');
