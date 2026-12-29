import * as Phaser from 'phaser';
import { crowdAddress } from '../game/crowd';
import { enterFull, isFull, leaveFull } from '../fullscreen';
import { controls, type Controls } from '../game/controls';
import { moveFocus, type Direction } from '../game/focus';
import type { KeyAction } from '../game/keys';
import { needsHomeScreen, phone } from '../phone';
import { HEIGHT, WIDTH, type View } from '../game/screen';
import { hasDatabase } from '../records';
import { gameSound, speaker } from '../sound';
import { DEFAULT_VOLUMES, type VolumeName } from '../sound/volume';
import type { LandingScene } from './LandingScene';
import type { PlayScene } from './PlayScene';
import { Ring, type Box } from './Ring';
import { followView } from './view';

/** How far the gear sits from the corner of the window, and the speaker below it. */
const CORNER = 18;
const BESIDE = 28;
/** The speaker shows up below the gear's place for a moment when somebody presses M. */
const HEARD_SECONDS = 1.2;
const MIDDLE = { x: WIDTH / 2, y: HEIGHT / 2 };
const ROWS: [name: VolumeName, label: string][] = [['master', 'MASTER'], ['music', 'MUSIC'], ['effects', 'EFFECTS']];
const CELL = { width: 12, height: 14, gap: 13 };
const CELLS_X = -38;
const rowY = (row: number) => -86 + row * 20;
/** The rows below the volumes. */
const CONTROLS_Y = -19;
const SCREEN_Y = 11;
const SECOND_Y = 41;
const REPORT_Y = 71;
/** The two drawn choices in the controls popup, counted from its middle. */
const CARD = { y: -9, width: 132, height: 126, picture: -10, label: 50 };
const CHOICES: [value: Controls, label: string, x: number][] = [['mouse', 'MOUSE', -71], ['keys', 'ARROW KEYS', 71]];
/** Settings left open close by themselves, and a paused round nobody comes back to ends, so the next player is never stuck. */
const CLOSE_SECONDS = 12;
const LEFT_ALONE_SECONDS = 45;
/** The second press has to come this soon. */
const LEAVE_SECONDS = 3;
/** Each number of the 3, 2, 1 before a paused round goes on. */
const COUNT_SECONDS = 0.55;
/** Milliseconds in which an Esc still belongs to the press that left full screen. */
const SAME_PRESS = 300;
const SHADE = 0.6;
const INK = 0x04121c;
const BLUE = 0x00aeef;
const EMPTY = 0xcdf1fd;

type Page = 'pause' | 'settings' | 'controls';
type Colour = 'white' | 'blue' | 'red';
type Button = { face: Phaser.GameObjects.NineSlice; box: Phaser.GameObjects.Container; text: Phaser.GameObjects.BitmapText; stop: Stop };
/** Something the arrow keys can stop at. `turn` is what left and right do there. */
type Stop = Box & { press?: () => void; turn?: (by: 1 | -1) => void };

/** The gear, the pause menu, the settings and the full screen question. It sits on top of the game. */
export class MenuScene extends Phaser.Scene {
  private page: Page | null = null;
  /** True from the moment a round stops until it goes on or ends. */
  private paused = false;
  private view!: View;
  private gear!: Phaser.GameObjects.Image;
  private heard!: Phaser.GameObjects.Image;
  private heardLeft = 0;
  private ripple!: Phaser.GameObjects.Sprite;
  private controlsButton?: Button;
  private controlsNote!: Phaser.GameObjects.BitmapText;
  private chosenButton!: Button;
  private cards = {} as Record<Controls, { face: Phaser.GameObjects.NineSlice; picture: Phaser.GameObjects.Sprite }>;
  private cover!: Phaser.GameObjects.Rectangle;
  private stops: Record<Page, Stop[]> = { pause: [], settings: [], controls: [] };
  private focus = 0;
  private ring!: Ring;
  private pages!: Record<Page, Phaser.GameObjects.Container>;
  private cells = {} as Record<VolumeName, Phaser.GameObjects.Rectangle[]>;
  private numbers = {} as Record<VolumeName, Phaser.GameObjects.BitmapText>;
  private note!: Phaser.GameObjects.BitmapText;
  /** This and the button for the controls are not there on a phone. */
  private fullButton?: Button;
  private doneButton!: Button;
  private question: { box: Phaser.GameObjects.Container; timer: Phaser.Time.TimerEvent } | null = null;
  private count: { box: Phaser.GameObjects.Container; timer: Phaser.Time.TimerEvent } | null = null;
  private pressed: { face: Phaser.GameObjects.GameObject; page: Page | null } | null = null;
  private dragging: VolumeName | null = null;
  private crowd: Window | null = null;
  /** Why a window did not open. */
  private refused = '';
  private idle = 0;
  /** When full screen last ended. */
  private leftAt = -Infinity;
  /** What the M key goes back to. */
  private loud = DEFAULT_VOLUMES.master;

