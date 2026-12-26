import * as Phaser from 'phaser';
import { PLACES, lightOf, placeInAddress } from '../art/places';
import { FALL_SIGNS, FINALE_SIGN, START_SIGNS, signFor } from '../art/signs';
import { AURA, bossAura, BOSS_ENTRANCE, BOSS_MOOD, catSheet, markColour, type CatSheet } from '../art/stages';
import { tumbleFrame, wornSheet } from '../art/sprites';
import { awardFor, typicalReaction } from '../game/award';
import { clockFace } from '../game/clockface';
import { LAST_SECONDS, clockSize } from '../game/countdown';
import { controls } from '../game/controls';
import { fallCue } from '../game/cue';
import { DemoHand } from '../game/demo';
import { ROUND, Round, type RoundEvent, type Trophy } from '../game/round';
import { MOODS } from '../game/score';
import { PLAIN_TROPHIES, SHELF_KEY, Shelf, bandageFor, makeName, trophyFor, type Entry } from '../game/shelf';
import { CLOCK_AT, FLOOR_Y, HEIGHT, PUSH_REACH, SHELF_Y, SLOTS, TROPHY_Y, WIDTH } from '../game/screen';
import { moveFocus } from '../game/focus';
import type { KeyAction, Where } from '../game/keys';
import type { CatClip } from '../game/tricks';
import { Turns } from '../game/turns';
import { showProblem } from '../problem';
import { NamePage } from './NamePage';
import { Ring, input, type Box } from './Ring';
import type { RoomScene } from './RoomScene';
import { followView } from './view';
import { Waiting } from './Waiting';
import { Recovery } from '../recovery';
import { askStaff } from '../staff';
import { gameSound } from '../sound';

const GOLD = 'trophy_gold_cup';
/** A result cannot be skipped by a click meant for the last trophy. */
const RESULT_LOCK = 1.2;
const RESULT_SECONDS = 14;
/** How long the new name stays on the leaderboard before the next player's turn. */
const NAMED_SECONDS = 7;
const BOARD_ROWS = 7;
/** On the result: enter a name, or make room for the next player. */
const RESULT_BUTTONS = [{ x: 148, y: 199, width: 148, height: 24 }, { x: 148, y: 220, width: 206, height: 14 }];
/** After the leaderboard and all the cards, the cat plays by itself this long, until somebody clicks. */
const DEMO_SECONDS = 25;
const DEMO_MOOD = 2;
const DARKEST = 0.72;
/** The speed the running clip was drawn for, in pixels a second. */
const RUN_CLIP_SPEED = 140;
const HINT_SECONDS = 1.5;
const HINT_Y = 92;
/** The middle of the sign for a tougher cat, just below the shelf, and how long it stays. */
const SIGN_Y = 220;
const SIGN_SECONDS = 2.4;
const QUAKE = { milliseconds: 280, share: 0.004 };
const AFTERSHOCK = { milliseconds: 520, share: 0.006 };
const DEPTH = { aura: 9, cat: 10, trophy: 20, mark: 25, dark: 30, eyes: 31, message: 35, falling: 40, extras: 45, aim: 46, effects: 50, hud: 60, text: 61, result: 70, name: 72 };

const MOOD_CLIPS: CatClip[] = ['purr', 'doze_off', 'doze', 'wake', 'arrive', 'boss_rise'];
function sheetWith(clip: string): CatSheet {
  if (/^(tail|nap_push|run)_/.test(clip)) return 'cat_tricks';
  if (clip === 'nap' || (MOOD_CLIPS as string[]).includes(clip)) return 'cat_moods';
  return clip.endsWith('_left') ? 'cat_left' : 'cat_right';
}

type Panel = Phaser.GameObjects.NineSlice;
type Letters = Phaser.GameObjects.BitmapText;

/** The date on the booth computer, such as 2026-12-27. */
function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

