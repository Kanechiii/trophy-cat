import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../game/screen';
import { speaker } from '../sound';
import { DEFAULT_VOLUMES, type VolumeName } from '../sound/volume';
import { followView } from './view';

/** How far the button sits from the corner of the window. */
const CORNER = 18;
const PANEL = { x: WIDTH / 2, y: 128, width: 264, height: 144 };
const ROWS: [name: VolumeName, label: string][] = [['master', 'MASTER'], ['music', 'MUSIC'], ['effects', 'EFFECTS']];
const CELL = { width: 12, height: 14, gap: 13 };
const CELLS_X = PANEL.x - 38;
const rowY = (row: number) => 98 + row * 22;
/** A panel left open closes by itself, so the next player is never stuck. */
const CLOSE_SECONDS = 12;
const INK = 0x04121c;
const BLUE = 0x00aeef;
const EMPTY = 0xcdf1fd;

/** The volume button and its panel. It sits on top, and holds the round still while the panel is open. */
export class SoundScene extends Phaser.Scene {
  private button!: Phaser.GameObjects.Image;
  private panel!: Phaser.GameObjects.Container;
  private cells = {} as Record<VolumeName, Phaser.GameObjects.Rectangle[]>;
  private numbers = {} as Record<VolumeName, Phaser.GameObjects.BitmapText>;
  private note!: Phaser.GameObjects.BitmapText;
  private dragging: VolumeName | null = null;
  private idle = 0;
  /** What the M key goes back to. */
  private loud = DEFAULT_VOLUMES.master;

  constructor() {
    super('sound');
  }

  create() {
    this.button = this.add.image(0, 0, 'sound', 'on_0').setInteractive({ useHandCursor: true });
    this.button.on(Phaser.Input.Events.POINTER_DOWN, () => (this.isOpen ? this.close() : this.open()));

    // Covers the whole screen, so no click reaches the game underneath.
    const cover = this.add.rectangle(0, 0, WIDTH, HEIGHT, INK, 0.6).setOrigin(0).setInteractive();
    cover.on(Phaser.Input.Events.POINTER_DOWN, () => this.close());
    const back = this.add.nineslice(PANEL.x, PANEL.y, 'panels', 'white_0', PANEL.width, PANEL.height).setInteractive();
    const done = this.add.nineslice(PANEL.x, 178, 'panels', 'blue_0', 84, 26).setInteractive({ useHandCursor: true });
    done.on(Phaser.Input.Events.POINTER_DOWN, () => this.close());
    this.note = this.letters(PANEL.x, 72, 'SOUND');
    this.panel = this.add.container(0, 0, [cover, back, done, this.letters(PANEL.x, 177, 'DONE'), this.note]);
    ROWS.forEach(([name, label], row) => this.addRow(name, label, rowY(row)));
    this.panel.setVisible(false);
    this.children.bringToTop(this.button);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.idle = 0;
      if (this.dragging && p.isDown) this.slide(this.dragging, p.worldX);
    });
    const release = () => (this.dragging = null);
    this.input.on(Phaser.Input.Events.POINTER_UP, release);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, release);
    followView(this, (view) => {
      this.button.setPosition(view.right - CORNER, view.bottom - CORNER);
      cover.setPosition(view.left, view.top).setSize(view.width, view.height);
    });
    this.draw();
  }

  get isOpen() {
    return this.panel.visible;
  }

  /** Turns everything off, or back to the volume it had. */
  toggleMute() {
    const { master } = speaker.volumes.now;
    if (master) this.loud = master;
    speaker.setVolume('master', master ? 0 : this.loud);
    this.idle = 0;
    this.draw();
  }

  override update(_time: number, delta: number) {
    if (!this.isOpen) return;
    this.idle += Math.min(delta / 1000, 0.1);
    if (this.idle >= CLOSE_SECONDS) this.close();
  }

  private addRow(name: VolumeName, label: string, y: number) {
    const cell = (i: number, edge: number, colour: number) =>
      this.add.rectangle(CELLS_X + i * CELL.gap + edge, y - CELL.height / 2 + edge, CELL.width - 2 * edge, CELL.height - 2 * edge, colour).setOrigin(0);
    const outlines = Array.from({ length: 10 }, (_, i) => cell(i, 0, INK));
    this.cells[name] = Array.from({ length: 10 }, (_, i) => cell(i, 1, EMPTY));
    this.numbers[name] = this.letters(PANEL.x + 112, y, '0');
    // Wider than the cells, so 0 and 10 are easy to reach.
    const area = this.add.zone(CELLS_X - 12, y - 11, 10 * CELL.gap + 20, 22).setOrigin(0).setInteractive({ useHandCursor: true });
    area.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.dragging = name;
      this.slide(name, p.worldX);
    });
    this.panel.add([this.letters(PANEL.x - 116, y, label).setOrigin(0, 0.5), ...outlines, ...this.cells[name], this.numbers[name], area]);
  }

  private slide(name: VolumeName, x: number) {
    this.idle = 0;
    const level = Phaser.Math.Clamp(Math.ceil((x - CELLS_X) / CELL.gap), 0, 10);
    if (level === speaker.volumes.now[name]) return;
    speaker.setVolume(name, level);
    if (name !== 'music') speaker.play([{ sound: 'catch_metal' }]);
    this.draw();
  }

  private open() {
    speaker.play([{ sound: 'click' }]);
    this.scene.pause('play');
    this.idle = 0;
    this.panel.setVisible(true);
    this.draw();
  }

  close() {
    if (!this.isOpen) return;
    speaker.play([{ sound: 'click' }]);
    this.dragging = null;
    this.panel.setVisible(false);
    this.scene.resume('play');
  }

  private draw() {
    const { now } = speaker.volumes;
    this.button.setFrame(now.master && !speaker.broken ? 'on_0' : 'off_0');
    this.note.setText(speaker.broken ? 'THIS BROWSER HAS NO SOUND' : 'SOUND');
    for (const [name] of ROWS) {
      this.cells[name].forEach((cell, i) => cell.setFillStyle(i < now[name] ? BLUE : EMPTY));
      this.numbers[name].setText(String(now[name]));
    }
  }

  private letters(x: number, y: number, text: string) {
    return this.add.bitmapText(x, y, 'letters_ink', text).setLetterSpacing(-2).setOrigin(0.5);
  }
}
