import logo from '../../third-party/cloud9/C9_Stacked_Color.png?inline';
import type { View } from '../game/screen';
import type { PlaceId } from './places';

/** Where the logo hangs in the arena, in game pixels. Its board is drawn in `art/source/places.py`. */
export const LOGO = { x: 401, y: 16, width: 38 };
export const BOARD = { x: 396, y: 11, width: 48, height: 48 };

/** What the player is looking at. Everything except `place` would cover or dim the logo. */
export type Sight = { place: PlaceId; result: boolean; menu: boolean; landing: boolean; fading: boolean; asking: boolean };

export const showsLogo = (now: Sight): boolean => now.place === 'arena' && !now.result && !now.menu && !now.landing && !now.fading && !now.asking;

/** Where the logo goes on the page. The canvas starts in the corner of the window. */
export const logoSpot = (view: View) => ({ left: (LOGO.x - view.left) * view.zoom, top: (LOGO.y - view.top) * view.zoom, width: LOGO.width * view.zoom });

/** The official logo as its own sharp picture on top of the canvas, so it never becomes game pixels. */
export class Cloud9Logo {
  private readonly image = new Image();

  constructor() {
    this.image.id = 'cloud9';
    this.image.alt = 'Cloud9';
    this.image.draggable = false;
    this.image.hidden = true;
    this.image.src = logo;
    document.body.append(this.image);
  }

  place(view: View) {
    const { left, top, width } = logoSpot(view);
    Object.assign(this.image.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  }

  show(on: boolean) {
    if (this.image.hidden === on) this.image.hidden = !on;
  }
}
