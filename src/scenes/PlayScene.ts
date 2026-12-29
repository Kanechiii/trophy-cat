import * as Phaser from 'phaser';
import { PLACES, lightOf, placeInAddress, type PlaceId } from '../art/places';
import { DEMO_SIGNS, FALL_SIGNS, FINALE_SIGN, START_SIGNS, TIME_SIGN, signFor } from '../art/signs';
import { RESULT_BUTTONS } from '../art/leaderboard';
import { AURA, bossAura, BOSS_ENTRANCE, BOSS_MOOD, catSheet, markColour, type CatSheet } from '../art/stages';
import { tumbleFrame, wornSheet } from '../art/sprites';
import { awardFor } from '../game/award';
import { clockText, recordOf } from '../game/records';
import { record } from '../records';
import { clockFace } from '../game/clockface';
import { LAST_SECONDS, TIME_UP_SECONDS, clockSize } from '../game/countdown';
import { controls } from '../game/controls';
import { FINALE_FORCE, forceOf, type Force } from '../game/cutin';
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
import { handFor, phone } from '../phone';
import { showProblem } from '../problem';
import { Combo } from './Combo';
import { CutIn } from './CutIn';
import { Distractions } from './Distractions';
import { NamePage } from './NamePage';
import { Result } from './Result';
import { Ring, type Box } from './Ring';
import type { RoomScene } from './RoomScene';
import { today } from '../today';
import { Points } from './Points';
import { Score } from './Score';
import { FrontCat } from './FrontCat';
import { followView } from './view';
import { Waiting } from './Waiting';
import { Recovery } from '../recovery';
import { askStaff } from '../staff';
import { gameSound } from '../sound';

const GOLD = 'trophy_gold_cup';
/** Between two sparkles on the golden trophy. */
const GLITTER_MS = 260;
/** A result cannot be skipped by a click meant for the last trophy. */
const RESULT_LOCK = 1.2;
const RESULT_SECONDS = 16;
/** How long the new name stays on the leaderboard before the next player's turn. */
const NAMED_SECONDS = 7;
/** Long enough to find a phone and open its camera. */
const TAKE_HOME_SECONDS = 45;
/** After the leaderboard and all the cards, the cat plays by itself this long, until somebody clicks. */
const DEMO_SECONDS = 25;
const DEMO_MOOD = 2;
/** The buttons under the result, in the order of RESULT_BUTTONS. The one between them is for the QR code. */
const [NAME, NEXT] = [0, 2];
const DARKEST = 0.72;
/** The speed the running clip was drawn for, in pixels a second. */
const RUN_CLIP_SPEED = 140;
const HINT_SECONDS = 1.5;
const CLOCK_JUMP_SECONDS = 0.5;
const HINT_Y = 92;
/** The middle of a message on its cloud, just below the shelf. */
const SIGN_Y = 220;
const QUAKE = { milliseconds: 280, share: 0.004 };
/** The second paw of a stomp. Weaker than the boss, because a click has to hit right after it. */
const THUMP = { milliseconds: 160, share: 0.003 };
/** Everything on the desk jumps a little when a paw comes down. */
const HOP = { seconds: 0.2, height: 3, hard: 6 };
/** Puffs of dust lie on top of the desk. */
const DUST_Y = SHELF_Y - 14;
const AFTERSHOCK = { milliseconds: 520, share: 0.006 };
const DEPTH = { aura: 9, cat: 10, trophy: 20, mark: 25, floor: 26, dark: 30, eyes: 31, front: 33, message: 35, loose: 38, falling: 40, extras: 45, aim: 46, effects: 50, hud: 60, text: 61, result: 70, name: 72, cutIn: 80 };

const MOOD_CLIPS: CatClip[] = ['purr', 'doze_off', 'doze', 'wake', 'arrive', 'boss_rise', 'stomp'];
function sheetWith(clip: string): CatSheet {
  if (/^(tail|nap_push|run|leap)_/.test(clip)) return 'cat_tricks';
  if (clip === 'nap' || (MOOD_CLIPS as string[]).includes(clip)) return 'cat_moods';
  return clip.endsWith('_left') ? 'cat_left' : 'cat_right';
}

