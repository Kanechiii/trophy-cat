// Opens Trophy Cat as an app: the database, the game and a window for it. The desktop icon starts it through icon.ts.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { runningAt, SETTINGS } from './booth.ts';
import { findBrowser, isOpen, openerFor, profileFor, windowArguments } from './browser.ts';
import { runApp } from './window.ts';

const DATA = dirname(SETTINGS.file);
const BROWSER = findBrowser(process.platform, process.env, existsSync);
const PROFILE = profileFor(BROWSER, DATA, homedir());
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

/** Keeps the browser that shows the window, because a Mac leaves it running after the window is closed. */
let shown: ChildProcess | undefined;

async function show(url: string) {
  if (!BROWSER) return showTab(url);
  log(`opening ${BROWSER}`);
  await new Promise<void>((done, fail) => {
    // Detached, because Windows would otherwise close the game in the middle of a round if this program stopped.
    const window = spawn(BROWSER, windowArguments(url, PROFILE), { detached: true, stdio: 'ignore' });
    window.once('error', fail);
    window.once('spawn', done);
    window.once('exit', (code) => log(`the first browser process ended with ${code}`));
    window.unref();
    shown = window;
  });
}

/** For a computer that has only Safari or Firefox. They cannot show a page as an app, but the game is the same in a tab. */
async function showTab(url: string) {
  const opener = openerFor(process.platform);
  if (!opener) throw new Error('No Edge, Chrome or Brave was found on this computer. Install one of them.');
  log('opening the usual browser');
  await new Promise<void>((done, fail) => {
    const missing = () => fail(new Error(`No browser could be opened. Open one yourself and go to ${url}`));
    const tab = spawn(opener, [url], { detached: true, stdio: 'ignore' });
    tab.once('error', missing);
    tab.once('exit', (code) => (code ? missing() : done()));
    // Some of them stay until the browser is closed.
    setTimeout(done, 5000).unref();
    tab.unref();
  });
}

/** Started from the icon there is no console to read, so a problem needs a message box. */
function tell(problem: string) {
  log(problem);
  if (process.platform === 'win32') {
    const box = "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show($env:TROPHY_CAT_PROBLEM, 'Trophy Cat')";
    spawnSync('powershell.exe', ['-NoProfile', '-Command', box], { env: { ...process.env, TROPHY_CAT_PROBLEM: problem }, windowsHide: true });
  } else if (process.platform === 'darwin') {
    spawnSync('osascript', ['-e', 'on run argv', '-e', 'display alert "Trophy Cat" message (item 1 of argv)', '-e', 'end run', problem]);
  } else {
    // Which one is there depends on the desktop.
    const boxes: [string, string[]][] = [['zenity', ['--error', '--no-markup', '--title=Trophy Cat', `--text=${problem}`]], ['kdialog', ['--title', 'Trophy Cat', '--error', problem]], ['xmessage', [problem]]];
    boxes.some(([box, list]) => !spawnSync(box, list, { stdio: 'ignore' }).error);
  }
}

try {
  log(`Trophy Cat starts. Every finished round is saved in ${SETTINGS.file}`);
  // A Mac browser keeps its lock without a window, so there only the open page counts.
  const locked = () => BROWSER !== null && process.platform !== 'darwin' && isOpen(PROFILE);
  await runApp(SETTINGS, show, locked, undefined, log);
  if (process.platform === 'darwin' && shown) {
    // Somebody may have opened the game again at this moment, and that window can be in the same browser.
    await wait(2000);
    if (!(await runningAt(SETTINGS.port))) shown.kill();
  }
} catch (error) {
  tell(`Trophy Cat could not start.\n\n${(error as Error).message}`);
  process.exitCode = 1;
}