/** Nap, round and result. The rules live in `Round`; this only passes in time and clicks and draws the answer. */
export class PlayScene extends Phaser.Scene {
  private mode: 'nap' | 'demo' | 'round' | 'result' | 'name' = 'nap';
  private modeTime = 0;
  /** The landing page is in front. The cat naps on, and no click gets through. */
  covered = true;
  private round = new Round(1);
  private cat!: Phaser.GameObjects.Sprite;
  private eyes!: Phaser.GameObjects.Sprite;
  /** Burns around Boss Cat. */
  private aura!: Phaser.GameObjects.Sprite;
  private dark!: Phaser.GameObjects.Rectangle;
  private darkness = 0;
  private trophies: Phaser.GameObjects.Sprite[] = [];
  private marks: Phaser.GameObjects.Sprite[] = [];
  private readonly shelf = new Shelf(() => window.localStorage, today());
  private readonly recovery = new Recovery();
  private readonly places = new Turns(PLACES);
  /** True once a game was played here, so the next nap is somewhere else. */
  private travelNext = true;
  /** Whose trophy stands in each place. */
  private entries: Entry[] = [];
  /** The leaderboard and the trophy cards while the cat naps. */
  private waiting: Waiting | null = null;
  private readonly kindOf = (id: number) => this.entries[id]!.trophy;
  private gold: { id: number; dropsBefore: number } | null = null;
  private savedFrom: number[] = [];
  private lastPhase: Trophy['phase'][] = [];
  private boss = false;
  private lastBeat = -1;
  private lastCatX = 0;
  private mouse!: Phaser.GameObjects.Sprite;
  private clock!: Phaser.GameObjects.Sprite;
  /** The time left, written on the clock's face. */
  private digits: Phaser.GameObjects.Image[] = [];
  private snore!: Phaser.GameObjects.Sprite;
  private score!: Letters;
  private times!: Letters;
  private streak!: Letters;
  private streakPanel!: Panel;
  /** One warning for each trophy, shown while it falls if the player still gets help. */
  private warnings: { box: Phaser.GameObjects.Container; text: Letters; panel: Panel; wanted: boolean }[] = [];
  private falls = 0;
  private hand = new DemoHand();
  private pointer!: Phaser.GameObjects.Sprite;
  private hud: Phaser.GameObjects.Components.Visible[] = [];
  private prompt: Phaser.GameObjects.Sprite | null = null;
  private result: Phaser.GameObjects.Container | null = null;
  /** The player whose result is on screen. */
  private player: Entry | null = null;
  private named = false;
  /** When the result can be clicked away. */
  private readyAt = RESULT_LOCK;
  private namePage: NamePage | null = null;
  private ring!: Ring;
  /** Where the arrow keys are: a place on the shelf during a round, and a button on the result. */
  private aim = 3;
  /** The next moment a hint about the controls may show. */
  private nextHint = 0;
  private focus = 0;

  constructor() {
    super('play');
  }

  create() {
    this.cat = this.add.sprite(SLOTS[3]!, SHELF_Y, 'cat_moods').setDepth(DEPTH.cat);
    this.aura = this.add.sprite(0, SHELF_Y, AURA).setDepth(DEPTH.aura).setVisible(false);
    this.eyes = this.add.sprite(0, SHELF_Y, 'cat_moods_eyes').setDepth(DEPTH.eyes).setAlpha(0);
    this.dark = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x04121c).setOrigin(0).setDepth(DEPTH.dark).setAlpha(0);
    this.trophies = SLOTS.map((x) => this.add.sprite(x, TROPHY_Y, PLAIN_TROPHIES[0]!, 'still_0').setDepth(DEPTH.trophy));
    this.marks = SLOTS.map((x) => this.add.sprite(x, FLOOR_Y + 22, 'effects', 'landing_mark_0').setDepth(DEPTH.mark).setVisible(false));
    this.mouse = this.add.sprite(0, 0, 'toy_mouse', 'still_0').setDepth(DEPTH.extras).setVisible(false);
    this.clock = this.add.sprite(CLOCK_AT.x, CLOCK_AT.y, 'clock').setDepth(DEPTH.extras);

    this.snore = this.add.sprite(SLOTS[3]! + 34, SHELF_Y - 86, 'effects').setDepth(DEPTH.effects).play('effects/zzz');

    this.pointer = this.add.sprite(0, 0, 'cursor', 'up_0').setDepth(DEPTH.result).setVisible(false);
    this.warnings = SLOTS.map(() => {
      const [panel, text] = [this.panel(0, 0, 20, 20, 'blue'), this.letters(0, 0, '!', 'ink')];
      return { panel, text, wanted: false, box: this.add.container(0, 0, [panel, text]).setDepth(DEPTH.effects).setVisible(false) };
    });

    const scorePanel = this.panel(88, 22, 104, 24);
    this.score = this.letters(44, 22, '', 'ink').setOrigin(0, 0.5);
    this.times = this.letters(134, 22, '', 'ink').setOrigin(1, 0.5);
    this.streakPanel = this.panel(88, 46, 104, 22);
    this.streak = this.letters(88, 46, '', 'ink');
    this.digits = [0, 1, 2, 3].map(() => this.add.image(0, 0, 'digits', 'ink_0').setDepth(DEPTH.extras));
    this.hud = [scorePanel, this.score, this.times, this.streakPanel, this.streak, this.clock, ...this.digits];