/** How fast the lights come back on when time is up, in shares of full light a second. */
const LIGHTS_ON = 3;

type Panel = Phaser.GameObjects.NineSlice;
type Letters = Phaser.GameObjects.BitmapText;

/** Nap, round and result. The rules live in `Round`; this only passes in time and clicks and draws the answer. */
export class PlayScene extends Phaser.Scene {
  private mode: 'nap' | 'demo' | 'round' | 'over' | 'result' | 'name' = 'nap';
  private modeTime = 0;
  /** The landing page is in front. The cat naps on, and no click gets through. */
  covered = true;
  private round = new Round(1);
  /** For the booth database: when this round began, and where. */
  private began = new Date();
  private place: PlaceId = PLACES[0]!;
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
  /** The cat close up, when it plays at the glass while nobody else does. */
  private front!: FrontCat;
  private readonly kindOf = (id: number) => this.entries[id]!.trophy;
  private glitter = 0;
  private savedFrom: number[] = [];
  private lastPhase: Trophy['phase'][] = [];
  private boss = false;
  /** How long ago a paw hit the desk, and how high that threw things. */
  private hop = { age: Infinity, height: 0 };
  private lastBeat = -1;
  private lastCatX = 0;
  private mouse!: Phaser.GameObjects.Sprite;
  private distractions!: Distractions;
  private clock!: Phaser.GameObjects.Sprite;
  /** What the falling clock is worth, written above it. */
  private clockWorth!: Points;
  /** The clock on the wall jumps when it wins time. Runs from 1 to 0. */
  private clockJump = 0;
  /** The time left, written on the clock's face. */
  private digits: Phaser.GameObjects.Image[] = [];
  private snore!: Phaser.GameObjects.Sprite;
  private score!: Score;
  private combo!: Combo;
  /** One warning for each trophy, shown while it falls if the player still gets help. */
  private warnings: { box: Phaser.GameObjects.Container; text: Letters; panel: Panel; wanted: boolean }[] = [];
  private falls = 0;
  private hand = new DemoHand();
  private pointer!: Phaser.GameObjects.Sprite;
  private hud: Phaser.GameObjects.Components.Visible[] = [];
  private prompt: Phaser.GameObjects.Sprite | null = null;
  /** The manga page for a tougher cat. The round waits behind it. */
  private cutIn!: CutIn;
  private result: Result | null = null;
  /** The player whose result is on screen. */
  private player: Entry | null = null;
  private named = false;
  /** When the result can be clicked away. */
  private readyAt = RESULT_LOCK;
  /** When it goes away by itself. */
  private leaveAt = RESULT_SECONDS;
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
    this.front = new FrontCat(this, this.cat, DEPTH.front);
    this.aura = this.add.sprite(0, SHELF_Y, AURA).setDepth(DEPTH.aura).setVisible(false);
    this.eyes = this.add.sprite(0, SHELF_Y, 'cat_moods_eyes').setDepth(DEPTH.eyes).setAlpha(0);
    this.dark = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x04121c).setOrigin(0).setDepth(DEPTH.dark).setAlpha(0);
    this.trophies = SLOTS.map((x) => this.add.sprite(x, TROPHY_Y, PLAIN_TROPHIES[0]!, 'still_0').setDepth(DEPTH.trophy));
    this.marks = SLOTS.map((x) => this.add.sprite(x, FLOOR_Y + 22, 'effects', 'landing_mark_0').setDepth(DEPTH.mark).setVisible(false));
    this.mouse = this.add.sprite(0, 0, 'toy_mouse', 'still_0').setDepth(DEPTH.extras).setVisible(false);
    this.distractions = new Distractions(this, { thing: DEPTH.extras, over: DEPTH.loose, floor: DEPTH.floor }, this.cat);
    this.clockWorth = new Points(this, 0, 0, '', 'blue', 0.5).setDepth(DEPTH.effects).setVisible(false);
    this.clock = this.add.sprite(CLOCK_AT.x, CLOCK_AT.y, 'clock').setDepth(DEPTH.extras);

    this.snore = this.add.sprite(SLOTS[3]! + 34, SHELF_Y - 86, 'effects').setDepth(DEPTH.effects).play('effects/zzz');

    this.pointer = this.add.sprite(0, 0, phone.on ? 'finger' : 'cursor', 'up_0').setDepth(DEPTH.result).setVisible(false);
    this.warnings = SLOTS.map(() => {
      const [panel, text] = [this.panel(0, 0, 20, 20, 'blue'), this.letters(0, 0, '!', 'ink')];
      return { panel, text, wanted: false, box: this.add.container(0, 0, [panel, text]).setDepth(DEPTH.effects).setVisible(false) };
    });

    this.score = new Score(this, 35, 22, DEPTH.hud);
    this.combo = new Combo(this, 88, 66, DEPTH.hud);
    this.digits = [0, 1, 2, 3].map(() => this.add.image(0, 0, 'digits', 'ink_0').setDepth(DEPTH.extras));
    this.hud = [this.score.box, this.clock, ...this.digits];

    this.ring = new Ring(this, DEPTH.aim);
    this.cutIn = new CutIn(this, DEPTH.cutIn);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.namePage?.stay();
      this.front.follow(p.worldX);
    });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => this.safely(() => this.press(p.worldX, p.worldY)));
    const left = [this.score.box, this.combo.box].map((item) => ({ item, x: item.x, y: item.y }));
    followView(this, (view) => {
      this.dark.setPosition(view.left, view.top).setSize(view.width, view.height);
      for (const { item, x, y } of left) item.setPosition(x + view.edge, y + view.top);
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
        const next = this.recovery.crashed(performance.now() / 1000, this.mode === 'round' || this.mode === 'over');
        if (next === 'play on') return;
        if (next === 'nap') return this.nap();
      } catch (again) {
        console.error(again);
      }
      this.scene.pause();
      showProblem('The cat knocked something over. Starting again.', 5);
    }
  }

  private advance(seconds: number) {
    if (this.covered) return;
    if (this.cutIn.up) this.newsRuns(seconds);
    else this.run(seconds);
  }

  /** The round waits until the manga page has gone. Everything else goes on: the cat breathes, the place changes, points fly. */
  private newsRuns(seconds: number) {
    this.ring.show(this.aimedAt(), this.modeTime, true);
    this.draw(seconds);
    if (!this.cutIn.update(seconds)) return;
    if (this.round.state.mood === BOSS_MOOD && !this.round.state.finale) this.quake();
    // The next page is made ahead of time, so nothing stutters when it comes.
    this.cutIn.prepare(Math.min(FINALE_FORCE, this.round.state.mood + 1) as Force);
  }

  private run(seconds: number) {
    this.modeTime += seconds;
    this.ring.show(this.aimedAt(), this.modeTime, this.mode === 'round');
    if (this.mode === 'round') {
      this.show(this.round.step(seconds));
      // A fault may have swallowed the news that time is up.
      if (this.mode === 'round' && this.round.state.over) this.timeUp();
      if (this.mode === 'round') this.draw(seconds);
    } else if (this.mode === 'over') this.runOut(seconds);
    else if (this.mode === 'demo') this.playDemo(seconds);
    else if (this.mode === 'nap') {
      if (this.modeTime >= this.waiting!.seconds && !document.getElementById('staff')) this.demo();
      else {
        const { show, age } = this.waiting!.update(this.modeTime);
        if (show.kind === 'visit') this.front.update(show.visit, age, seconds);
        else if (this.front.away) this.front.clear();
        this.snore.setVisible(show.kind !== 'visit');
        // Somebody may have chosen other controls in the settings.
        const sign = START_SIGNS[handFor(controls.wanted)];
        if (this.prompt?.texture.key !== sign) this.announce(sign, null);
      }
    } else if (this.mode === 'name') this.namePage!.update(seconds);
    else {
      if (this.result!.update(this.modeTime)) gameSound.goal();
      if (this.modeTime >= this.leaveAt) this.nap();
    }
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
    // Nothing falls while the manga page is up, so a click costs nothing.
    // When time is up, a click meant for the last trophy does nothing either.
    if (this.covered || this.cutIn.up || this.mode === 'over') return;
    if (this.mode === 'nap' || this.mode === 'demo') this.begin();
    else if (this.mode === 'round') {
      if (controls.now === 'mouse') this.hit(this.round.click(x, y));
      else this.wrongControls('USE THE ARROW KEYS');
    } else if (this.mode === 'name') this.namePage!.click(x, y);
    else if (this.modeTime >= this.readyAt) {
      const button = RESULT_BUTTONS.findIndex((b) => Math.abs(x - b.x) <= b.width / 2 && Math.abs(y - b.y) <= b.height / 2);
      if (button >= 0) this.pressResult(button);
      // A click beside the buttons is for the next player too, but never while somebody scans the code.
      else if (!this.result!.takingHome) this.pressResult(NEXT);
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
    gameSound.no();
    this.float(WIDTH / 2, HINT_Y, hint);
  }

  private pressResult(button: number) {
    gameSound.click();
    if (button === NAME) return this.askName();
    if (button === NEXT) return this.nap();
    if (phone.on) return this.openCard();
    const open = !this.result!.takingHome;
    this.result!.takeHome(open, this.modeTime);
    this.leaveAt = open ? this.modeTime + TAKE_HOME_SECONDS : Math.max(RESULT_SECONDS, this.modeTime + NAMED_SECONDS);
    if (open) gameSound.takeHome();
    else gameSound.close();
  }

  /** A phone can't scan its own screen, so it opens the card itself. A browser allows a new page only as the finger lets go. */
  private openCard() {
    const { link } = this.result!;
    this.leaveAt = this.modeTime + TAKE_HOME_SECONDS;
    window.addEventListener('pointerup', () => window.open(link, '_blank', 'noopener'), { once: true });
  }

  /** The clouds of the landing page part, and the waiting screen starts from its beginning. */
  uncover() {
    this.covered = false;
    this.safely(() => this.nap());
  }

  /** What the keys do here. */
  get where(): Where {
    return this.mode === 'nap' || this.mode === 'demo' ? 'waiting' : this.mode === 'over' ? 'round' : this.mode;
  }

  /** Arrow keys, Space and Enter, and everything typed into a name. */
  key(action: KeyAction) {
    if (!this.covered) this.safely(() => this.act(action));
  }

  private act(action: KeyAction) {
    if (this.mode === 'over') return;
    if (this.mode === 'nap' || this.mode === 'demo') return action === 'press' ? this.begin() : undefined;
    if (this.mode === 'name') return this.namePage!.key(action);
    if (this.mode === 'round') {
      if (controls.now === 'mouse') this.cutIn.up || this.wrongControls('USE THE MOUSE');
      else if (action === 'press') this.cutIn.up || this.hit(this.round.grab(this.aim));
      else if (action === 'left' || action === 'right') this.aim = Phaser.Math.Clamp(this.aim + (action === 'left' ? -1 : 1), 0, SLOTS.length - 1);
    } else if (this.modeTime < this.readyAt) return;
    else if (action === 'press') this.pressResult(this.focus);
    else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') this.focus = moveFocus(RESULT_BUTTONS, this.focus, action);
  }

  get playing() {
    return this.mode === 'round';
  }

  /** False after the browser refused to keep the players. */
  get saving() {
    return this.shelf.saving;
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
        record({ kind: 'clear', day: today(), at: clockText(new Date()) });
        this.nap();
      },
      onRename: (id) => {
        const entry = this.shelf.list().find((e) => e.id === id);
        if (entry) this.rename(entry, makeName(this.shelf.names(), Math.random), false);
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
    this.tidy();
    this.hud.forEach((part) => part.setVisible(false));
    this.front.clear();
    this.cat.anims.timeScale = 1;
    // Asleep, the cat lies in front of the shelf's middle trophy so its face shows.
    this.cat.setPosition(SLOTS[3]!, SHELF_Y).setDepth(DEPTH.trophy + 1).play('cat_moods/nap');
    this.snore.setVisible(true);
    this.room.toughen(0);
    this.stopWaiting();
    this.waiting = new Waiting(this, this.shelf, this.entries, DEPTH.hud);
    this.announce(START_SIGNS[handFor(controls.wanted)], null);
  }

  private get room() {
    return this.scene.get<RoomScene>('room');
  }

  /** Picks the place for the next game at random. A place named in the address stays, for looking at just that one. */
  private travel() {
    const named = new URLSearchParams(window.location.search).get('place');
    const place = PLACES.some((p) => p === named) ? placeInAddress(window.location.search) : this.places.next();
    this.place = place;
    this.room.show(place);
    this.room.cameras.main.fadeIn(300, 4, 18, 28);
    // The cat and everything it can push share the light of the place.
    for (const thing of [this.cat, this.front, this.mouse, this.distractions, ...this.trophies]) thing.setTint(lightOf(place));
  }

  private begin() {
    this.travelNext = true;
    controls.begin();
    this.began = new Date();
    this.aim = 3;
    this.start('round', 0);
    gameSound.begin(this.front.leave());
    this.hud.forEach((part) => part.setVisible(true));
    this.announce(FALL_SIGNS[handFor(controls.now)], 3.2);
    this.cutIn.prepare(1);
    this.draw(0);
  }

  /** Nobody is here, so the cat causes trouble and a pointer shows how to play. Nothing is scored or damaged. */
  private demo() {
    controls.forget();
    this.front.clear();
    this.start('demo', DEMO_MOOD);
    this.hand = new DemoHand();
    this.pointer.setVisible(true);
    this.announce(DEMO_SIGNS[handFor('mouse')], null);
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
    this.tidy();
    this.falls = 0;
    this.cat.setDepth(DEPTH.cat);
    this.snore.setVisible(false);
    this.stopWaiting();
    this.setDarkness(0);
    this.lastBeat = -1;
    this.hop = { age: Infinity, height: 0 };
    this.boss = false;
    // Also in the demo, so the place does not change under the click that starts a round.
    this.room.toughen(0);
    this.lastCatX = this.round.state.cat.x;
    this.lastPhase = this.trophies.map(() => 'standing');
    this.savedFrom = this.trophies.map(() => TROPHY_Y);
  }

  /** Puts every trophy back on the shelf and clears the air. */
  private tidy() {
    this.cutIn.clear();
    this.trophies.forEach((sprite, id) => {
      sprite.stop().setTexture(this.sheetFor(id, 0), 'still_0').setPosition(SLOTS[id]!, TROPHY_Y).setDepth(DEPTH.trophy);
    });
    this.marks.forEach((mark) => mark.setVisible(false));
    this.warnings.forEach(({ box }) => box.setVisible(false));
    this.mouse.setVisible(false);
    this.distractions.clear();
    this.clockWorth.setVisible(false);
    this.clockJump = 0;
    this.clock.setVisible(false).setScale(1);
    this.digits.forEach((digit) => digit.setVisible(false));
    this.pointer.setVisible(false);
    this.aura.setVisible(false);
    this.combo.clear();
    this.score.reset();
  }

  /** The clock rings and everything stops where it is, also in the air. The round is saved now, so nothing after this can lose it. */
  private timeUp() {
    this.mode = 'over';
    this.modeTime = 0;
    gameSound.timeUp();
    const { state } = this.round;
    for (const t of state.trophies) {
      this.shelf.record(this.entries[t.id]!, t.saves, t.drops);
    }
    const player: Entry = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1e9)}`, name: makeName(this.shelf.names(), Math.random), award: awardFor(state), trophy: trophyFor(state.score, Math.random),
      score: state.score, saved: state.saved, survived: 0, drops: 0, sample: false,
    };
    this.shelf.add(player);
    record({ kind: 'round', round: recordOf(state, player, { started: this.began, ended: new Date(), controls: controls.now, place: this.place }) });
    this.player = player;
    this.combo.end();
    this.warnings.forEach(({ box }) => box.setVisible(false));
    this.announce(TIME_SIGN, null);
    // In front of a trophy that stopped right there.
    this.prompt!.setDepth(DEPTH.result);
  }

  /** The points finish counting and the lights come back on. Then the result opens. */
  private runOut(seconds: number) {
    if (this.modeTime >= TIME_UP_SECONDS) return this.finish();
    this.score.update(seconds, this.round.state.score, MOODS[this.round.state.mood]!.points);
    this.combo.update(seconds);
    this.drawClock(seconds);
    this.setDarkness(Math.max(0, this.darkness - seconds * LIGHTS_ON));
  }

  private finish() {
    this.mode = 'result';
    this.modeTime = 0;
    gameSound.finish();
    this.tidy();
    this.clearPrompt();
    this.setDarkness(0.6);
    this.eyes.setAlpha(0);
    this.hud.forEach((part) => part.setVisible(false));
    this.cat.anims.timeScale = 1;
    this.cat.play('cat_moods/purr');

    this.named = false;
    this.readyAt = RESULT_LOCK;
    this.leaveAt = RESULT_SECONDS;
    this.focus = NAME;
    this.drawResult();
  }

  private drawResult() {
    this.result?.destroy();
    this.result = new Result(this, DEPTH.result, { player: this.player!, shelf: this.shelf, round: this.round.state, named: this.named, readyAt: this.readyAt, now: this.modeTime, fresh: this.modeTime === 0 });
    this.result.update(this.modeTime);
  }

  // ---- the player's own name ----

  private askName() {
    this.mode = 'name';
    this.modeTime = 0;
    this.result!.destroy();
    this.namePage = new NamePage(this, DEPTH.name, (name) => this.nameChosen(name), () => this.nap());
  }

  /** Back to the result, now with the new name on it. */
  private nameChosen(name: string | null) {
    this.closeName();
    if (name) this.rename(this.player!, name, true);
    this.named ||= !!name;
    this.mode = 'result';
    this.modeTime = RESULT_SECONDS - NAMED_SECONDS;
    // A double click on DONE must not skip the result.
    this.readyAt = this.modeTime + 0.6;
    this.leaveAt = RESULT_SECONDS;
    this.focus = NEXT;
    this.drawResult();
  }

  private rename(entry: Entry, name: string, typed: boolean) {
    this.shelf.rename(entry, name);
    record({ kind: 'name', round_id: entry.id, name: entry.name, typed });
  }

  private closeName() {
    this.namePage?.destroy();
    this.namePage = null;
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
    this.hop.age += seconds;
    state.trophies.forEach((t) => this.drawTrophy(t));

    const { mouse, decoy } = state;
    this.mouse.setVisible(!!mouse);
    if (mouse) this.mouse.setPosition(mouse.x, Math.round(mouse.y)).setFrame(tumbleFrame(mouse.time * 4));
    this.distractions.draw(decoy, seconds);

    this.drawClock(seconds);

    this.score.update(seconds, state.score, MOODS[state.mood]!.points);
    this.combo.update(seconds);

    // The lights go down slowly and never flash.
    const lightsOut = state.mood === 2 ? state.time % 9 > 5.5 : state.mood > 2 && state.time % 13 > 10;
    this.setDarkness(Phaser.Math.Clamp(this.darkness + (lightsOut ? seconds : -seconds), 0, DARKEST));
  }

  /** The clock with the time inside it. In the last seconds it rings, turns red and beats harder and harder. */
  private drawClock(seconds: number) {
    const { clock, left } = this.round.state;
    const ticking = clock.phase === 'ticking';
    const timed = this.mode === 'round' || this.mode === 'over';
    const last = ticking && left <= LAST_SECONDS && timed;
    this.clockJump = Math.max(0, this.clockJump - seconds / CLOCK_JUMP_SECONDS);
    const size = last ? clockSize(left) : 1 + 0.45 * this.clockJump ** 2;
    this.clockWorth.setVisible(clock.phase === 'falling').setPosition(clock.x, Math.round(clock.y) - 36);
    if (clock.phase === 'falling') this.clockWorth.write(`+${clock.seconds}`);
    // It grows downwards, so the bells stay on the screen.
    const y = Math.round(clock.y + 20 * (size - 1));
    this.clock.setVisible(clock.phase !== 'gone').setPosition(clock.x, y).setScale(size);
    if (last) this.clock.play('clock/ring', true);
    // The dot on the rim goes round once a second.
    else this.clock.stop().setFrame(ticking ? `tick_${Math.floor((Math.ceil(left) - left) * 12) % 12}` : tumbleFrame(clock.time * 2));

    const face = ticking && timed ? clockFace(left) : [];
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
      // Sitting still may be several short beats in a row.
      this.cat.play(`${catSheet(sheetWith(cat.clip), this.boss ? BOSS_MOOD : 0)}/${cat.clip}`, cat.clip === 'idle');
    }
    if (this.front.land(seconds)) this.cat.play('cat_moods/arrive');
    const running = cat.clip.startsWith('run_');
    const speed = seconds > 0 ? Math.abs(cat.x - this.lastCatX) / seconds : RUN_CLIP_SPEED;
    this.cat.anims.timeScale = running ? Phaser.Math.Clamp(speed / RUN_CLIP_SPEED, 0.5, 2.5) : 1;
    this.lastCatX = cat.x;
    this.cat.setPosition(Math.round(cat.x), SHELF_Y - Math.round(cat.hop));
    this.aura.setVisible(this.boss).setPosition(this.cat.x, this.cat.y);
    const burning = `${AURA}/${bossAura(cat.clip, this.round.state.finale)}`;
    if (this.boss && this.aura.anims.getName() !== burning) this.aura.play(burning);
    this.aura.setScale(this.cat.scale);
    this.eyes.setPosition(this.cat.x, this.cat.y).setScale(this.cat.scale);
    this.eyes.setTexture(`${this.cat.texture.key}_eyes`, this.cat.frame.name);
  }

  private drawTrophy(t: Trophy) {
    const sprite = this.trophies[t.id]!;
    const mark = this.marks[t.id]!;
    const before = this.lastPhase[t.id]!;
    const changed = before !== t.phase;
    this.lastPhase[t.id] = t.phase;
    const sheet = t.gold ? GOLD : this.sheetFor(t.id, t.drops);
    if (t.gold && (t.phase === 'standing' || t.phase === 'falling') && this.time.now > this.glitter) {
      this.glitter = this.time.now + GLITTER_MS;
      this.effect('sparkle', t.x + Phaser.Math.Between(-16, 16), t.y + Phaser.Math.Between(-20, 8));
    }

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
      sprite.y = TROPHY_Y - this.hopNow();
      if (this.touched() === t.id || t.shake > 0) sprite.play(`${sheet}/wobble`, true);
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

  /** Whole pixels above the desk. */
  private hopNow() {
    const share = this.hop.age / HOP.seconds;
    return share < 1 ? Math.round(this.hop.height * 4 * share * (1 - share)) : 0;
  }

  private sheetFor(id: number, dropsThisRound: number): string {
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
        const word = fallCue(state.mood, this.falls++, this.mode === 'demo', handFor(this.mode === 'demo' ? 'mouse' : controls.now));
        warning.wanted = word !== null;
        if (!word) continue;
        warning.text.setText(word);
        warning.panel.setSize(word.length * 8 + 14, 20);
      } else if (e.kind === 'golden') {
        const { x, y } = state.trophies[e.id]!;
        this.effect('catch_ring', x, y);
        this.float(x, y - 66, 'GOLDEN TROPHY!');
      } else if (e.kind === 'stomp') {
        this.hop = { age: 0, height: e.hard ? HOP.hard : HOP.height };
        for (const side of e.hard ? [-1, 1] : [1]) this.effect('dust', state.cat.x + side * 22, DUST_Y);
        if (!e.hard) continue;
        this.quake(THUMP);
        for (const t of state.trophies) if (t.phase === 'standing' && Math.abs(t.x - state.cat.x) > 1) this.effect('dust', t.x, DUST_Y);
      } else if (e.kind === 'bluff') this.float(state.cat.x, SHELF_Y - 104, 'JUST KIDDING!');
      else if (e.kind === 'save') {
        this.savedFrom[e.id] = e.y;
        this.effect('catch_ring', e.x, e.y);
        this.effect('sparkle', e.x, e.y);
        this.floatPoints(e.x, e.y - 30, e.points);
        if (this.mode === 'round') this.combo.show(state.streak);
        if (e.gold) {
          for (const [dx, dy] of [[-24, -10], [24, -10], [0, -28], [-14, 16], [14, 16]] as const) this.effect('sparkle', e.x + dx, e.y + dy);
          this.float(e.x, e.y - 54, 'PURE GOLD!');
        } else if (e.close) this.float(e.x, e.y - 52, 'SO CLOSE!', 'dark');
      } else if (e.kind === 'drop') {
        this.combo.end();
        this.effect('impact', state.trophies[e.id]!.x, FLOOR_Y + 14);
      } else if (e.kind === 'false') {
        this.combo.end();
        this.effect('huff', state.cat.x, SHELF_Y - 96, 0.8);
        this.float(state.trophies[e.id]!.x, TROPHY_Y - 60, state.trophies[e.id]!.shake > 0 ? 'ONLY SHAKING!' : 'TOO EARLY!', 'dark');
        if (e.cost) this.floatPoints(state.trophies[e.id]!.x, TROPHY_Y - 38, -e.cost);
      } else if (e.kind === 'bonus') {
        this.effect('hearts', e.x, e.y);
        this.floatPoints(e.x, e.y - 24, e.points);
      } else if (e.kind === 'time') {
        this.effect('catch_ring', e.x, e.y);
        this.clockJump = 1;
        this.float(e.x, e.y - 24, `+${e.seconds} SECONDS!`);
      } else if (e.kind === 'decoyHit') {
        this.float(e.x, e.y - 42, this.distractions.hit(e.what, e.x, e.y), 'dark');
        this.floatPoints(e.x, e.y - 20, -e.cost);
      } else if (e.kind === 'decoyLanded') {
        this.distractions.landed(e.what, e.x);
      } else if (e.kind === 'clockLanded') this.float(CLOCK_AT.x, CLOCK_AT.y + 10, 'THERE GOES YOUR CLOCK');
      else if (e.kind === 'mood' && this.mode === 'round') {
        this.clearPrompt();
        this.cutIn.start(signFor(e.mood), forceOf(e.mood));
        this.room.toughen(e.mood);
      } else if (e.kind === 'finale' && this.mode === 'round') {
        this.clearPrompt();
        this.cutIn.start(FINALE_SIGN, FINALE_FORCE);
        this.quake(AFTERSHOCK);
        this.room.toughen(state.mood, true);
      } else if (e.kind === 'end') return this.timeUp();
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

  /** Points won rise in gold, points lost sink in red. */
  private floatPoints(x: number, y: number, points: number) {
    const [text, look, way] = points < 0 ? [String(points), 'red', 10] as const : [`+${points}`, 'gold', -18] as const;
    const label = new Points(this, Math.round(Phaser.Math.Clamp(x, 56, WIDTH - 56)), y, text, look, 0.5).setDepth(DEPTH.effects + 1);
    this.tweens.add({ targets: label, y: y + way, duration: 900, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  /** News is on white. What the player just did, well or badly, is on a dark strip. Bare letters got lost in front of the cat. */
  private float(x: number, y: number, text: string, colour: 'white' | 'dark' = 'white') {
    const width = text.length * 8 + 16;
    const edge = Math.max(56, width / 2);
    const label = this.add.container(Math.round(Phaser.Math.Clamp(x, edge, WIDTH - edge)), y, [this.panel(0, 0, width, 22, colour), this.letters(0, 0, text, colour === 'dark' ? 'white' : 'ink')]).setDepth(DEPTH.effects + 1);
    this.tweens.add({ targets: label, y: y - 18, duration: 800, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  /** A comic message bursts out of a cloud, stays a moment, or until the next one, and goes. Every step is drawn, so nothing is scaled. */
  private announce(sheet: string, seconds: number | null) {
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
