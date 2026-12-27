// Makes release/Trophy-Cat-Setup.exe: the game, the booth program and its own Node.js in one file for Windows.
// Run it with: npm run app:setup. It needs unzip and NSIS (on Ubuntu: apt install unzip nsis).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

/** The official file from nodejs.org. For a newer one, copy the new checksum from its SHASUMS256.txt. */
const NODE = { name: 'node-v24.24.0-win-x64', sha256: '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' };
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const app = 'release/app';
const run = (command, ...list) => execFileSync(command, list, { stdio: ['ignore', 'ignore', 'inherit'] });

rmSync('release', { recursive: true, force: true });
mkdirSync(`${app}/licences`, { recursive: true });

const answer = await fetch(`https://nodejs.org/dist/${NODE.name.split('-')[1]}/${NODE.name}.zip`);
if (!answer.ok) throw new Error(`Node.js could not be downloaded: ${answer.status}`);
const zip = Buffer.from(await answer.arrayBuffer());
if (createHash('sha256').update(zip).digest('hex') !== NODE.sha256) throw new Error('The downloaded Node.js is not the expected file.');
writeFileSync('release/node.zip', zip);
run('unzip', '-q', '-j', 'release/node.zip', `${NODE.name}/node.exe`, '-d', app);
run('unzip', '-q', '-j', 'release/node.zip', `${NODE.name}/LICENSE`, '-d', 'release');

// The one-file game is a download of its own, so it stays out.
cpSync('dist', `${app}/dist`, { recursive: true, filter: (file) => !file.endsWith('offline.html') });
cpSync('booth', `${app}/booth`, { recursive: true });
writeFileSync(`${app}/package.json`, JSON.stringify({ name: 'trophy-cat', version, private: true, type: 'module' }));
writeFileSync(`${app}/installed`, 'The setup file made this copy. Its scores are in %LOCALAPPDATA%\\Trophy Cat.\r\n');
for (const [from, to] of [
  ['LICENSE', 'Trophy Cat.txt'],
  ['release/LICENSE', 'Node.js.txt'],
  ['node_modules/phaser/LICENSE.md', 'Phaser.txt'],
  ['node_modules/obscenity/LICENSE.md', 'obscenity.txt'],
  ['third-party/cloud9/README.md', 'Cloud9 logo.txt'],
  ['third-party/github/README.md', 'GitHub mark.txt'],
]) cpSync(from, `${app}/licences/${to}`);

run('makensis', '-V2', '-WX', `-DVERSION=${version}`, 'tools/windows-setup.nsi');
console.log(`release/Trophy-Cat-Setup.exe ${version}, ${(statSync('release/Trophy-Cat-Setup.exe').size / 1e6).toFixed(1)} MB`);
