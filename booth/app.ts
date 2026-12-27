// Opens Trophy Cat as an app: the database, the game and a window for it. The desktop icon starts it through icon.ts.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { SETTINGS } from './booth.ts';
import { findBrowser, isOpen, windowArguments } from './browser.ts';
import { runApp } from './window.ts';

const PROFILE = resolve(dirname(SETTINGS.file), 'window');

async function show(url: string) {
  const browser = findBrowser(process.platform, process.env, existsSync);
  if (!browser) throw new Error('No Edge, Chrome or Brave was found on this computer. Install one of them.');
  console.log(`\n  Trophy Cat is open, and every finished round is saved in\n  ${SETTINGS.file}\n\n  Close the game's window to stop.\n`);
  await new Promise<void>((done, fail) => {
    // Detached, because Windows would otherwise close the game in the middle of a round if this program stopped.
    const window = spawn(browser, windowArguments(url, PROFILE), { detached: true, stdio: 'ignore' });
    window.once('error', fail);
    window.once('exit', () => done());
  });
  // A game that was still open takes the new window, and then the browser started here is done at once.
  while (isOpen(PROFILE)) await setTimeout(1000);
}

/** Started from the icon there is no console to read, so a problem needs a message box. */
function tell(problem: string) {
  console.error(problem);
  if (process.platform !== 'win32') return;
  const box = "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show($env:TROPHY_CAT_PROBLEM, 'Trophy Cat')";
  spawnSync('powershell.exe', ['-NoProfile', '-Command', box], { env: { ...process.env, TROPHY_CAT_PROBLEM: problem }, windowsHide: true });
}

try {
  await runApp(SETTINGS, show);
} catch (error) {
  tell(`Trophy Cat could not start.\n\n${(error as Error).message}`);
  process.exitCode = 1;
}
