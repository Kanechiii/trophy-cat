import type { Controls } from './game/controls';
import type { Safe } from './game/screen';

type Phone = { on: boolean; upright(): boolean; safe(): Safe };

/** From src/loading/phone.js, which is in the page long before the game. Off on a computer, on a tablet, and where a phone's browser asks for the desktop site. */
export const phone = (globalThis as { trophyPhone?: Phone }).trophyPhone ?? { on: false, upright: () => false, safe: () => ({ left: 0, bottom: 0 }) };

/** On an iPhone only the Home Screen icon opens a page without the browser's bars. */
export const needsHomeScreen = () => phone.on && !document.documentElement.requestFullscreen && !(navigator as { standalone?: boolean }).standalone;

/** How the signs and the help show a round. A finger does what the mouse does. */
export type Hand = Controls | 'touch';
export const handFor = (controls: Controls): Hand => (phone.on ? 'touch' : controls);
