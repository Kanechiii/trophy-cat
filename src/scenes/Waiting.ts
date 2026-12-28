import * as Phaser from 'phaser';
import { BOARD, CARD, PAWS, cardX, rankLook, rowY } from '../art/leaderboard';
import { GOAL_PANEL } from '../art/goal';
import { SLOTS } from '../game/screen';
import { goalAt } from '../game/boothgoal';
import { pawsFor, type Entry, type Shelf } from '../game/shelf';
import { showingAt, waitingSeconds, type Showing } from '../game/waiting';
import { GoalFill } from './GoalBar';
import { RED_INK, pointsText } from './Points';

/** The rows come in one after the other. */
const ROW_EVERY = 0.07;
/** Two numbers fit in the art. */
const MOST_SAVED = 99;

const savedText = (entry: Entry) => (entry.saved === null ? '-' : String(Math.min(MOST_SAVED, entry.saved)));

/** What stands in the room while the cat naps: today's best players, the booth goal, then a card for each trophy. In between, the cat plays at the glass and the room is free. */
export class Waiting {
  private boxes: Phaser.GameObjects.Container[] = [];
  /** Words and medals, in the order they appear. */
  private steps: Phaser.GameObjects.Container[] = [];
  private picture: { sprite: Phaser.GameObjects.Sprite; sheet: string; look: string } | null = null;
  private goal: GoalFill | null = null;
  private part = -1;
  private closing = false;
  /** The age at which the picture had unfolded, so the words never stick out of it. */
  private openAt: number | null = null;
  /** Trophies with a card, the best player first. */
  private readonly slots: number[];

  constructor(private readonly scene: Phaser.Scene, private readonly shelf: Shelf, private readonly entries: readonly Entry[], private readonly depth: number) {
    this.slots = entries.map((_, slot) => slot).filter((slot) => cardX(slot) !== null).sort((a, b) => entries[b]!.score - entries[a]!.score);
  }

  /** One round of everything. */
  get seconds() {
    return waitingSeconds(this.slots.length);
  }

  update(time: number): Showing {
    const showing = showingAt(time, this.slots.length);
    const { part, show, age, closing } = showing;
    if (part !== this.part) {
      this.destroy();
      this.part = part;
      if (show.kind === 'board') this.board();
      else if (show.kind === 'goal') this.boothGoal();
      else if (show.kind === 'card') this.card(this.slots[show.card]!);
    }
    if (!this.picture) return showing;
    if (closing && !this.closing) this.play('close');
    this.closing = closing;
    if (this.openAt === null && this.picture.sprite.anims.getName().includes('/still')) this.openAt = age;
    const { openAt } = this;
    if (openAt !== null) this.goal?.grow(age - openAt - ROW_EVERY);
    this.steps.forEach((step, i) => step.setVisible(!closing && openAt !== null && age >= openAt + i * ROW_EVERY));
    return showing;
  }

  destroy() {
    this.boxes.forEach((box) => box.destroy());
    this.boxes = [];
    this.steps = [];
    this.picture = null;
    this.goal = null;
    this.openAt = null;
    this.closing = false;
    this.part = -1;
  }

  private board() {
    const rows = this.shelf.board(BOARD.rows).map((entry, i) => {
      const [x, y] = [0, rowY(i)];
      const newest = entry === this.shelf.newest;
      return this.scene.add.container(x, y, [
        ...(newest ? [this.image(0, 0, 'board_new', 'still_0')] : []),
        this.image(BOARD.medal, 0, 'medals_small', `${this.look(entry)}_0`),
        this.letters(BOARD.medal, 0, this.rank(entry), 0.5),
        this.letters(BOARD.name, 0, entry.name.toUpperCase(), 0),
        ...this.paws(entry, BOARD.paws, 0, BOARD.pawStep),
        this.letters(BOARD.saved, 0, savedText(entry), 1),
        this.points(BOARD.points, 0, entry, '', 1),
      ]);
    });
    this.open(BOARD.x, BOARD.y, 'board', '', rows);
  }

