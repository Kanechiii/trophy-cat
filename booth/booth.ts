import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Database } from './database.ts';
import { boothServer, MARK } from './server.ts';

export type Settings = { folder: string; file: string; port: number };

/** The setup file for Windows puts a file named "installed" beside the game. That copy keeps its scores apart, so updating or removing it leaves them alone. */
export function settingsFor(root: string, env: Record<string, string | undefined>, exists: (file: string) => boolean): Settings {
  const data = env.LOCALAPPDATA && exists(resolve(root, 'installed')) ? resolve(env.LOCALAPPDATA, 'Trophy Cat') : resolve(root, 'data');
  // The port is always the same, because the browser keeps the leaderboard for one address.
  return { folder: resolve(root, 'dist'), file: resolve(data, 'trophy-cat.db'), port: 4180 };
}
export const SETTINGS = settingsFor(resolve(import.meta.dirname, '..'), process.env, existsSync);

export type Booth = { url: string; close: () => Promise<void> };

export class PortTaken extends Error {
  constructor(port: number) {
    super(`Port ${port} is taken. Trophy Cat is probably running already, so look for its other window.`);
  }
}

const addressOf = (port: number) => `http://localhost:${port}`;

/** Opens the database and then the game, so no round can end before there is a place for it. */
export async function openBooth({ folder, file, port }: Settings): Promise<Booth> {
  if (!existsSync(resolve(folder, 'index.html'))) throw new Error('The files of the game are missing. Install Trophy Cat again, or run: npm run app:install');
  const database = new Database(file);
  const server = boothServer(folder, database);
  try {
    await new Promise<void>((done, fail) => {
      server.once('error', (error: NodeJS.ErrnoException) => fail(error.code === 'EADDRINUSE' ? new PortTaken(port) : error));
      server.listen(port, '127.0.0.1', done);
    });
  } catch (error) {
    database.close();
    throw error;
  }
  return {
    url: addressOf(port),
    close: () => new Promise((done) => {
      server.close(() => {
        database.close();
        done();
      });
      server.closeAllConnections();
    }),
  };
}

/** The address of a Trophy Cat that already runs on this computer. */
export async function runningAt(port: number): Promise<string | null> {
  try {
    const answer = await fetch(addressOf(port), { signal: AbortSignal.timeout(3000) });
    return (await answer.text()).includes(MARK) ? addressOf(port) : null;
  } catch {
    return null;
  }
}
