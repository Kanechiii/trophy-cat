import * as Phaser from 'phaser';
import { CROWD_BOARD, CROWD_CARD, CROWD_CAT, CROWD_LINE, PAWS, rankLook } from '../art/leaderboard';
import { PLACES, lightOf } from '../art/places';
import { enterFull, isFull } from '../fullscreen';
import { crowdLook } from '../game/crowd';
import { SHELF_Y } from '../game/screen';
import { SHELF_KEY, Shelf, pawsFor, type Entry } from '../game/shelf';
import { Turns } from '../game/turns';
import { today } from '../today';
import { GoalBar } from './GoalBar';
import { Points, RED_INK, pointsText } from './Points';
import type { RoomScene } from './RoomScene';
import { followView } from './view';

/** A saved player shows at once. This is only for a new day, and for a browser that tells other windows nothing. */
const LOOK_SECONDS = 2;
const PLACE_SECONDS = 90;
const PURR_SECONDS = 6;
const ROW_EVERY = 0.07;
/** The way into full screen is told only for a while, because it covers the booth goal. */
const HINT_SECONDS = 12;
const SHARE_AT = 0.8;

/** The second screen: today's best and the newest player, for everybody in the queue. It only reads what the game saves. */
export class CrowdScene extends Phaser.Scene {
  private shelf!: Shelf;
  private shown = '';
  private parts: Phaser.GameObjects.GameObject[] = [];
  private goal!: GoalBar;
  /** Trophies saved by everybody at the last look. */
  private saved = 0;
  private goalTime = 0;
  private hintTime = 0;
  private cat!: Phaser.GameObjects.Sprite;
  private hint!: Phaser.GameObjects.Container;
  private wake!: Phaser.Time.TimerEvent | null;
  /** Not the arena: the leaderboard would cover the Cloud9 logo there. */
  private readonly places = new Turns(PLACES.filter((place) => place !== 'arena'));

  constructor() {
    super('crowd');
  }

