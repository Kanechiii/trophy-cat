/** The sprite sheets without Phaser, because a phone should not load a whole game engine for one card. */
type Frame = { filename: string; frame: { x: number; y: number; w: number; h: number }; spriteSourceSize: { x: number; y: number } };
type SheetFile = { fps: number; cell: [number, number]; pivot_pixels_from_top_left: [number, number]; clips: Record<string, { frames: number; loop: boolean }>; order?: string; frames: Frame[] };
type Sheet = SheetFile & { image: HTMLImageElement; named: Map<string, Frame> };
export type Pen = CanvasRenderingContext2D;

const FOLDER = '../assets/sprites';
const VERSION = `?v=${ART_VERSION}`;

async function picture(name: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = `${FOLDER}/${name}.png${VERSION}`;
  await image.decode();
  return image;
}

async function load(name: string): Promise<Sheet> {
  const [answer, image] = await Promise.all([fetch(`${FOLDER}/${name}.json${VERSION}`), picture(name)]);
  if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
  const file = (await answer.json()) as SheetFile;
  return { ...file, image, named: new Map(file.frames.map((f) => [f.filename, f])) };
}

/** Phone connections drop, so everything gets a second and a third chance. */
async function patiently<T>(work: () => Promise<T>, tries = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await work();
    } catch (error) {
      if (i >= tries) throw error;
      await new Promise((ready) => setTimeout(ready, 500 * i));
    }
  }
}

/** The narrow and the heavy letters: how far apart they stand. The height is the cell's. */
const STEP: Record<string, number> = { letters: 6, bold_ink: 8, bold_white: 8, points_edge: 9, points_gold: 9, points_red: 9 };

export class Art {
  private constructor(private readonly sheets: Map<string, Sheet>, readonly sky: HTMLImageElement) {}

  static async load(names: readonly string[]): Promise<Art> {
    const [sky, ...sheets] = await Promise.all([patiently(() => picture('landing_sky')), ...names.map((name) => patiently(() => load(name)))]);
    return new Art(new Map(names.map((name, i) => [name, sheets[i]!])), sky);
  }

  /** The frame of a clip at this moment. One that does not loop stops at its end. */
  at(sheet: string, clip: string, seconds: number): string {
    const { fps, clips } = this.sheets.get(sheet)!;
    const { frames, loop } = clips[clip]!;
    const n = Math.max(0, Math.floor(seconds * fps));
    return `${clip}_${loop ? n % frames : Math.min(n, frames - 1)}`;
  }

  /** `x` and `y` are where the frame's pivot goes. */
  draw(pen: Pen, sheet: string, frame: string, x: number, y: number, scale = 1) {
    const { image, named, pivot_pixels_from_top_left: [px, py] } = this.sheets.get(sheet)!;
    const { frame: f, spriteSourceSize: inside } = named.get(frame)!;
    pen.drawImage(image, f.x, f.y, f.w, f.h, Math.round(x + (inside.x - px) * scale), Math.round(y + (inside.y - py) * scale), f.w * scale, f.h * scale);
  }

  /** Words with their middle at `x` and `y`, or starting at `x`. */
  words(pen: Pen, font: string, text: string, x: number, y: number, { scale = 1, start = false } = {}) {
    const { image, cell: [w, h], order } = this.sheets.get(font)!;
    const step = STEP[font]!;
    const left = start ? x : Math.round(x - ((text.length * step + w - step) * scale) / 2);
    const top = Math.round(y - (h * scale) / 2);
    [...text].forEach((letter, i) => {
      const n = order!.indexOf(letter);
      if (n >= 0) pen.drawImage(image, n * w, 0, w, h, left + i * step * scale, top, w * scale, h * scale);
    });
  }

  /** A button or a box in any size, from a sheet with a border of 8 pixels. */
  panel(pen: Pen, colour: 'white' | 'blue', width: number, height: number) {
    const { image, named } = this.sheets.get('panels')!;
    const { x, y } = named.get(`${colour}_0`)!.frame;
    const cut = (size: number) => [[0, 8, 0, 8], [8, 8, 8, size - 16], [16, 8, size - 8, 8]] as const;
    for (const [sx, sw, dx, dw] of cut(width)) for (const [sy, sh, dy, dh] of cut(height)) pen.drawImage(image, x + sx, y + sy, sw, sh, dx, dy, dw, dh);
  }
}
