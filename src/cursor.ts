import type * as Phaser from 'phaser';

const SHEET = 'cursor';
const LOOKS = { up: 'up_0', down: 'down_0' };
/** Browsers draw no cursor larger than this. */
const MOST = 128;
/** What a browser answers when it cannot give a drawn picture back. */
const NOTHING = 'data:,';

/**
 * The game's own cursor, the same arrow as in the help and the demo, with pixels as large as the game's.
 * The browser draws it, so it never lags behind the hand. A browser swaps a large cursor for its own where
 * the picture would cross the edge of the window, so there the page draws it.
 * A browser that cannot give the picture back keeps its own cursor.
 */
export class GameCursor {
  private readonly drawn = document.createElement('img');
  private pictures = { up: '', down: '' };
  private size = { width: 0, height: 0, x: 0, y: 0 };
  private isDown = false;
  private works = false;

  constructor(private readonly game: Phaser.Game) {
    this.drawn.className = 'cursor';
    this.drawn.alt = '';
    this.drawn.hidden = true;
    document.body.append(this.drawn);
    window.addEventListener('pointermove', (event) => this.follow(event));
    window.addEventListener('pointerdown', (event) => this.press(event, true));
    for (const name of ['pointerup', 'pointercancel'] as const) window.addEventListener(name, (event) => this.press(event, false));
    document.documentElement.addEventListener('pointerleave', () => this.leave());
    window.addEventListener('blur', () => this.leave());
  }

  /** Call this again when the window changes size. */
  resize(zoom: number) {
    const ratio = window.devicePixelRatio || 1;
    const sharp = CSS.supports('cursor', 'image-set(url("a.png") 2x) 1 1, default');
    // Whole screen pixels, so no pixel of the arrow is wider than the next.
    const scale = Math.max(1, Math.round(zoom * (sharp ? ratio : 1)));
    const shown = sharp ? scale / ratio : scale;
    const frame = this.game.textures.getFrame(SHEET, LOOKS.up)!;
    this.size = { width: frame.realWidth * shown, height: frame.realHeight * shown, x: frame.pivotX * frame.realWidth * shown, y: frame.pivotY * frame.realHeight * shown };
    const root = document.documentElement;
    this.works = this.picture(LOOKS.up, scale) !== NOTHING;
    root.classList.toggle('own-cursor', this.works);
    if (!this.works) return this.leave();
    for (const look of ['up', 'down'] as const) {
      const url = this.picture(LOOKS[look], scale);
      this.pictures[look] = url;
      const image = sharp ? `image-set(url("${url}") ${ratio}x)` : `url("${url}")`;
      root.style.setProperty(`--cursor-${look}`, `${image} ${Math.round(this.size.x)} ${Math.round(this.size.y)}, default`);
    }
    this.drawn.style.width = `${this.size.width}px`;
    this.look();
  }

  private picture(name: string, scale: number) {
    const frame = this.game.textures.getFrame(SHEET, name)!;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [frame.realWidth * scale, frame.realHeight * scale];
    const pen = canvas.getContext('2d')!;
    pen.imageSmoothingEnabled = false;
    pen.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, frame.x * scale, frame.y * scale, frame.cutWidth * scale, frame.cutHeight * scale);
    return canvas.toDataURL();
  }

  private follow(event: PointerEvent) {
    const { width, height, x, y } = this.size;
    const [left, top] = [event.clientX - x, event.clientY - y];
    const crosses = left < 0 || top < 0 || left + width > window.innerWidth || top + height > window.innerHeight;
    // Only over the game. A question for staff lies on top of everything the page draws.
    const own = this.works && event.pointerType === 'mouse' && event.target instanceof HTMLCanvasElement && (crosses || Math.max(width, height) > MOST);
    document.documentElement.classList.toggle('drawn-cursor', own);
    this.drawn.hidden = !own;
    if (!own) return;
    // On whole screen pixels, or its edges blur.
    const ratio = window.devicePixelRatio || 1;
    const whole = (at: number) => Math.round(at * ratio) / ratio;
    this.drawn.style.transform = `translate(${whole(left)}px, ${whole(top)}px)`;
  }

  private press(event: PointerEvent, down: boolean) {
    this.isDown = down;
    this.look();
    this.follow(event);
  }

  private look() {
    document.documentElement.classList.toggle('pressed', this.isDown);
    if (this.works) this.drawn.src = this.pictures[this.isDown ? 'down' : 'up'];
  }

  private leave() {
    this.drawn.hidden = true;
    this.isDown = false;
    this.look();
  }
}