    this.ring = new Ring(this, DEPTH.aim);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, () => this.namePage?.stay());
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => this.safely(() => this.press(p.worldX, p.worldY)));
    const left = [scorePanel, this.score, this.times, this.streakPanel, this.streak].map((item) => ({ item, x: item.x, y: item.y }));
    followView(this, (view) => {
      this.dark.setPosition(view.left, view.top).setSize(view.width, view.height);
      for (const { item, x, y } of left) item.setPosition(x + view.left, y + view.top);
    });
    // Another window on this computer has saved a player, so the leaderboard here follows.
    const saved = (event: StorageEvent) => event.key === SHELF_KEY && this.mode === 'nap' && this.safely(() => this.nap());
    window.addEventListener('storage', saved);
    this.events.once('shutdown', () => window.removeEventListener('storage', saved));
    this.nap();
  }

  override update(_time: number, delta: number) {
    this.safely(() => this.advance(Math.min(delta / 1000, ROUND.longestStep)));
  }

  /** A crash must never leave a frozen screen at the booth. */
  private safely(work: () => void) {
    try {
      work();
    } catch (error) {
      console.error(error);
      try {
        if (this.recovery.crashed(performance.now() / 1000) === 'nap') return this.nap();
      } catch (again) {
        console.error(again);
      }
      this.scene.pause();
      showProblem('The cat knocked something over. Starting again.', 5);
    }
  }

  private advance(seconds: number) {
    if (this.covered) return;
    this.modeTime += seconds;
    this.ring.show(this.aimedAt(), this.modeTime, this.mode === 'round');
    if (this.mode === 'round') {
      this.show(this.round.step(seconds));
      if (this.mode === 'round') this.draw(seconds);
    } else if (this.mode === 'demo') this.playDemo(seconds);
    else if (this.mode === 'nap') {
      if (this.modeTime >= this.waiting!.seconds && !document.getElementById('staff')) this.demo();
      else {
        this.waiting!.update(this.modeTime);
        // Somebody may have chosen other controls in the settings.
        const sign = START_SIGNS[controls.wanted];
        if (this.prompt?.texture.key !== sign) this.announce(sign, null);
      }
    } else if (this.mode === 'name') this.namePage!.update(seconds);
    else if (this.modeTime >= RESULT_SECONDS) this.nap();
  }

  /** What the keys would press now. */
  private aimedAt(): Box | null {
    if (this.mode === 'result') return this.modeTime >= this.readyAt ? RESULT_BUTTONS[this.focus]! : null;
    if (this.mode !== 'round' || controls.now === 'mouse') return null;
    const t = this.round.state.trophies[this.aim]!;
    // It follows a trophy that falls, so the eyes can stay on it.
    return { x: t.x, y: t.phase === 'falling' ? t.y : TROPHY_Y, width: 44, height: 48 };
  }

  private press(x: number, y: number) {
    if (this.covered) return;
    if (this.mode === 'nap' || this.mode === 'demo') this.begin();
    else if (this.mode === 'round') {
      if (controls.now === 'mouse') this.hit(this.round.click(x, y));
      else this.wrongControls('USE THE ARROW KEYS');
    } else if (this.mode === 'name') this.namePage!.click(x, y);
    else if (this.modeTime >= this.readyAt) {
      const [name] = RESULT_BUTTONS;
      const onName = Math.abs(x - name!.x) <= name!.width / 2 && Math.abs(y - name!.y) <= name!.height / 2;
      this.leaveResult(onName ? 0 : 1);
    }
  }

  private hit(events: RoundEvent[]) {
    if (!events.length) gameSound.click();
    this.show(events);
  }

  /** Only the chosen controls play a round. The other ones cost nothing, and say so now and then. */
  private wrongControls(hint: string) {
    if (this.modeTime < this.nextHint) return;
    this.nextHint = this.modeTime + HINT_SECONDS;
    this.float(WIDTH / 2, HINT_Y, hint, true);
  }

  private leaveResult(button: number) {
    gameSound.click();
    if (button === 0) this.askName();
    else this.nap();
  }

  /** The clouds of the landing page part, and the waiting screen starts from its beginning. */
  uncover() {
    this.covered = false;
    this.safely(() => this.nap());
  }

  /** What the keys do here. */
  get where(): Where {
    return this.mode === 'nap' || this.mode === 'demo' ? 'waiting' : this.mode;
  }

  /** Arrow keys, Space and Enter, and everything typed into a name. */
  key(action: KeyAction) {
    if (!this.covered) this.safely(() => this.act(action));
  }

  private act(action: KeyAction) {
    if (this.mode === 'nap' || this.mode === 'demo') return action === 'press' ? this.begin() : undefined;
    if (this.mode === 'name') return this.namePage!.key(action);
    if (this.mode === 'round') {
      if (controls.now === 'mouse') this.wrongControls('USE THE MOUSE');
      else if (action === 'press') this.hit(this.round.grab(this.aim));
      else if (action === 'left' || action === 'right') this.aim = Phaser.Math.Clamp(this.aim + (action === 'left' ? -1 : 1), 0, SLOTS.length - 1);
    } else if (this.modeTime < this.readyAt) return;
    else if (action === 'press') this.leaveResult(this.focus);
    else if (action === 'up' || action === 'down') this.focus = moveFocus(RESULT_BUTTONS, this.focus, action);
  }

  get playing() {
    return this.mode === 'round';
  }

  get showsResult() {
    return this.mode === 'result' || this.mode === 'name';
  }

  /** A new round in a new place, with the same trophies. */
  restart() {
    this.safely(() => this.begin());
  }

  /** Back to the sleeping cat. The round leaves no result. */
  quit() {
    this.safely(() => this.nap());
  }

  /** Asks staff before clearing the shelf. Never during a round or a result. */
  askStaff() {
    if (this.mode !== 'nap' && this.mode !== 'demo') return;
    askStaff({
      names: this.shelf.list().map(({ id, name }) => ({ id, name })), saving: this.shelf.saving,
      onClear: () => {
        this.shelf.clear();
        this.nap();
      },
      onRename: (id) => {
        const entry = this.shelf.list().find((e) => e.id === id);
        if (entry) this.shelf.rename(entry, makeName(this.shelf.names(), Math.random));
        this.nap();
      },
    });
  }

  // ---- the four modes ----

  private nap() {
    // The next game's place shows from here on, so nothing changes at the click. The demo and Restart stay in it too.
    if (this.travelNext) this.travel();
    this.travelNext = false;
    this.mode = 'nap';
    this.modeTime = 0;
    gameSound.nap();
    this.closeName();
    this.result?.destroy();
    this.result = null;
    this.setDarkness(0);
    this.shelf.openDay(today());
    this.shelf.refresh();
    this.entries = this.shelf.pick(Math.random);
    this.gold = null;
    this.tidy();
    this.hud.forEach((part) => part.setVisible(false));
    this.cat.anims.timeScale = 1;
    // Asleep, the cat lies in front of the shelf's middle trophy so its face shows.
    this.cat.setPosition(SLOTS[3]!, SHELF_Y).setDepth(DEPTH.trophy + 1).play('cat_moods/nap');
    this.snore.setVisible(true);
    this.room.toughen(0);
    this.stopWaiting();
    this.waiting = new Waiting(this, this.shelf, this.entries, DEPTH.hud);
    this.announce(START_SIGNS[controls.wanted], null);
  }

  private get room() {
    return this.scene.get<RoomScene>('room');
  }

  /** Picks the place for the next game at random. A place named in the address stays, for looking at just that one. */
  private travel() {
    const named = new URLSearchParams(window.location.search).get('place');
    const place = PLACES.some((p) => p === named) ? placeInAddress(window.location.search) : this.places.next();
    this.room.show(place);
    this.room.cameras.main.fadeIn(300, 4, 18, 28);
    // The cat and everything it can push share the light of the place.
    for (const thing of [this.cat, this.mouse, ...this.trophies]) thing.setTint(lightOf(place));
  }

  private begin() {
    this.travelNext = true;
    controls.begin();
    this.aim = 3;
    this.start('round', 0);
    gameSound.begin();
    this.hud.forEach((part) => part.setVisible(true));
    this.announce(FALL_SIGNS[controls.now], 3.2);
    this.draw(0);
  }

  /** Nobody is here, so the cat causes trouble and a pointer shows how to play. Nothing is scored or damaged. */
  private demo() {
    controls.forget();
    this.start('demo', DEMO_MOOD);
    this.hand = new DemoHand();
    this.pointer.setVisible(true);
    this.announce('sign_demo', null);
  }

  private playDemo(seconds: number) {
    if (this.modeTime >= DEMO_SECONDS) return this.nap();
    this.show(this.round.step(seconds));
    const clicked = this.hand.step(seconds, this.round.state);
    if (clicked) {
      this.show(this.round.click(this.hand.x, this.hand.y));
      this.pointer.setFrame('down_0');
      this.time.delayedCall(150, () => this.pointer.setFrame('up_0'));
    }
    this.pointer.setPosition(Math.round(this.hand.x), Math.round(this.hand.y));
    this.draw(seconds);
  }

  private start(mode: 'round' | 'demo', mood: number) {
    this.mode = mode;
    this.modeTime = 0;
    this.nextHint = 0;
    this.round = new Round(Date.now(), mood);
    this.gold = null;
    this.tidy();
    this.falls = 0;
    this.cat.setDepth(DEPTH.cat);
    this.snore.setVisible(false);
    this.stopWaiting();
    this.setDarkness(0);
    this.lastBeat = -1;
    this.boss = false;
    // Also in the demo, so the place does not change under the click that starts a round.
    this.room.toughen(0);
    this.lastCatX = this.round.state.cat.x;
    this.lastPhase = this.trophies.map(() => 'standing');
    this.savedFrom = this.trophies.map(() => TROPHY_Y);
  }

  /** Puts every trophy back on the shelf and clears the air. */
  private tidy() {
    this.trophies.forEach((sprite, id) => {
      sprite.stop().setTexture(this.sheetFor(id, 0), 'still_0').setPosition(SLOTS[id]!, TROPHY_Y).setDepth(DEPTH.trophy);
    });
    this.marks.forEach((mark) => mark.setVisible(false));
    this.warnings.forEach(({ box }) => box.setVisible(false));
    this.mouse.setVisible(false);
    this.clock.setVisible(false).setScale(1);
    this.digits.forEach((digit) => digit.setVisible(false));
    this.pointer.setVisible(false);
    this.aura.setVisible(false);
  }

  private finish() {
    this.mode = 'result';
    this.modeTime = 0;
    gameSound.finish();
    const { state } = this.round;
    for (const t of state.trophies) {
      const dropsHere = this.gold?.id === t.id ? this.gold.dropsBefore : t.drops;
      this.shelf.record(this.entries[t.id]!, t.saves, dropsHere);
    }
    const player: Entry = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1e9)}`, name: makeName(this.shelf.names(), Math.random), award: awardFor(state), trophy: trophyFor(state.score, Math.random),
      score: state.score, saved: state.saved, survived: 0, drops: 0, sample: false,
    };
    this.shelf.add(player);
    this.tidy();
    this.clearPrompt();
    this.setDarkness(0.6);
    this.eyes.setAlpha(0);
    this.hud.forEach((part) => part.setVisible(false));
    this.cat.anims.timeScale = 1;
    this.cat.play('cat_moods/purr');

    this.player = player;
    this.named = false;
    this.readyAt = RESULT_LOCK;
    this.focus = 0;
    this.drawResult();
  }

  private drawResult() {
    this.result?.destroy();
    this.result = this.add.container(0, 0, [...this.wonPanel(this.player!), ...this.boardPanel(this.player!)]).setDepth(DEPTH.result);
  }

  // ---- the player's own name ----

  private askName() {
    this.mode = 'name';
    this.modeTime = 0;
    this.result!.setVisible(false);
    this.namePage = new NamePage(this, DEPTH.name, (name) => this.nameChosen(name), () => this.nap());
  }

  /** Back to the result, now with the new name on it. */
  private nameChosen(name: string | null) {
    this.closeName();
    if (name) this.shelf.rename(this.player!, name);
    this.named ||= !!name;
    this.mode = 'result';
    this.modeTime = RESULT_SECONDS - NAMED_SECONDS;
    // A double click on DONE must not skip the result.
    this.readyAt = this.modeTime + 0.6;
    this.focus = 1;
    this.drawResult();
  }

  private closeName() {
    this.namePage?.destroy();
    this.namePage = null;
  }

  /** The player's trophy, silly award, made-up name and numbers. */
  private wonPanel(player: Entry): Phaser.GameObjects.GameObject[] {
    const { state } = this.round;
    const reaction = typicalReaction(state.reactions);
    const lines: [string, string][] = [
      ['POINTS', state.score.toLocaleString('en-US')],
      ['TROPHIES SAVED', String(state.saved)],
      ['BLUFFS RESISTED', String(state.bluffsResisted)],
      ['TYPICAL REACTION', reaction === null ? 'NONE' : `${Math.round(reaction * 1000)} MS`],
    ];
    const [left, right, middle] = [36, 260, 148];
    const [nameButton, nextLine] = RESULT_BUTTONS;
    const next = [
      this.panel(middle, nameButton!.y, nameButton!.width, nameButton!.height).setInteractive({ useHandCursor: true }),
      this.letters(middle, nameButton!.y - 1, this.named ? 'CHANGE YOUR NAME' : 'ENTER YOUR NAME', 'ink'),
      this.letters(middle, nextLine!.y, input.keys ? 'NEXT PLAYER' : 'CLICK FOR THE NEXT PLAYER', 'ink'),
    ];
    // They come when they can be pressed.
    if (this.modeTime < this.readyAt) {
      next.forEach((part) => part.setVisible(false));
      this.time.delayedCall((this.readyAt - this.modeTime) * 1000, () => next.forEach((part) => part.active && part.setVisible(true)));
    }
    return [
      this.panel(middle, 135, 252, 190),
      this.add.sprite(left + 26, 74, player.trophy).play(`${player.trophy}/saved`),
      this.letters(left + 60, 58, 'YOU WON THE TROPHY OF', 'ink').setOrigin(0, 0.5),
      this.letters(left + 60, 74, player.name.toUpperCase(), 'ink').setOrigin(0, 0.5),
      this.panel(middle, 108, 228, 24, 'blue'),
      this.letters(middle, 108, player.award.toUpperCase(), 'ink'),
      ...lines.flatMap(([label, value], i) => [
        this.letters(left, 133 + i * 15, label, 'ink').setOrigin(0, 0.5),
        this.letters(right, 133 + i * 15, value, 'ink').setOrigin(1, 0.5),
      ]),
      ...next,
    ];
  }

  /** Today's best, with this player marked. A player below the list gets the last line. */
  private boardPanel(player: Entry): Phaser.GameObjects.GameObject[] {
    const rows = this.shelf.board(BOARD_ROWS);
    const [left, right, middle] = [292, 456, 374];
    return [
      this.panel(middle, 135, 184, 190),
      this.letters(middle, 54, "TODAY'S SHELF", 'ink'),
      ...rows.flatMap((entry, i) => {
        const y = 78 + i * 18;
        const parts: Phaser.GameObjects.GameObject[] = [
          this.letters(left, y, entry.sample ? '-' : String(this.shelf.rank(entry)), 'ink', 'letters').setOrigin(0, 0.5),
          this.letters(left + 20, y, entry.name.toUpperCase(), 'ink', 'letters').setOrigin(0, 0.5),
          this.letters(right, y, entry.score.toLocaleString('en-US'), 'ink', 'letters').setOrigin(1, 0.5),
        ];
        if (entry === player) parts.unshift(this.panel(middle, y, 176, 20, 'blue'));
        return parts;
      }),
    ];
  }

  private stopWaiting() {
    this.waiting?.destroy();
    this.waiting = null;
  }

  // ---- drawing the round ----

  private draw(seconds: number) {
    const { state } = this.round;
    this.drawCat(seconds);
    if (this.mode === 'round') gameSound.frame(state, this.kindOf);
    state.trophies.forEach((t) => this.drawTrophy(t));

    const { mouse } = state;
    this.mouse.setVisible(!!mouse);
    if (mouse) this.mouse.setPosition(mouse.x, Math.round(mouse.y)).setFrame(tumbleFrame(mouse.time * 4));

    const playing = this.mode === 'round';
    this.drawClock();

    this.score.setText(state.score.toLocaleString('en-US'));
    this.times.setText(`X${MOODS[state.mood]!.points}`);
    this.streakPanel.setVisible(playing && state.streak > 2);
    this.streak.setText(state.streak > 2 ? `${state.streak} IN A ROW` : '');

    // The lights go down slowly and never flash.
    const lightsOut = state.mood === 2 ? state.time % 9 > 5.5 : state.mood > 2 && state.time % 13 > 10;
    this.setDarkness(Phaser.Math.Clamp(this.darkness + (lightsOut ? seconds : -seconds), 0, DARKEST));
  }

  /** The clock with the time inside it. In the last seconds it rings, turns red and beats harder and harder. */
  private drawClock() {
    const { clock, left } = this.round.state;
    const ticking = clock.phase === 'ticking';
    const last = ticking && left <= LAST_SECONDS && this.mode === 'round';
    const size = last ? clockSize(left) : 1;
    // It grows downwards, so the bells stay on the screen.
    const y = Math.round(clock.y + 20 * (size - 1));
    this.clock.setVisible(clock.phase !== 'gone').setPosition(clock.x, y).setScale(size);
    if (last) this.clock.play('clock/ring', true);
    // The dot on the rim goes round once a second.
    else this.clock.stop().setFrame(ticking ? `tick_${Math.floor((Math.ceil(left) - left) * 12) % 12}` : tumbleFrame(clock.time * 2));

    const face = ticking && this.mode === 'round' ? clockFace(left) : [];
    this.digits.forEach((digit, i) => {
      const mark = face[i];
      digit.setVisible(!!mark);
      if (!mark) return;
      // Two pixels below the middle of the picture is the middle of the face.
      digit.setTexture(mark.sheet, `${last ? 'red' : 'ink'}_${mark.mark}`).setScale(size).setPosition(clock.x + mark.x * size, y + 2 * size);
    });
  }

  private drawCat(seconds: number) {
    const { cat } = this.round.state;
    if (cat.beat !== this.lastBeat) {
      this.lastBeat = cat.beat;
      // The boss dresses up for its big entrance, not in the middle of a push.
      if (cat.clip === BOSS_ENTRANCE) this.boss = true;
      this.cat.play(`${catSheet(sheetWith(cat.clip), this.boss ? BOSS_MOOD : 0)}/${cat.clip}`);
    }
    const running = cat.clip.startsWith('run_');
    const speed = seconds > 0 ? Math.abs(cat.x - this.lastCatX) / seconds : RUN_CLIP_SPEED;
    this.cat.anims.timeScale = running ? Phaser.Math.Clamp(speed / RUN_CLIP_SPEED, 0.5, 2.5) : 1;
    this.lastCatX = cat.x;
    this.cat.x = Math.round(cat.x);
    this.aura.setVisible(this.boss).setPosition(this.cat.x, this.cat.y);
    const burning = `${AURA}/${bossAura(cat.clip, this.round.state.finale)}`;
    if (this.boss && this.aura.anims.getName() !== burning) this.aura.play(burning);
    this.eyes.x = this.cat.x;
    this.eyes.setTexture(`${this.cat.texture.key}_eyes`, this.cat.frame.name);
  }

  private drawTrophy(t: Trophy) {
    const sprite = this.trophies[t.id]!;
    const mark = this.marks[t.id]!;
    const before = this.lastPhase[t.id]!;
    const changed = before !== t.phase;
    this.lastPhase[t.id] = t.phase;
    const sheet = this.sheetFor(t.id, t.drops);

    if (t.phase === 'falling') {
      const share = (t.y - TROPHY_Y) / (FLOOR_Y - TROPHY_Y);
      sprite.stop().setDepth(DEPTH.falling).setFrame(tumbleFrame(t.angle)).setPosition(t.x, Math.round(t.y));
      const { box, wanted } = this.warnings[t.id]!;
      box.setVisible(wanted).setPosition(t.x, Math.round(t.y) - 40);
      // The floor gets dark with the cat, so the mark turns light.
      const light = markColour(this.round.state.mood, this.mode === 'demo');
      mark.setTint(light ?? 0xffffff).setTintMode(light === null ? Phaser.TintModes.MULTIPLY : Phaser.TintModes.FILL);
      mark.setVisible(true).setFrame(`landing_mark_${Math.min(5, Math.floor(share * 6))}`);
      return;
    }
    mark.setVisible(false);
    this.warnings[t.id]!.box.setVisible(false);
    if (t.phase === 'back') {
      if (changed) sprite.play(`${sprite.texture.key}/saved`);
      const share = Phaser.Math.Easing.Cubic.Out(Math.min(1, t.time / ROUND.backSeconds));
      sprite.y = Math.round(Phaser.Math.Linear(this.savedFrom[t.id]!, TROPHY_Y, share));
    } else if (t.phase === 'broken') {
      if (changed) sprite.setPosition(t.x, FLOOR_Y).play(`${sprite.texture.key}/broken`);
    } else {
      if (changed) {
        sprite.setPosition(t.x, TROPHY_Y).setDepth(DEPTH.trophy);
        this.effect('dust', t.x, SHELF_Y);
        if (before === 'broken') sprite.stop();
      }
      // The "saved" clip runs a little longer than the trip back to the shelf.
      const settling = sprite.anims.isPlaying && sprite.anims.getName().endsWith('/saved');
      if (settling) return;
      if (this.touched() === t.id) sprite.play(`${sheet}/wobble`, true);
      else sprite.stop().setTexture(sheet, 'still_0');
    }
  }

  /** The trophy under the cat's paw. It wobbles for a real push and for a bluff alike. */
  private touched(): number | null {
    const { cat } = this.round.state;
    const side = /^hold_(left|right)$/.exec(cat.clip)?.[1];
    if (!side) return null;
    const at = cat.x + (side === 'left' ? -PUSH_REACH : PUSH_REACH);
    return SLOTS.findIndex((x) => Math.abs(x - at) < 1);
  }

  private sheetFor(id: number, dropsThisRound: number): string {
    if (this.gold?.id === id) return wornSheet(this, GOLD, dropsThisRound - this.gold.dropsBefore, 'worn');
    const entry = this.entries[id]!;
    // The demo never damages a player's trophy.
    return wornSheet(this, entry.trophy, entry.drops + (this.mode === 'demo' ? 0 : dropsThisRound), bandageFor(entry.id));
  }

  private setDarkness(amount: number) {
    this.darkness = amount;
    this.dark.setAlpha(amount);
    this.eyes.setAlpha(this.mode === 'round' || this.mode === 'demo' ? Math.min(1, amount * 2) : 0);
  }

  // ---- things that happen once ----

  private show(events: RoundEvent[]) {
    const { state } = this.round;
    if (events.length && this.mode === 'round') gameSound.events(events, state, this.kindOf);
    for (const e of events) {
      if (e.kind === 'fall') {
        const warning = this.warnings[e.id]!;
        const word = fallCue(state.mood, this.falls++, this.mode === 'demo', this.mode === 'demo' ? 'mouse' : controls.now);
        warning.wanted = word !== null;
        if (!word) continue;
        warning.text.setText(word);
        warning.panel.setSize(word.length * 8 + 14, 20);
      } else if (e.kind === 'bluff') this.float(state.cat.x, SHELF_Y - 104, 'JUST KIDDING!', true);
      else if (e.kind === 'save') {
        this.savedFrom[e.id] = e.y;
        this.effect('catch_ring', e.x, e.y);
        this.effect('sparkle', e.x, e.y);
        this.float(e.x, e.y - 30, `+${e.points}`);
        if (e.close) this.float(e.x, e.y - 42, 'SO CLOSE!');
      } else if (e.kind === 'drop') this.effect('impact', state.trophies[e.id]!.x, FLOOR_Y + 14);
      else if (e.kind === 'false') {
        this.effect('huff', state.cat.x, SHELF_Y - 96, 0.8);
        this.float(state.trophies[e.id]!.x, TROPHY_Y - 34, 'NOT FALLING!');
      } else if (e.kind === 'bonus') {
        this.effect(e.what === 'mouse' ? 'hearts' : 'catch_ring', e.x, e.y);
        this.float(e.x, e.y - 24, `+${e.points}`);
      } else if (e.kind === 'clockLanded') this.float(CLOCK_AT.x, CLOCK_AT.y + 10, 'THERE GOES YOUR CLOCK', true);
      else if (e.kind === 'mood' && this.mode === 'round') {
        const gold = state.trophies.find((t) => t.gold);
        if (gold && !this.gold) this.gold = { id: gold.id, dropsBefore: gold.drops };
        this.announce(signFor(e.mood));
        this.room.toughen(e.mood);
        if (e.mood === BOSS_MOOD) this.quake();
      } else if (e.kind === 'finale' && this.mode === 'round') {
        this.announce(FINALE_SIGN);
        this.room.toughen(state.mood, true);
        this.quake(AFTERSHOCK);
      } else if (e.kind === 'end') return this.finish();
    }
  }

  /** The boss lands, or the place falls apart: a short, small shake of everything but the buttons. */
  private quake({ milliseconds, share } = QUAKE) {
    for (const scene of [this, this.room]) scene.cameras.main.shake(milliseconds, share);
  }

  private effect(clip: string, x: number, y: number, seconds?: number) {
    const sprite = this.add.sprite(Math.round(x), Math.round(y), 'effects').setDepth(DEPTH.effects).play(`effects/${clip}`);
    if (seconds) this.time.delayedCall(seconds * 1000, () => sprite.destroy());
    else sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
  }

  private float(x: number, y: number, text: string, bubble = false) {
    const label = this.add.container(Math.round(Phaser.Math.Clamp(x, 56, WIDTH - 56)), y, bubble ? [this.panel(0, 0, text.length * 8 + 16, 22), this.letters(0, 0, text, 'ink')] : [this.letters(0, 0, text, 'white')]).setDepth(DEPTH.effects + 1);
    this.tweens.add({ targets: label, y: y - 18, duration: 800, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  /** A comic sign bursts out of a cloud, stays a moment, or until the next one, and goes. Every step is drawn, so nothing is scaled. */
  private announce(sheet: string, seconds: number | null = SIGN_SECONDS) {
    this.clearPrompt();
    const sign = this.add.sprite(WIDTH / 2, SIGN_Y, sheet).setDepth(DEPTH.message);
    this.prompt = sign;
    sign.play(`${sheet}/pop`).chain(`${sheet}/hold`);
    if (seconds === null) return;
    this.time.delayedCall(seconds * 1000, () => {
      if (this.prompt !== sign) return;
      sign.play(`${sheet}/gone`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.prompt === sign && this.clearPrompt());
    });
  }

  private clearPrompt() {
    this.prompt?.destroy();
    this.prompt = null;
  }

  private panel(x: number, y: number, width: number, height: number, colour: 'white' | 'blue' | 'dark' = 'white'): Panel {
    return this.add.nineslice(x, y, 'panels', `${colour}_0`, width, height).setDepth(DEPTH.hud);
  }

  /** The heavy letters, or the narrow ones for the list, where a long name has to fit. */
  private letters(x: number, y: number, text: string, colour: 'ink' | 'white', font: 'bold' | 'letters' = 'bold'): Letters {
    return this.add.bitmapText(x, y, `${font}_${colour}`, text).setLetterSpacing(-2).setOrigin(0.5).setDepth(DEPTH.text);
  }
}
