import * as Phaser from 'phaser';
import { drawPage, makePage, type Page } from '../art/page';
import { sheetInfo } from '../art/sprites';
import { CUT_IN, PAGE, shakeAt, wordAt, type Force } from '../game/cutin';

const PAPER = 'cutin_page';
/** The clouds puff out of two corners of the page, this far over its edge. */
const CLOUD = { width: 84, height: 40, over: 7 };
/** The word creeps along the slant while it can be read, so the page never stands still. */
const CREEP = 5;

/** The manga page that announces a tougher cat. It sits below the shelf for a moment, and then the round goes on. */
export class CutIn {
  private readonly paper: Phaser.GameObjects.Image;
  private readonly word: Phaser.GameObjects.Sprite;
  private readonly clouds: { image: Phaser.GameObjects.Image; way: 1 | -1 }[];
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

  get up() {
    return this.time !== null;
  }

  /** Makes the page ahead of time, so nothing stutters when it is needed. */
  prepare(force: Force): Page {
    const { width, height } = PAGE;
    if (!this.texture) {
      if (this.scene.textures.exists(PAPER)) this.scene.textures.remove(PAPER);
      this.texture = this.scene.textures.createCanvas(PAPER, width, height)!;
      this.pixels = this.texture.context.createImageData(width, height);
      this.numbers = new Uint32Array(this.pixels.data.buffer);
      this.paper.setTexture(PAPER);
    }
    if (this.page?.force !== force) this.page = makePage(width, height, force);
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
    const [left, top] = [PAGE.x - PAGE.width / 2, PAGE.y - PAGE.height / 2];
    const jump = shakeAt(time, this.force);
    drawPage(this.prepare(this.force), this.numbers, time);
    this.texture!.context.putImageData(this.pixels, 0, 0);
    this.texture!.refresh();
    this.paper.setVisible(true).setPosition(left + jump.x, top + jump.y);

    const stay = Phaser.Math.Clamp((time - CUT_IN.slam) / (CUT_IN.cut - CUT_IN.slam), 0, 1);
    const creep = Math.round((stay - 0.5) * CREEP);
    const frame = wordAt(time, this.frames);
    this.word.setVisible(frame !== null).setPosition(PAGE.x + creep + jump.x, PAGE.y - Math.round(creep / 2) + jump.y);
    if (frame) this.word.setFrame(frame);

    for (const { image, way } of this.clouds) {
      const x = way < 0 ? left - CLOUD.over : left + PAGE.width - CLOUD.width + CLOUD.over;
      const y = way < 0 ? top + PAGE.height - CLOUD.height + 2 : top - 2;
      image.setVisible(time >= CUT_IN.slam && time < CUT_IN.cut).setPosition(x + way * Math.round(stay * 3) + jump.x, y + jump.y);
    }
  }
}
