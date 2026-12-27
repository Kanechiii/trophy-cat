// Opens Trophy Cat as an app: the database, the game and a window for it. The desktop icon starts this file.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { SETTINGS } from './booth.ts';
import { findBrowser, windowArguments } from './browser.ts';
import { runApp, type Shown } from './window.ts';

/** A browser that gives the window to one that already runs is done sooner than this. */
const HANDED_OVER_MS = 5000;

function show(url: string): Promise<Shown> {
  const browser = findBrowser(process.platform, process.env, existsSync);
  if (!browser) throw new Error('No Edge, Chrome or Brave was found on this computer. Install one of them.');
  console.log(`\n  Trophy Cat is open, and every finished round is saved in\n  ${SETTINGS.file}\n\n  Close the game's window to stop. Leave this one alone.\n`);
  return new Promise((done, fail) => {
    const opened = Date.now();
    const window = spawn(browser, windowArguments(url, resolve(dirname(SETTINGS.file), 'window')), { stdio: 'ignore' });
    window.once('error', fail);
    window.once('exit', () => done(Date.now() - opened < HANDED_OVER_MS ? 'handed over' : 'closed'));
  });
}

/** The icon starts this in a small window that is gone at once, so a problem needs a message box. */
function tell(problem: string) {
  console.error(problem);
  if (process.platform !== 'win32' || process.env.CI) return;
  const box = "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show($env:TROPHY_CAT_PROBLEM, 'Trophy Cat')";
  spawnSync('powershell.exe', ['-NoProfile', '-Command', box], { env: { ...process.env, TROPHY_CAT_PROBLEM: problem }, windowsHide: true });
}

try {
  const how = await runApp(SETTINGS, show);
  if (typeof how !== 'string') console.log('  The game was still open from before. Close this window too when you are done.\n');
} catch (error) {
  tell(`Trophy Cat could not start.\n\n${(error as Error).message}`);
  process.exitCode = 1;
}