  private boothGoal() {
    const { line, bar, call } = GOAL_PANEL;
    const { total, goal } = goalAt(this.shelf.saved);
    this.goal = new GoalFill(this.scene, bar, 0, total, true);
    const words = (y: number, text: string, font: string) => this.scene.add.container(0, y, [this.scene.add.bitmapText(0, 0, font, text).setLetterSpacing(-2).setOrigin(0.5)]);
    this.open(BOARD.x, BOARD.y, 'goal', '', [
      words(line, `${total.toLocaleString('en-US')} OF ${goal.toLocaleString('en-US')} TROPHIES SAVED`, 'bold_ink'),
      this.goal,
      words(call, 'EVERY TROPHY YOU SAVE COUNTS', 'letters_ink'),
    ]);
  }

  private card(slot: number) {
    const entry = this.entries[slot]!;
    const look = this.look(entry);
    const { medal, rank, name } = CARD;
    const words = this.scene.add.container(0, 0, [
      this.scene.add.sprite(medal.x, medal.y, 'medals').play(`medals/${look}`),
      this.letters(rank.x, rank.y, this.rank(entry), 0.5),
      this.letters(name.x, name.y, entry.name.toUpperCase(), 0),
      this.image(CARD.icon, CARD.points, 'icons', 'points_0'),
      this.points(CARD.text, CARD.points, entry, ' POINTS', 0),
      this.image(CARD.icon, CARD.saved, 'icons', 'saved_0'),
      this.letters(CARD.text, CARD.saved, `${savedText(entry)} SAVED`, 0),
      ...this.paws(entry, CARD.paws, CARD.saved, CARD.pawStep),
    ]);
    this.open(cardX(slot)!, CARD.y, 'card', `_${look}`, [words]);
    this.boxes.push(this.scene.add.container(SLOTS[slot]!, CARD.tail, [this.image(0, 0, 'card_tail', 'still_0')]).setDepth(this.depth));
  }

  private open(x: number, y: number, sheet: string, look: string, steps: Phaser.GameObjects.Container[]) {
    const sprite = this.scene.add.sprite(0, 0, sheet);
    this.picture = { sprite, sheet, look };
    this.play('open');
    sprite.chain(`${sheet}/still${look}`);
    this.steps = steps.map((step) => step.setVisible(false));
    this.boxes.push(this.scene.add.container(x, y, [sprite, ...steps]).setDepth(this.depth));
  }

  private play(clip: 'open' | 'close') {
    const { sprite, sheet, look } = this.picture!;
    sprite.play(`${sheet}/${clip}${look}`);
  }

  /** Samples are made up, so they have no rank. */
  private rank(entry: Entry) {
    return entry.sample ? '-' : String(this.shelf.rank(entry));
  }

  private look(entry: Entry) {
    return entry.sample ? 'plain' : rankLook(this.shelf.rank(entry));
  }

  /** How far the player got with the cat, as filled paws. */
  private paws(entry: Entry, x: number, y: number, step: number) {
    const filled = pawsFor(entry.score);
    return Array.from({ length: PAWS }, (_, i) => this.image(x + i * step, y, 'icons', i < filled ? 'paw_on_0' : 'paw_off_0'));
  }

  private image(x: number, y: number, sheet: string, frame: string) {
    return this.scene.add.image(x, y, sheet, frame);
  }

  private points(x: number, y: number, { score }: Entry, after: string, origin: number) {
    const text = this.letters(x, y, pointsText(score) + after, origin);
    return score < 0 ? text.setTint(RED_INK).setTintMode(Phaser.TintModes.FILL) : text;
  }

  private letters(x: number, y: number, text: string, origin: number) {
    return this.scene.add.bitmapText(x, y, 'letters_ink', text).setLetterSpacing(-2).setOrigin(origin, 0.5);
  }
}
