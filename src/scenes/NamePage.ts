import type * as Phaser from 'phaser';
import { moveFocus } from '../game/focus';
import type { KeyAction } from '../game/keys';
import { DONE, NAME_PAGE, nameKeyAt, nameTimeLeft, type NameKey } from '../game/namepage';
import { MOST_LETTERS, isKind, typeInto } from '../game/nickname';
import { HEIGHT, WIDTH } from '../game/screen';
import { gameSound } from '../sound';
import { Ring } from './Ring';

const [INK, BLUE] = [0x04121c, 0x00aeef];
const SLOT = { y: 80, step: 17 };
const HINT = 'NOT YOUR REAL NAME, PLEASE';
const BAR = { y: 229, width: 226 };

type Letters = Phaser.GameObjects.BitmapText;

/** Where a player enters a nickname, with the mouse, the arrow keys or by typing. Skipping it is always one press. */
export class NamePage {
  private readonly box: Phaser.GameObjects.Container;
  private readonly ring: Ring;
  private readonly slots: Letters[] = [];
  private readonly cursor: Phaser.GameObjects.Rectangle;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly hint: Letters;
  private name = '';
  private focus = 0;
  private open = 0;
  private idle = 0;

  /** `onDone` gets the name, or null to keep the made-up one. `onLeft` is for a player who walked away. */
  constructor(scene: Phaser.Scene, depth: number, private readonly onDone: (name: string | null) => void, private readonly onLeft: () => void) {
    const letters = (x: number, y: number, text: string, colour = 'ink') => scene.add.bitmapText(x, y, `bold_${colour}`, text).setLetterSpacing(-2).setOrigin(0.5);
    const panel = (x: number, y: number, width: number, height: number, colour: string) => scene.add.nineslice(x, y, 'panels', `${colour}_0`, width, height);
    const x = (i: number) => WIDTH / 2 + (i - (MOST_LETTERS - 1) / 2) * SLOT.step;
    this.slots = Array.from({ length: MOST_LETTERS }, (_, i) => letters(x(i), SLOT.y, ''));
    const lines = this.slots.map((slot) => scene.add.rectangle(slot.x, SLOT.y + 10, SLOT.step - 4, 2, INK));
    this.cursor = scene.add.rectangle(x(0), SLOT.y + 10, SLOT.step - 4, 2, BLUE);
    this.hint = letters(WIDTH / 2, 58, HINT);
    this.bar = scene.add.rectangle(WIDTH / 2 - BAR.width / 2, BAR.y, BAR.width, 2, BLUE).setOrigin(0, 0.5);
    const keys = NAME_PAGE.flatMap(({ label, x, y, width, height, press }) => {
      const face = panel(x, y, width, height, press === 'done' ? 'blue' : 'white').setInteractive({ useHandCursor: true });
      return [face, letters(x, y - 1, label)];
    });
    this.box = scene.add.container(0, 0, [panel(WIDTH / 2, HEIGHT / 2, 268, 214, 'white'), letters(WIDTH / 2, 41, 'PICK A NICKNAME', 'blue'), this.hint, ...lines, this.cursor, ...this.slots, ...keys, this.bar]).setDepth(depth);
    this.ring = new Ring(scene, depth + 1);
  }

  destroy() {
    this.box.destroy();
    this.ring.destroy();
  }

  update(seconds: number) {
    this.open += seconds;
    this.idle += seconds;
    const left = nameTimeLeft(this.idle, this.open);
    this.bar.setScale(left, 1);
    this.cursor.setVisible(this.name.length < MOST_LETTERS && Math.floor(this.open * 2) % 2 === 0);
    this.ring.show(NAME_PAGE[this.focus]!, this.open);
    if (left <= 0) this.onLeft();
  }

  /** A mouse that moves means somebody is still here. */
  stay() {
    this.idle = 0;
  }

  click(x: number, y: number) {
    this.idle = 0;
    const at = nameKeyAt(x, y);
    if (at < 0) return;
    this.focus = at;
    this.press(NAME_PAGE[at]!.press);
  }

  key(action: KeyAction) {
    this.idle = 0;
    if (action === 'press') this.press(NAME_PAGE[this.focus]!.press);
    else if (action === 'erase') this.press('erase');
    else if (action === 'back') this.press('skip');
    else if (typeof action === 'object') {
      this.press(action);
      // Somebody who types ends with Enter.
      this.focus = DONE;
    } else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') this.focus = moveFocus(NAME_PAGE, this.focus, action);
  }

  private press(what: NameKey['press']) {
    if (what === 'done') return this.finish();
    if (what === 'skip') {
      gameSound.click();
      return this.onDone(null);
    }
    gameSound.type(what === 'erase');
    this.write(what === 'erase' ? this.name.slice(0, -1) : typeInto(this.name, what.type));
    if (this.name.length === MOST_LETTERS) this.focus = DONE;
  }

  private finish() {
    const fine = !this.name || isKind(this.name);
    if (fine) {
      if (this.name) gameSound.go();
      else gameSound.click();
      return this.onDone(this.name || null);
    }
    gameSound.no();
    this.write('');
    this.focus = 0;
    this.hint.setText('PLEASE TRY ANOTHER NAME');
  }

  private write(name: string) {
    this.name = name;
    this.hint.setText(HINT);
    this.slots.forEach((slot, i) => slot.setText(name[i] ?? ''));
    this.cursor.x = this.slots[Math.min(name.length, MOST_LETTERS - 1)]!.x;
  }
}
