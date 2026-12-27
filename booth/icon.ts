// The desktop icon starts this. It starts the app without a console window and is done at once.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

spawn(process.execPath, [resolve(import.meta.dirname, 'app.ts')], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
