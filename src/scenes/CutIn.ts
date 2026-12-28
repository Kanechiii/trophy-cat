import * as Phaser from 'phaser';
import { drawPage, makePage, type Page } from '../art/page';
import { sheetInfo } from '../art/sprites';
import { CUT_IN, SHAKE_MOST, shakeAt, wordAt, type Force } from '../game/cutin';
import type { View } from '../game/screen';

const PAPER = 'cutin_page';
/** The page is this much larger than the window on every side, so its jump never shows an edge. */
const SPARE = SHAKE_MOST + 1;
/** How far outside the window the corner clouds start, and how long they need. */
const CLOUD = { width: 190, height: 92, seconds: 0.18 };
/** The word creeps along the slant while it can be read, so the page never stands still. */
const CREEP = 9;

/** The manga page that announces a tougher cat. It covers the window for a moment, and then the round goes on. */
export class CutIn {
  private readonly paper: Phaser.GameObjects.Image;
  private readonly word: Phaser.GameObjects.Sprite;
  private readonly clouds: { image: Phaser.GameObjects.Image; way: 1 | -1 }[];
  private view!: View;
  private texture: Phaser.Textures.CanvasTexture | null = null;
  private pixels!: ImageData;
  private numbers!: Uint32Array;
  private page: Page | null = null;
  private frames = { pop: 0, hold: 0, gone: 0 };
  private force: Force = 1;
  /** Seconds since it began, or null while there is none. */
  private time: number | null = null;

  constructor(private readonly scene: Phaser.Scene, depth: number) {
    this.paper = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(depth).setVisible(false);
    this.clouds = ([['left', -1], ['right', 1]] as const).map(([frame, way]) => ({ image: scene.add.image(0, 0, 'page_clouds', `${frame}_0`).setDepth(depth + 1).setVisible(false), way }));
    this.word = scene.add.sprite(0, 0, 'sign_boss').setDepth(depth + 2).setVisible(false);
  }

  /** The window has another size. */
  resize(view: View) {
    this.view = view;
    this.page = null;
    if (this.time !== null) this.draw();
  }

  get up() {
    return this.time !== null;
  }

  /** Makes the page ahead of time, so nothing stutters when it is needed. */
  prepare(force: Force): Page {
    const [width, height] = [this.view.width + 2 * SPARE, this.view.height + 2 * SPARE];
    if (this.texture?.width !== width || this.texture.height !== height) {
      if (this.scene.textures.exists(PAPER)) this.scene.textures.remove(PAPER);
      this.texture = this.scene.textures.createCanvas(PAPER, width, height)!;
      this.pixels = this.texture.context.createImageData(width, height);
      this.numbers = new Uint32Array(this.pixels.data.buffer);
      this.paper.setTexture(PAPER);
    }
    if (this.page?.force !== force || this.page.width !== width || this.page.height !== height) this.page = makePage(width, height, force);
    return this.page;
  }

  start(sheet: string, force: Force) {
    const { clips } = sheetInfo(this.scene, sheet);
    this.frames = { pop: clips.pop!.frames, hold: clips.hold!.frames, gone: clips.gone!.frames };
    this.word.setTexture(sheet, 'pop_0');
    this.force = force;
    this.time = 0;
    this.draw();
  }

  /** True once, when the page has gone. */
  update(seconds: number): boolean {
    if (this.time === null) return false;
    this.time += seconds;
    if (this.time >= CUT_IN.end) {
      this.clear();
      return true;
    }
    this.draw();
    return false;
  }

  clear() {
    this.time = null;
    for (const part of [this.paper, this.word, ...this.clouds.map(({ image }) => image)]) part.setVisible(false);
  }

  private draw() {
    const time = this.time!;
    const { left, top, right, bottom, width, height } = this.view;
    const jump = shakeAt(time, this.force);
    drawPage(this.prepare(this.force), this.numbers, time);
    this.texture!.context.putImageData(this.pixels, 0, 0);
    this.texture!.refresh();
    this.paper.setVisible(true).setPosition(left - SPARE + jump.x, top - SPARE + jump.y);

    const stay = Phaser.Math.Clamp((time - CUT_IN.slam) / (CUT_IN.cut - CUT_IN.slam), 0, 1);
    const creep = Math.round((stay - 0.5) * CREEP);
    const frame = wordAt(time, this.frames);
    this.word.setVisible(frame !== null).setPosition(Math.floor(left + width / 2) + creep + jump.x, Math.floor(top + height / 2) - Math.round(creep / 2) + jump.y);
    if (frame) this.word.setFrame(frame);

    // The clouds roll in from their corners behind the word, and leave the same way.
    const come = Phaser.Math.Easing.Cubic.Out(Phaser.Math.Clamp((time - CUT_IN.open) / CLOUD.seconds, 0, 1));
    const go = Phaser.Math.Clamp((time - CUT_IN.cut) / (CUT_IN.end - CUT_IN.cut) * 1.6, 0, 1);
    const away = Math.round(CLOUD.width * (1 - come + go) - stay * 6);
    for (const { image, way } of this.clouds) {
      const x = way < 0 ? left : right - CLOUD.width;
      const y = way < 0 ? bottom - CLOUD.height : top;
      image.setVisible(away < CLOUD.width).setPosition(x + way * Math.max(0, away) + jump.x, y - way * Math.round(Math.max(0, away) / 2) + jump.y);
    }
  }
}
