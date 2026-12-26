import type { View } from '../game/screen';

/** Where a sharp picture sits, in game pixels: its top left corner and its width. */
export type Spot = { x: number; y: number; width: number };

/** Where that is on the page. The canvas starts in the corner of the window. */
export const onPage = (spot: Spot, view: View) => ({ left: (spot.x - view.left) * view.zoom, top: (spot.y - view.top) * view.zoom, width: spot.width * view.zoom });

/** Somebody's official logo as its own picture on top of the canvas, so it never becomes game pixels. The mouse goes through it. */
export class SharpPicture {
  private readonly image = new Image();

  constructor(id: string, name: string, source: string, private readonly spot: Spot) {
    this.image.id = id;
    this.image.className = 'sharp';
    this.image.alt = name;
    this.image.draggable = false;
    this.image.hidden = true;
    this.image.src = source;
    document.body.append(this.image);
  }

  /** `lower` moves it down by that many game pixels, for a logo on a pressed button. */
  place(view: View, lower = 0) {
    const { left, top, width } = onPage({ ...this.spot, y: this.spot.y + lower }, view);
    Object.assign(this.image.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  }

  show(on: boolean) {
    if (this.image.hidden === on) this.image.hidden = !on;
  }
}
