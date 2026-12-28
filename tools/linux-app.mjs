// Makes the two downloads for Linux: a package for Ubuntu, Debian and Mint, and a folder that runs on the others.
// Run it with: npm run app:linux. It needs dpkg-deb, which Ubuntu and Debian have.
import { chmodSync, cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { addGame, addNode, empty, run, say, version } from './app-files.mjs';

const work = 'release/linux';
const app = `${work}/trophy-cat`;
empty(work);
mkdirSync(app);
await addNode('linux-x64', work, `${app}/node`);
addGame(work, app, '~/.local/share/trophy-cat');
writeFileSync(`${app}/trophy-cat`, `#!/bin/sh
# Starts Trophy Cat. With --scores it opens the folder with the saved scores.
if [ "$1" = --scores ]; then exec xdg-open "\${XDG_DATA_HOME:-$HOME/.local/share}/trophy-cat"; fi
here=$(dirname "$(readlink -f "$0")")
exec "$here/node" "$here/booth/icon.ts"
`);
for (const file of ['node', 'trophy-cat']) chmodSync(`${app}/${file}`, 0o755);

const root = `${work}/package`;
const files = `${root}/usr/share`;
for (const folder of [`${root}/DEBIAN`, `${root}/opt`, `${root}/usr/bin`, `${files}/applications`, `${files}/icons/hicolor/256x256/apps`]) mkdirSync(folder, { recursive: true });
cpSync(app, `${root}/opt/trophy-cat`, { recursive: true });
symlinkSync('../../opt/trophy-cat/trophy-cat', `${root}/usr/bin/trophy-cat`);
cpSync('booth/trophy-cat.png', `${files}/icons/hicolor/256x256/apps/trophy-cat.png`);
writeFileSync(`${files}/applications/trophy-cat.desktop`, `[Desktop Entry]
Type=Application
Name=Trophy Cat
Comment=Save the trophies, don't trust the cat.
Exec=trophy-cat
Icon=trophy-cat
Categories=Game;ArcadeGame;
Actions=scores;

[Desktop Action scores]
Name=Trophy Cat scores
Exec=trophy-cat --scores
`);
writeFileSync(`${root}/DEBIAN/control`, `Package: trophy-cat
Version: ${version}
Architecture: amd64
Section: games
Priority: optional
Maintainer: Kanechiii <Kanechiii@users.noreply.github.com>
Homepage: https://github.com/Kanechiii/trophy-cat
Depends: libc6 (>= 2.28), libstdc++6, xdg-utils
Description: Pixel art reaction game for event booths
 Save the trophies, don't trust the cat. Plays without internet.
`);
const deb = 'release/Trophy-Cat-Linux.deb';
run('dpkg-deb', '--root-owner-group', '-Zxz', '--build', root, deb);
say(deb);

writeFileSync(`${app}/Read me first.txt`, `TROPHY CAT ${version} FOR LINUX

Open a terminal in this folder and run:  ./trophy-cat
The game opens in Chrome, Edge, Brave or Chromium, or else in a tab of your usual browser. It needs no internet.
Close it to stop.

Your scores are in ~/.local/share/trophy-cat. A newer version keeps them.
To remove the game, delete this folder.
`);
const tar = 'release/Trophy-Cat-Linux.tar.gz';
run('tar', '-czf', tar, '--owner=0', '--group=0', '-C', work, 'trophy-cat');
say(tar);
