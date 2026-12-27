// Opens Trophy Cat as an app: the database, the game and a window for it. The desktop icon starts it through icon.ts.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { SETTINGS } from './booth.ts';
import { findBrowser, isOpen, windowArguments } from './browser.ts';
import { runApp } from './window.ts';

const DATA = dirname(SETTINGS.file);
const PROFILE = resolve(DATA, 'window');
const LOG = resolve(DATA, 'app.log');

/** Started from the icon there is no console, so this file is the only way to see afterwards what happened. It holds no names or scores. */
function log(text: string) {
  console.log(text);
  try {
    mkdirSync(DATA, { recursive: true });
    if (existsSync(LOG) && statSync(LOG).size > 200_000) rmSync(LOG);
    appendFileSync(LOG, `${new Date().toISOString()} ${process.pid} ${text}\n`);
  } catch {
    // The game matters more than its log.
  }
}

async function show(url: string) {
  const browser = findBrowser(process.platform, process.env, existsSync);
  if (!browser) throw new Error('No Edge, Chrome or Brave was found on this computer. Install one of them.');
  log(`opening ${browser}`);
  await new Promise<void>((done, fail) => {
    // Detached, because Windows would otherwise close the game in the middle of a round if this program stopped.
    const window = spawn(browser, windowArguments(url, PROFILE), { detached: true, stdio: 'ignore' });
    window.once('error', fail);
    window.once('spawn', done);
    window.once('exit', (code) => log(`the first browser process ended with ${code}`));
    window.unref();
  });
}

/** Started from the icon there is no console to read, so a problem needs a message box. */
function tell(problem: string) {
  log(problem);
  if (process.platform !== 'win32') return;
  const box = "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show($env:TROPHY_CAT_PROBLEM, 'Trophy Cat')";
  spawnSync('powershell.exe', ['-NoProfile', '-Command', box], { env: { ...process.env, TROPHY_CAT_PROBLEM: problem }, windowsHide: true });
}

try {
  log(`Trophy Cat starts. Every finished round is saved in ${SETTINGS.file}`);
  await runApp(SETTINGS, show, () => isOpen(PROFILE), undefined, log);
} catch (error) {
  tell(`Trophy Cat could not start.\n\n${(error as Error).message}`);
  process.exitCode = 1;
}