  constructor() {
    super('menu');
  }

  create() {
    // Covers the whole window, so no click reaches the game underneath.
    this.cover = this.add.rectangle(0, 0, WIDTH, HEIGHT, INK).setOrigin(0).setAlpha(0).setVisible(false).setInteractive();
    this.cover.on(Phaser.Input.Events.POINTER_DOWN, () => this.page === 'settings' && !this.paused && this.close());
    this.pages = { pause: this.pausePage(), settings: this.settingsPage(), controls: this.controlsPage() };

    this.ring = new Ring(this, 1);

    this.gear = this.cornerButton('gear', 'still_0', () => this.pressGear());
    this.heard = this.add.image(0, 0, 'sound', 'on_0').setVisible(false);

    // The same ring as in the help, wherever somebody clicks.
    this.ripple = this.add.sprite(0, 0, 'click_ring').setDepth(2).setVisible(false);
    this.ripple.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.ripple.setVisible(false));
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) =>
      this.ripple.setPosition(Math.round(p.worldX), Math.round(p.worldY)).setVisible(true).play('click_ring/out'));

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.idle = 0;
      if (this.dragging && p.isDown) this.slide(this.dragging, p.worldX);
    });
    // A press that ends somewhere else changes nothing.
    const release = () => { this.dragging = null; this.pressed = null; };
    this.input.on(Phaser.Input.Events.POINTER_UP, release);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, release);

    const fullChanged = () => this.fullChanged();
    document.addEventListener('fullscreenchange', fullChanged);
    // Another tab or a minimised window. The round waits, instead of going on the moment somebody comes back.
    const hidden = () => document.hidden && this.pause();
    document.addEventListener('visibilitychange', hidden);
    this.events.once('shutdown', () => {
      document.removeEventListener('fullscreenchange', fullChanged);
      document.removeEventListener('visibilitychange', hidden);
    });

    followView(this, (view) => {
      this.view = view;
      this.gear.setPosition(view.edge + CORNER, view.top + CORNER + 4);
      this.heard.setPosition(this.gear.x, this.gear.y + BESIDE);
      this.cover.setPosition(view.left, view.top).setSize(view.width, view.height);
      this.question?.box.setPosition(MIDDLE.x, view.top + 26);
    });
    this.draw();
  }

  override update(time: number, delta: number) {
    this.ring.show(this.page && this.stops[this.page][this.focus]!, time / 1000);
    // The landing page has a Settings button of its own. The volumes and full screen are behind both.
    this.gear.setVisible(!this.scene.get<LandingScene>('landing').isUp);
    this.heardLeft -= delta / 1000;
    this.heard.setVisible(this.heardLeft > 0);
    if (!this.page) return;
    this.idle += Math.min(delta / 1000, 0.1);
    if (this.paused && this.idle >= LEFT_ALONE_SECONDS) {
      controls.forget();
      this.exit();
    } else if (!this.paused && this.idle >= CLOSE_SECONDS) this.close();
  }

  get isOpen() {
    return !!this.page || !!this.count;
  }

  get isLeaving() {
    return !!this.question;
  }

  /** Arrow keys, Space, Enter and Esc while a page is open. */
  key(action: KeyAction) {
    if (action === 'back') return this.back();
    // Nothing to press during the 3, 2, 1.
    if (!this.page) return;
    this.idle = 0;
    const stops = this.stops[this.page];
    const stop = stops[this.focus]!;
    if (action === 'press') {
      if (!stop.press) return;
      this.click();
      stop.press();
    } else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') this.step(action, stops, stop);
  }

  private step(way: Direction, stops: Stop[], stop: Stop) {
    if (this.page === 'controls') return void (this.focus = moveFocus(stops, this.focus, way));
    if (way === 'left' || way === 'right') return stop.turn?.(way === 'left' ? -1 : 1);
    // The other pages are one list from top to bottom.
    this.focus = (this.focus + (way === 'up' ? -1 : 1) + stops.length) % stops.length;
  }

  // ---- pausing ----

  private get play() {
    return this.scene.get<PlayScene>('play');
  }

  /** Stops a round and shows the menu. Does nothing when no round is being played. */
  pause() {
    if (!this.play.playing || this.page) return;
    this.stopCount();
    this.paused = true;
    this.scene.pause('play');
    gameSound.pause();
    this.open('pause');
  }

  /** The round goes on after 3, 2, 1, shown below the shelf, so nobody loses a trophy while finding the mouse again. */
  private resume() {
    this.hidePage();
    this.tweens.add({ targets: this.cover, alpha: 0.15, duration: 160 });
    const text = this.letters(1, -1, '3', 'ink').setScale(4);
    const box = this.add.container(MIDDLE.x, MIDDLE.y + 80, [this.panel(0, 0, 60, 60, 'white'), text]);
    const beat = (left: number) => {
      text.setText(String(left));
      box.setScale(1.35);
      this.tweens.add({ targets: box, scale: 1, duration: COUNT_SECONDS * 700, ease: 'Cubic.easeOut' });
      speaker.play([{ sound: 'tick' }]);
    };
    let left = 3;
    beat(left);
    const timer = this.time.addEvent({
      delay: COUNT_SECONDS * 1000, repeat: 2,
      callback: () => {
        if (--left > 0) return beat(left);
        this.stopCount();
        gameSound.go();
        this.release();
      },
    });
    this.count = { box, timer };
  }

  private stopCount() {
    if (!this.count) return;
    this.count.timer.remove();
    this.tweens.killTweensOf(this.count.box);
    this.count.box.destroy();
    this.count = null;
  }

  /** Lets the game move again. */
  private release() {
    this.paused = false;
    if (this.page === 'controls') this.fadePage(this.pages.settings);
    this.hidePage();
    this.fadeCover(false);
    this.scene.resume('play');
  }

  private restart() {
    this.play.restart();
    this.release();
  }

  /** Ends the round and brings the clouds back. */
  private exitToLanding() {
    this.exit();
    this.scene.get<LandingScene>('landing').close();
  }

  /** Ends the round without a result. The cat goes back to sleep, and the next player can start with one click. */
  private exit() {
    this.play.quit();
    this.release();
  }

  // ---- pages ----

  private open(page: Page) {
    this.refused = '';
    const from = this.page;
    if (from === 'controls') gameSound.close();
    else gameSound.open();
    this.hidePage(page === 'controls');
    this.page = page;
    // Back from the popup, the arrow keys are where they were.
    this.focus = from === 'controls' && page === 'settings' ? this.stops.settings.indexOf(this.controlsButton!.stop) : page === 'controls' && controls.wanted === 'keys' ? 1 : 0;
    this.idle = 0;
    this.fadeCover(true);
    this.draw();
    // The settings never left. They were only behind the popup.
    if (from === 'controls' && page === 'settings') return;
    const box = this.pages[page];
    this.tweens.killTweensOf(box);
    box.setVisible(true).setAlpha(0).setScale(0.8);
    this.tweens.add({ targets: box, alpha: 1, duration: 120 });
    this.tweens.add({ targets: box, scale: 1, duration: 220, ease: 'Back.easeOut' });
  }

  private hidePage(behindPopup = false) {
    const page = this.page;
    this.page = null;
    this.dragging = null;
    if (!page || behindPopup) return;
    this.fadePage(this.pages[page]);
  }

  private fadePage(box: Phaser.GameObjects.Container) {
    this.tweens.killTweensOf(box);
    this.tweens.add({ targets: box, alpha: 0, scale: 0.9, duration: 110, ease: 'Cubic.easeIn', onComplete: () => box.setVisible(false) });
  }

  /** Closes settings that were opened between rounds. */
  private close() {
    this.click();
    gameSound.close();
    this.release();
  }

  private fadeCover(shown: boolean) {
    this.tweens.killTweensOf(this.cover);
    // Never quite clear while it is up, because a clear shape lets clicks through.
    if (shown) this.cover.setVisible(true).setAlpha(Math.max(0.01, this.cover.alpha));
    this.tweens.add({ targets: this.cover, alpha: shown ? SHADE : 0, duration: 160, onComplete: () => this.cover.setVisible(shown) });
  }

  /** Esc: one step back. */
  back() {
    // The Esc that made the browser leave full screen has just paused the round. It must not start it again.
    if (performance.now() - this.leftAt < SAME_PRESS) return;
    if (this.count) return this.pause();
    if (this.page === 'controls') {
      this.click();
      this.open('settings');
    } else if (this.page === 'pause') {
      this.click();
      this.resume();
    } else if (this.paused) {
      this.click();
      this.open('pause');
    } else this.close();
  }

  /** Between rounds and on the landing page. */
  openSettings() {
    if (!this.page && !this.play.playing) this.pressVolume();
  }

  private pressVolume() {
    if (this.page) return this.page === 'pause' ? this.open('settings') : this.back();
    if (this.play.playing) return this.pause();
    this.scene.pause('play');
    gameSound.pause();
    this.open('settings');
  }

  /** Today's best in a window of its own, for a second screen. Opening it again brings it to the front. */
  private openCrowd() {
    this.idle = 0;
    if (this.crowd && !this.crowd.closed) return this.crowd.focus();
    this.crowd = window.open(crowdAddress(window.location.href), 'trophy-cat-crowd', 'popup,width=960,height=540');
    this.refused = this.crowd ? '' : 'ALLOW POP-UPS FIRST';
    this.draw();
  }

  /** The numbers of all rounds as a document, made by the booth program. Pressing it again brings the newest numbers. */
  private openReport() {
    this.idle = 0;
    const report = hasDatabase() ? window.open('/report', 'trophy-cat-report', 'popup,width=1040,height=900') : null;
    report?.focus();
    this.refused = report ? '' : hasDatabase() ? 'ALLOW POP-UPS FIRST' : 'REPORTS NEED THE APP';
    this.draw();
  }

  /** Always the settings. A round pauses first. */
  private pressGear() {
    this.pause();
    this.pressVolume();
  }

  /** Only for the next round, so nobody can use both in one. */
  private choose(wanted: Controls) {
    this.idle = 0;
    controls.wanted = wanted;
    gameSound.choose(wanted);
    this.draw();
  }

  /** Turns everything off, or back to the volume it had. */
  toggleMute() {
    const { master } = speaker.volumes.now;
    if (master) this.loud = master;
    speaker.setVolume('master', master ? 0 : this.loud);
    this.idle = 0;
    this.heardLeft = HEARD_SECONDS;
    this.pop(this.heard);
    this.draw();
  }

  // ---- full screen ----

  toggleFull(again: string) {
    this.pause();
    if (!isFull()) void enterFull();
    else if (this.question) this.leave();
    else this.askToLeave(again);
  }

  /** Leaving takes a second press, so a stray one never spoils the booth screen. */
  askToLeave(again: string) {
    this.pause();
    this.forgetQuestion();
    gameSound.open();
    const text = `${again} TO LEAVE FULL SCREEN`;
    const width = text.length * 8 + 28;
    const bar = this.add.rectangle(-width / 2 + 8, 11, width - 16, 2, BLUE).setOrigin(0, 0.5);
    const box = this.add.container(MIDDLE.x, this.view.top - 24, [this.panel(0, 0, width, 34, 'dark'), this.letters(0, -2, text, 'white'), bar]);
    this.tweens.add({ targets: box, y: this.view.top + 26, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: bar, scaleX: 0, duration: LEAVE_SECONDS * 1000 });
    this.question = { box, timer: this.time.delayedCall(LEAVE_SECONDS * 1000, () => this.forgetQuestion()) };
  }

  leave() {
    this.click();
    this.forgetQuestion();
    void leaveFull();
  }

  private forgetQuestion() {
    if (!this.question) return;
    const { box, timer } = this.question;
    this.question = null;
    timer.remove();
    this.tweens.killTweensOf(box);
    this.tweens.add({ targets: box, y: this.view.top - 24, duration: 140, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
  }

  /** Also runs when the browser leaves by itself, so a round never goes on behind somebody's back. */
  private fullChanged() {
    if (!isFull()) {
      this.leftAt = performance.now();
      this.forgetQuestion();
      this.pause();
    }
    this.draw();
  }

  // ---- building ----

  private pausePage() {
    const buttons: [string, Colour, () => void][] = [
      ['RESUME', 'blue', () => this.resume()],
      ['RESTART', 'white', () => this.restart()],
      ['SETTINGS', 'white', () => this.open('settings')],
      ['EXIT', 'red', () => this.exitToLanding()],
    ];
    const made = buttons.map(([label, colour, action], i) => this.button(0, -38 + i * 33, 140, label, colour, action));
    this.stops.pause = made.map(({ stop }) => stop);
    return this.add.container(MIDDLE.x, MIDDLE.y + 4, [
      this.panel(0, 0, 176, 186, 'white').setInteractive(),
      this.letters(0, -72, 'PAUSE', 'ink').setScale(2),
      ...made.map(({ box }) => box),
    ]).setVisible(false);
  }

  /** A finger is the only way to play on a phone and full screen comes by itself, so only the volumes are left. */
  private phoneSettings() {
    const hint = needsHomeScreen() ? ['FOR FULL SCREEN: SHARE, THEN', 'ADD TO HOME SCREEN'] : [];
    const height = 182 + hint.length * 17;
    const from = -height / 2;
    this.note = this.letters(0, from + 20, 'SETTINGS', 'ink');
    this.doneButton = this.button(0, -from - 30, 140, 'DONE', 'blue', () => this.done(), 32);
    const page = this.add.container(MIDDLE.x, MIDDLE.y + 4, [
      this.panel(0, 0, 264, height, 'white').setInteractive(), this.note, this.doneButton.box,
      ...hint.map((line, i) => this.letters(0, from + 134 + i * 15, line, 'ink')),
    ]);
    ROWS.forEach(([name, label], row) => this.addRow(page, name, label, from + 48 + row * 30, 28));
    this.stops.settings = [this.doneButton.stop];
    return page.setVisible(false);
  }

  private done() {
    if (this.paused) return this.open('pause');
    gameSound.close();
    this.release();
  }

  private settingsPage() {
    if (phone.on) return this.phoneSettings();
    this.note = this.letters(0, -106, 'SETTINGS', 'ink');
    this.controlsButton = this.button(39, CONTROLS_Y, 158, '', 'white', () => this.open('controls'));
    this.fullButton = this.button(39, SCREEN_Y, 158, '', 'white', () => this.toggleFull('CLICK AGAIN'));
    const second = this.button(39, SECOND_Y, 158, 'LEADERBOARD', 'white', () => this.openCrowd());
    const report = this.button(39, REPORT_Y, 158, 'OPEN REPORT', 'white', () => this.openReport());
    this.doneButton = this.button(0, 103, 100, 'DONE', 'blue', () => this.done());
    const page = this.add.container(MIDDLE.x, MIDDLE.y + 4, [
      this.panel(0, 0, 264, 246, 'white').setInteractive(), this.note,
      this.letters(-116, CONTROLS_Y - 1, 'CONTROLS', 'ink').setOrigin(0, 0.5), this.controlsButton.box,
      this.letters(-116, SCREEN_Y - 1, 'SCREEN', 'ink').setOrigin(0, 0.5), this.fullButton.box,
      this.letters(-116, SECOND_Y - 1, 'SCREEN 2', 'ink').setOrigin(0, 0.5), second.box,
      this.letters(-116, REPORT_Y - 1, 'REPORT', 'ink').setOrigin(0, 0.5), report.box, this.doneButton.box,
    ]);
    ROWS.forEach(([name, label], row) => this.addRow(page, name, label, rowY(row)));
    this.stops.settings = [
      ...ROWS.map(([name], row): Stop => ({ x: MIDDLE.x, y: MIDDLE.y + 4 + rowY(row), width: 244, height: 18, turn: (by) => this.setLevel(name, speaker.volumes.now[name] + by) })),
      this.controlsButton.stop, this.fullButton.stop, second.stop, report.stop, this.doneButton.stop,
    ];
    return page.setVisible(false);
  }

  /** Two moving pictures to choose from. It lies over the settings. */
  private controlsPage() {
    this.controlsNote = this.letters(0, -83, 'CONTROLS', 'ink');
    this.chosenButton = this.button(0, 77, 100, 'DONE', 'blue', () => this.open('settings'));
    // Larger than any window, so a click beside the popup closes only the popup.
    const shade = this.add.rectangle(0, 0, 6000, 6000, INK, SHADE).setInteractive();
    shade.on(Phaser.Input.Events.POINTER_DOWN, () => this.page === 'controls' && this.back());
    const page = this.add.container(MIDDLE.x, MIDDLE.y + 4, [shade, this.panel(0, 0, 292, 206, 'white').setInteractive(), this.controlsNote, this.chosenButton.box]);
    this.stops.controls = CHOICES.map(([value, label, x]) => {
      const { face, box, text, stop } = this.button(x, CARD.y, CARD.width, label, 'white', () => this.choose(value), CARD.height);
      text.setY(CARD.label);
      const picture = this.add.sprite(0, CARD.picture, `controls_${value}`).play(`controls_${value}/loop`);
      box.add(picture);
      page.add(box);
      this.cards[value] = { face, picture };
      return stop;
    });
    this.stops.controls.push(this.chosenButton.stop);
    return page.setVisible(false);
  }

  private addRow(page: Phaser.GameObjects.Container, name: VolumeName, label: string, y: number, high = 20) {
    const cell = (i: number, edge: number, colour: number) =>
      this.add.rectangle(CELLS_X + i * CELL.gap + edge, y - CELL.height / 2 + edge, CELL.width - 2 * edge, CELL.height - 2 * edge, colour).setOrigin(0);
    const outlines = Array.from({ length: 10 }, (_, i) => cell(i, 0, INK));
    this.cells[name] = Array.from({ length: 10 }, (_, i) => cell(i, 1, EMPTY));
    this.numbers[name] = this.letters(112, y, '0', 'ink');
    // Wider than the cells, so 0 and 10 are easy to reach.
    const area = this.add.zone(CELLS_X - 12, y - high / 2, 10 * CELL.gap + 20, high).setOrigin(0).setInteractive({ useHandCursor: true });
    area.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.dragging = name;
      this.slide(name, p.worldX);
    });
    page.add([this.letters(-116, y, label, 'ink').setOrigin(0, 0.5), ...outlines, ...this.cells[name], this.numbers[name], area]);
  }

  private slide(name: VolumeName, x: number) {
    this.setLevel(name, Math.ceil((x - MIDDLE.x - CELLS_X) / CELL.gap));
  }

  private setLevel(name: VolumeName, wanted: number) {
    this.idle = 0;
    const level = Phaser.Math.Clamp(wanted, 0, 10);
    if (level === speaker.volumes.now[name]) return;
    speaker.setVolume(name, level);
    if (name !== 'music') speaker.play([{ sound: 'catch_metal' }]);
    this.draw();
  }

  /** Lifts under the mouse, sinks when pressed, and acts when let go. */
  private button(x: number, y: number, width: number, label: string, colour: Colour, action: () => void, height = 28): Button {
    const face = this.panel(0, 0, width, height, colour).setInteractive({ useHandCursor: true });
    const text = this.letters(0, -1, label, colour === 'red' ? 'white' : 'ink');
    const box = this.add.container(x, y, [face, text]);
    const move = (to: number, duration = 80) => {
      this.tweens.killTweensOf(box);
      this.tweens.add({ targets: box, y: y + to, duration, ease: 'Cubic.easeOut' });
    };
    face.on(Phaser.Input.Events.POINTER_OVER, () => move(-1));
    face.on(Phaser.Input.Events.POINTER_OUT, () => move(0));
    face.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.pressed = { face, page: this.page };
      this.click();
      move(2, 40);
    });
    face.on(Phaser.Input.Events.POINTER_UP, () => {
      move(0, 160);
      // A key may have closed the page or opened another one since the press.
      if (this.pressed?.face === face && this.page && this.pressed.page === this.page) action();
    });
    return { face, box, text, stop: { x: MIDDLE.x + x, y: MIDDLE.y + 4 + y, width, height, press: action } };
  }

  private cornerButton(sheet: string, frame: string, action: () => void) {
    const image = this.add.image(0, 0, sheet, frame).setInteractive({ useHandCursor: true });
    image.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.click();
      this.pop(image);
      action();
    });
    return image;
  }

  private pop(image: Phaser.GameObjects.Image) {
    this.tweens.killTweensOf(image);
    image.setScale(0.8);
    this.tweens.add({ targets: image, scale: 1, duration: 200, ease: 'Back.easeOut' });
  }

  private click() {
    this.idle = 0;
    speaker.play([{ sound: 'click' }]);
  }

  private draw() {
    const { now } = speaker.volumes;
    this.heard.setFrame(now.master && !speaker.broken ? 'on_0' : 'off_0');
    this.fullButton?.text.setText(isFull() ? 'LEAVE FULL' : 'FULL SCREEN');
    this.doneButton.text.setText(this.paused ? 'BACK' : 'DONE');
    // A round goes on as it began.
    const later = this.paused && controls.wanted !== controls.now;
    this.note.setText(this.refused || (later ? 'CONTROLS CHANGE NEXT ROUND' : !this.play.saving ? 'SCORES ARE NOT BEING SAVED' : speaker.broken ? 'THIS BROWSER HAS NO SOUND' : 'SETTINGS'));
    this.controlsNote.setText(later ? 'FROM THE NEXT ROUND' : 'CONTROLS');
    for (const [value, label] of CHOICES) {
      const chosen = value === controls.wanted;
      this.cards[value].face.setFrame(`${chosen ? 'blue' : 'white'}_0`);
      if (chosen) this.controlsButton?.text.setText(label);
    }
    for (const [name] of ROWS) {
      this.cells[name].forEach((cell, i) => cell.setFillStyle(i < now[name] ? BLUE : EMPTY));
      this.numbers[name].setText(String(now[name]));
    }
  }

  private panel(x: number, y: number, width: number, height: number, colour: Colour | 'dark') {
    return this.add.nineslice(x, y, 'panels', `${colour}_0`, width, height);
  }

  private letters(x: number, y: number, text: string, colour: 'ink' | 'white') {
    return this.add.bitmapText(x, y, `bold_${colour}`, text).setLetterSpacing(-2).setOrigin(0.5);
  }
}
