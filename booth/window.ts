import { openBooth, PortTaken, runningAt, type Booth, type Settings } from './booth.ts';

/** `handed over` means that a browser which already ran took the window, so nobody can tell when it closes. */
export type Shown = 'closed' | 'handed over';

/** Database, game and window together. Gives the booth back when it has to stay open without a window to watch. */
export async function runApp(settings: Settings, show: (url: string) => Promise<Shown>): Promise<'stopped' | 'was running' | Booth> {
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
    if ((await show(booth.url)) === 'handed over') return booth;
  } catch (error) {
    await booth.close();
    throw error;
  }
  await booth.close();
  return 'stopped';
}
