import { openBooth, PortTaken, runningAt, type Booth, type Settings } from './booth.ts';

/** Database, game and window together. `show` is done when the window is closed. */
export async function runApp(settings: Settings, show: (url: string) => Promise<void>): Promise<'stopped' | 'was running'> {
  let booth: Booth;
  try {
    booth = await openBooth(settings);
  } catch (error) {
    const url = error instanceof PortTaken ? await runningAt(settings.port) : null;
    if (!url) throw error;
    await show(url);
    return 'was running';
  }
  try {
    await show(booth.url);
  } finally {
    await booth.close();
  }
  return 'stopped';
}