  create() {
    this.shown = '';
    this.parts = [];
    this.wake = null;
    this.hintTime = 0;
    this.shelf = new Shelf(() => window.localStorage, today());
    this.cat = this.add.sprite(CROWD_CAT.x, SHELF_Y, 'cat_right').play('cat_right/idle').setDepth(1);
    this.hint = this.add.container(0, 0, [this.add.nineslice(0, 0, 'panels', 'blue_0', 196, 22), this.letters(0, 0, 'CLICK FOR FULL SCREEN')]).setDepth(9);
    followView(this, (view) => this.hint.setPosition(CROWD_BOARD.x, Math.min(view.bottom - 13, CROWD_LINE + 3)));
    this.add.container(CROWD_CAT.x, CROWD_CAT.title, [
      this.add.nineslice(0, 0, 'panels', 'white_0', 138, 54), this.add.image(0, 29, 'card_tail', 'still_0'),
      this.letters(0, -14, 'YOUR TURN?'), this.thin(0, 2, 'SAVE THE TROPHIES.'), this.thin(0, 14, "DON'T TRUST THE CAT."),
    ]).setDepth(1);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => !isFull() && void enterFull());
    const saved = (event: StorageEvent) => (event.key === SHELF_KEY || event.key === null) && this.look();
    window.addEventListener('storage', saved);
    this.events.once('shutdown', () => window.removeEventListener('storage', saved));
    this.time.addEvent({ delay: LOOK_SECONDS * 1000, loop: true, callback: () => this.look() });
    this.time.addEvent({ delay: PLACE_SECONDS * 1000, loop: true, callback: () => this.travel() });
    this.travel();
    this.look();
  }

  override update(_: number, delta: number) {
    this.hintTime = isFull() ? 0 : this.hintTime + delta / 1000;
    this.hint.setVisible(!isFull() && this.hintTime < HINT_SECONDS);
    this.goalTime += delta / 1000;
    this.goal.grow(this.goalTime - SHARE_AT);
    this.goal.setVisible(!this.hint.visible);
    // Nobody uses a mouse on this screen.
    this.input.setDefaultCursor(isFull() ? 'none' : 'pointer');
  }

  private travel() {
    const place = this.places.next();
    const room = this.scene.get<RoomScene>('room');
    room.show(place);
    room.cameras.main.fadeIn(300, 4, 18, 28);
    this.cat.setTint(lightOf(place));
  }

  /** Reads the players, and draws them again if anything is new. */
  private look() {
    this.shelf.openDay(today());
    this.shelf.refresh();
    const look = crowdLook(this.shelf, CROWD_BOARD.rows);
    if (look === this.shown) return;
    const first = !this.shown;
    this.shown = look;
    for (const part of this.parts) {
      this.tweens.killTweensOf(part);
      part.destroy();
    }
    const before = first ? this.shelf.saved : Math.min(this.saved, this.shelf.saved);
    this.saved = this.shelf.saved;
    this.goal = new GoalBar(this, 'small', before, this.saved);
    this.goalTime = 0;
    this.parts = [...this.board(), ...this.card(), this.goal, this.goal.confetti.setDepth(8)];
    if (first || !this.shelf.newest) return;
    this.wake?.remove();
    this.cat.play('cat_moods/purr');
    this.wake = this.time.delayedCall(PURR_SECONDS * 1000, () => this.cat.play('cat_right/idle'));
  }

  private board(): Phaser.GameObjects.GameObject[] {
    const { x, y, firstRow, rowHeight, medal, name, paws, pawStep, points } = CROWD_BOARD;
    const picture = this.add.sprite(x, y, 'crowd_board').play('crowd_board/open').chain('crowd_board/still');
    return [picture, ...this.shelf.board(CROWD_BOARD.rows).map((entry, i) => {
      const filled = pawsFor(entry.score);
      const score = this.letters(points, 0, pointsText(entry.score)).setOrigin(1, 0.5);
      if (entry.score < 0) score.setTint(RED_INK).setTintMode(Phaser.TintModes.FILL);
      const row = this.add.container(x, y + firstRow + i * rowHeight + 8, [
        ...(entry === this.shelf.newest ? [this.add.image(0, 0, 'crowd_row', 'still_0')] : []),
        this.add.image(medal, 0, 'medals_small', `${this.rankLook(entry)}_0`),
        this.add.bitmapText(medal, 0, 'letters_ink', entry.sample ? '-' : String(this.shelf.rank(entry))).setLetterSpacing(-2).setOrigin(0.5),
        this.letters(name, 0, entry.name.toUpperCase()).setOrigin(0, 0.5),
        ...Array.from({ length: PAWS }, (_, k) => this.add.image(paws + k * pawStep, 0, 'icons', k < filled ? 'paw_on_0' : 'paw_off_0')),
        score,
      ]).setAlpha(0);
      this.tweens.add({ targets: row, alpha: 1, y: row.y - 8, duration: 180, delay: 160 + i * ROW_EVERY * 1000, ease: 'Cubic.easeOut' });
      return row;
    })];
  }

  /** The newest player with their trophy, or an invitation while nobody has played. */
  private card(): Phaser.GameObjects.GameObject[] {
    const { x, y, trophy, head, name, points, rank } = CROWD_CARD;
    const newest = this.shelf.newest;
    const card = this.add.container(x, y, [this.add.image(0, 0, 'crowd_card', `${newest ? this.rankLook(newest) : 'gold'}_0`)]);
    const kind = newest?.trophy ?? 'trophy_gold_cup';
    card.add(this.add.sprite(trophy.x, trophy.y, kind).play(`${kind}/saved`));
    if (!newest) {
      card.add([this.thin(head.x, head.y, 'NO PLAYERS YET'), this.letters(name.x, name.y + 10, 'WIN THE'), this.letters(name.x, name.y + 26, 'FIRST'), this.letters(name.x, name.y + 42, 'TROPHY!')]);
      return [card];
    }
    const [first, ...rest] = newest.name.toUpperCase().split(' ');
    card.add([
      this.thin(head.x, head.y, 'LAST PLAYER'),
      this.thin(name.x, name.y - (rest.length ? 4 : 0), first!), ...(rest.length ? [this.thin(name.x, name.y + 6, rest.join(' '))] : []),
      new Points(this, name.x, points + 3, pointsText(newest.score), newest.score < 0 ? 'red' : 'gold', 0.5),
      this.thin(name.x, rank, `RANK ${this.shelf.rank(newest)} OF ${this.shelf.count}`),
    ]);
    return [card];
  }

  private rankLook(entry: Entry) {
    return entry.sample ? 'plain' : rankLook(this.shelf.rank(entry));
  }

  private letters(x: number, y: number, text: string) {
    return this.add.bitmapText(x, y, 'bold_ink', text).setLetterSpacing(-2).setOrigin(0.5);
  }

  private thin(x: number, y: number, text: string) {
    return this.add.bitmapText(x, y, 'letters_ink', text).setLetterSpacing(-2).setOrigin(0.5);
  }
}
