// The files that every download has in common: the finished game, the booth program, the licences and the official Node.js.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

/** The official files from nodejs.org. For a newer version, copy the new checksums from its SHASUMS256.txt. */
const NODE = 'v24.24.0';
const FILES = {
  'win-x64': { end: 'zip', sha256: '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' },
  'linux-x64': { end: 'tar.gz', sha256: 'dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937' },
  'darwin-arm64': { end: 'tar.gz', sha256: 'a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14' },
  'darwin-x64': { end: 'tar.gz', sha256: '584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272' },
};
export const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
export const run = (command, ...list) => execFileSync(command, list, { stdio: ['ignore', 'ignore', 'inherit'] });
export const say = (file) => console.log(`${file} ${version}, ${(statSync(file).size / 1e6).toFixed(1)} MB`);

/** An empty folder in release for one download. */
export function empty(folder) {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
}

/** Puts the program of Node.js for one system at `to`, and its licence in `work`. */
export async function addNode(system, work, to) {
  const { end, sha256 } = FILES[system];
  const name = `node-${NODE}-${system}`;
  const answer = await fetch(`https://nodejs.org/dist/${NODE}/${name}.${end}`);
  if (!answer.ok) throw new Error(`Node.js could not be downloaded: ${answer.status}`);
  const data = Buffer.from(await answer.arrayBuffer());
  if (createHash('sha256').update(data).digest('hex') !== sha256) throw new Error('The downloaded Node.js is not the expected file.');
  const packed = `${work}/${name}.${end}`;
  writeFileSync(packed, data);
  const program = end === 'zip' ? 'node.exe' : 'bin/node';
  const files = [`${name}/${program}`, `${name}/LICENSE`];
  if (end === 'zip') run('unzip', '-q', packed, ...files, '-d', work);
  else run('tar', '-xzf', packed, '-C', work, ...files);
  cpSync(`${work}/${name}/${program}`, to);
  cpSync(`${work}/${name}/LICENSE`, `${work}/Node.js.txt`);
}

/** Everything except Node.js. Run it after addNode, because it wants the licence. */
export function addGame(work, app, scores) {
  mkdirSync(`${app}/licences`, { recursive: true });
  // The one-file game is a download of its own, so it stays out.
  cpSync('dist', `${app}/dist`, { recursive: true, filter: (file) => !file.endsWith('offline.html') });
  cpSync('booth', `${app}/booth`, { recursive: true });
  writeFileSync(`${app}/package.json`, JSON.stringify({ name: 'trophy-cat', version, private: true, type: 'module' }));
  writeFileSync(`${app}/installed`, `This copy was downloaded. Its scores are in ${scores}\r\n`);
  addLicences(`${app}/licences`);
  cpSync(`${work}/Node.js.txt`, `${app}/licences/Node.js.txt`);
}

export function addLicences(folder) {
  mkdirSync(folder, { recursive: true });
  for (const [from, to] of [
    ['LICENSE', 'Trophy Cat.txt'],
    ['node_modules/phaser/LICENSE.md', 'Phaser.txt'],
    ['node_modules/obscenity/LICENSE.md', 'obscenity.txt'],
    ['node_modules/uqr/LICENSE', 'uqr.txt'],
    ['third-party/cloud9/README.md', 'Cloud9 logo.txt'],
    ['third-party/github/README.md', 'GitHub mark.txt'],
  ]) cpSync(from, `${folder}/${to}`);
}
