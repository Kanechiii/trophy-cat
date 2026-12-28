// Makes release/Trophy-Cat-Setup.exe: the game, the booth program and its own Node.js in one file for Windows.
// Run it with: npm run app:setup. It needs unzip and NSIS (on Ubuntu: apt install unzip nsis).
import { mkdirSync } from 'node:fs';
import { addGame, addNode, empty, run, say, version } from './app-files.mjs';

const work = 'release/windows';
const app = `${work}/app`;
empty(work);
mkdirSync(app);
await addNode('win-x64', work, `${app}/node.exe`);
addGame(work, app, '%LOCALAPPDATA%\\Trophy Cat');
run('makensis', '-V2', '-WX', `-DVERSION=${version}`, 'tools/windows-setup.nsi');
say('release/Trophy-Cat-Setup.exe');
