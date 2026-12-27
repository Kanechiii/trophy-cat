// Runs the game with the booth database, for any browser. Start it with: npm run booth
import { openBooth, SETTINGS } from './booth.ts';

try {
  const booth = await openBooth(SETTINGS);
  console.log(`\n  Game:      ${booth.url}\n  Database:  ${SETTINGS.file}\n\n  Keep this window open while people play. Ctrl + C stops it.\n`);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => void booth.close().then(() => process.exit(0)));
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
