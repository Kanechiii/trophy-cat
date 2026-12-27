// Runs the game with the booth database. Start it with: npm run booth
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Database } from './database.ts';
import { boothServer } from './server.ts';

/** Always the same, because the browser keeps the leaderboard for one address. */
const PORT = 4180;
const root = resolve(import.meta.dirname, '..');
const folder = resolve(root, 'dist');
const file = resolve(root, 'data', 'trophy-cat.db');

if (!existsSync(resolve(folder, 'index.html'))) {
  console.error('The game is not built yet. Run: npm run booth');
  process.exit(1);
}
const database = new Database(file);
const server = boothServer(folder, database);
server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${PORT} is taken. Trophy Cat is probably running already, so look for its other window.` : error.message);
  process.exit(1);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Game:      http://localhost:${PORT}\n  Database:  ${file}\n\n  Keep this window open while people play. Ctrl + C stops it.\n`);
});
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => {
    database.close();
    process.exit(0);
  });
}
