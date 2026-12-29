import * as Phaser from 'phaser';
import { GameCursor } from '../cursor';
import { PROFILE, REPOSITORY, githubMark, openGithub } from '../art/github';
import { BANK, CREDITS, CREDIT_LINES, CURTAIN, DISCLAIMER, HELP_SHOW, MENU, PAGE, TITLE, curtainX, type CurtainState } from '../art/landing';
import type { SharpPicture } from '../art/sharp';
import { fly, isAway, startBirds, startle, type Bird } from '../game/birds';
import { controls } from '../game/controls';
import { moveFocus } from '../game/focus';
import type { KeyAction } from '../game/keys';
import { HEIGHT, WIDTH, type View } from '../game/screen';
import { loadingScreen } from '../loading';
import { handFor } from '../phone';
import { gameSound } from '../sound';
import type { MenuScene } from './MenuScene';
import type { PlayScene } from './PlayScene';
import { Ring, type Box } from './Ring';
import { followView } from './view';
import { WarmUp } from './WarmUp';

const SKY = 0x00aeef;
const CLOSE_SECONDS = 0.35;
const PART_SECONDS = 0.8;
/** With nobody at the mouse, the clouds part by themselves, so the leaderboard and the demo can draw a crowd. */
const ALONE_SECONDS = 30;
const PUFFS = [{ x: 30, y: 40, speed: 5 }, { x: 420, y: 96, speed: 4 }, { x: 90, y: 176, speed: 7 }, { x: 440, y: 214, speed: 6 }];
const PUFF_BACK_SECONDS = 4;
/** How far the waiting clouds move in and out. The loading screen closes its clouds to the same place. */
const BREATH = 3;
const DEPTH = { sky: 0, puff: 1, bird: 1.5, title: 2, menu: 3, page: 10, curtain: 20 };

/** Below the help page, one after the other. */
const HELP_LINES = { mouse: ['CLICK TO CLOSE', 'ARROW KEYS? SEE SETTINGS'], keys: ['CLICK TO CLOSE', 'MOUSE? SEE SETTINGS'], touch: ['TAP TO CLOSE'] };
/** The moving picture for the chosen controls. */
const HELP_SHOWS = { mouse: 'help_show', keys: 'help_show_keys', touch: 'help_show_touch' };
const HELP_LINE_SECONDS = 2.5;
const MARK_WIDTH = 16;
/** Where the two buttons in Credits lead. */
const LINKS = { menu_github: PROFILE, menu_repo: REPOSITORY };
type LinkName = keyof typeof LINKS;
const LINK_NAMES = Object.keys(LINKS) as LinkName[];
/** GitHub's own icon on one of them. `lower` is how far the pressed button takes it down. */
type GithubLink = { name: LinkName; picture: SharpPicture; lower: number };

type PageName = 'credits' | 'help';
/** `loading`: closed clouds behind the loading screen, while the graphics get ready. `page`: the landing page. `closing` and `parting`: the clouds move. `gone`: the game is on screen. */
type State = 'loading' | 'page' | 'closing' | 'parting' | 'gone';
type Bank = { tile: Phaser.GameObjects.TileSprite; edge: Phaser.GameObjects.TileSprite };

/** The first thing anybody sees: a sky with the title and the menu. Clouds close over it, then part to show the game. */
export class LandingScene extends Phaser.Scene {
  private state: State = 'loading';
  private clock = 0;
  private idle = 0;
  /** Ready for the first player. The checks in tools wait for it. */
  ready = false;
  private warm = false;
  private warmUp!: WarmUp;
  /** What the clouds do once they have closed. */
  private toGame = true;
  private view!: View;
  private blocker!: Phaser.GameObjects.Rectangle;
  private sky!: { above: Phaser.GameObjects.Rectangle; picture: Phaser.GameObjects.TileSprite; below: Phaser.GameObjects.TileSprite };
  private title!: Phaser.GameObjects.Sprite;
  private banks: { left: Bank; right: Bank }[] = [];
  private puffs: { sprite: Phaser.GameObjects.Sprite; x: number; y: number; speed: number; away: number }[] = [];
  private birds: { sprite: Phaser.GameObjects.Sprite; bird: Bird }[] = [];
  /** Everything that hides behind the closed clouds. */
  private scenery: Phaser.GameObjects.Components.Visible[] = [];
  private page: { name: PageName; box: Phaser.GameObjects.Container; words: Phaser.GameObjects.Container; sprite: Phaser.GameObjects.Sprite } | null = null;
  private marks: GithubLink[] = [];
  private pressed: Phaser.GameObjects.Sprite | null = null;
  /** Where the arrow keys can stop: on the page itself, and on Credits or help. */
  private buttons: (Box & { press: () => void })[] = [];
  private links: (Box & { press: () => void })[] = [];
  private focus = 0;
  private pageFocus = 0;
  private ring!: Ring;

  constructor() {
    super('landing');
  }

  create() {
    // Catches every click that is not for a button, so none reaches the game behind.
    this.blocker = this.add.rectangle(0, 0, WIDTH, HEIGHT, SKY).setOrigin(0).setDepth(DEPTH.sky).setInteractive();
    this.blocker.on(Phaser.Input.Events.POINTER_DOWN, () => this.closePage());
    this.sky = {
      above: this.blocker,
      picture: this.add.tileSprite(0, 0, WIDTH, HEIGHT, 'landing_sky').setOrigin(0).setDepth(DEPTH.sky),
      below: this.add.tileSprite(0, HEIGHT, WIDTH, 1, 'cover_front').setOrigin(0).setDepth(DEPTH.sky),
    };
    this.puffs = PUFFS.map((spot, i) => this.puff(spot, i));
    this.birds = startBirds().map((bird) => this.bird(bird));
    this.warmUp = new WarmUp(this, DEPTH.sky - 1);

    this.title = this.add.sprite(TITLE.x, TITLE.y, 'title').setDepth(DEPTH.title).setInteractive({ useHandCursor: true });
    this.drop();
    this.title.on(Phaser.Input.Events.POINTER_DOWN, () => {
      gameSound.click();
      this.title.play('title/poke').chain('title/idle');
    });

    const play = this.button('menu_play', () => this.open());
    const settings = this.button('menu_settings', () => this.scene.get<MenuScene>('menu').openSettings());
    const credits = this.button('menu_credits', () => this.openPage('credits'));
    const help = this.button('menu_help', () => this.openPage('help'));

    this.ring = new Ring(this, DEPTH.page + 1);

    this.banks = CURTAIN.map(({ layer }, i) => {
      const depth = DEPTH.curtain + i;
      const make = (side: 'left' | 'right'): Bank => ({
        tile: this.add.tileSprite(0, 0, 1, 1, `cover_${layer}`).setOrigin(side === 'left' ? 1 : 0, 0).setDepth(depth),
        edge: this.add.tileSprite(0, 0, BANK.width, 1, `cover_${layer}_${side}`).setOrigin(0).setDepth(depth),
      });
      return { left: make('left'), right: make('right') };
    });
    this.scenery = [this.sky.picture, this.sky.below, this.title, play, settings, credits, help];

    this.marks = LINK_NAMES.map((name) => {
      const { x, y } = CREDITS.buttons[name];
      const spot = { x: PAGE.x + x + CREDITS.icon.x - MARK_WIDTH / 2, y: PAGE.y + y + CREDITS.icon.y - MARK_WIDTH / 2, width: MARK_WIDTH };
      return { name, picture: githubMark(name, spot), lower: 0 };
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, () => (this.idle = 0));
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => (this.idle = 0));
    const release = () => (this.pressed = null);
    this.input.on(Phaser.Input.Events.POINTER_UP, release);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, release);

    const cursor = new GameCursor(this.game);
    followView(this, (view) => {
      cursor.resize(view.zoom);
      this.view = view;
      this.layout();
    });
    // Drawn last by the browser, so it has to know when something else is in front.
    this.events.on('update', (time: number) => {
      const stops = this.page ? (this.page.words.visible ? this.links : []) : this.buttons;
      this.ring.show(this.state === 'page' && !this.menuOpen ? stops[this.page ? this.pageFocus : this.focus] ?? null : null, time / 1000);
      const credits = this.page?.name === 'credits' && this.page.words.visible && !this.menuOpen;
      for (const { picture } of this.marks) picture.show(credits);
    });
  }

  /** Arrow keys, Space, Enter and Esc on the landing page, Credits and help. */
  key(action: KeyAction) {
    this.idle = 0;
    if (this.state !== 'page') return;
    if (action === 'back') return this.closePage();
    const stops = this.page ? this.links : this.buttons;
    const at = this.page ? this.pageFocus : this.focus;
    if (action === 'press') {
      // Closing makes its own click.
      if (!this.page || at > 0) gameSound.click();
      return stops[at]?.press();
    }
    if (action !== 'left' && action !== 'right' && action !== 'up' && action !== 'down') return;
    const next = moveFocus(stops, at, action);
    if (this.page) this.pageFocus = next;
    else this.focus = next;
  }

  /** True until the clouds have parted. */
  get isUp() {
    return this.state !== 'gone';
  }

  get hasPage() {
    return !!this.page;
  }

  /** Play. A second press while the clouds move does nothing. */
  open() {
    if (this.state !== 'page') return;
    this.closePage();
    this.move(true);
  }

  /** The clouds come back and the landing page opens behind them. */
  close() {
    if (this.state !== 'gone') return;
    this.scene.get<PlayScene>('play').covered = true;
    this.blocker.setVisible(true).setAlpha(0.01).setInteractive();
    this.banks.forEach((_, i) => this.showBank(i, true));
    this.move(false);
  }

  /** Credits or help. Nothing happens if none is open. */
  closePage() {
    if (!this.page) return;
    gameSound.click();
    gameSound.close();
    const { name, box, words, sprite } = this.page;
    this.page = null;
    words.setVisible(false);
    sprite.play(`page_${name}/close`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => box.destroy());
  }

  override update(_time: number, delta: number) {
    if (this.state === 'gone') return;
    if (this.state === 'loading') return this.prepare();
    const seconds = Math.min(delta / 1000, 0.1);
    this.clock += seconds;
    if (this.state === 'page') this.wait(seconds);
    else if (this.state === 'closing' && this.clock >= CLOSE_SECONDS) this.closed();
    else if (this.state === 'parting' && this.clock >= PART_SECONDS + CURTAIN[0].wait) this.parted();
    this.drift(seconds);
    this.layout();
  }

  // ---- waiting for Play ----

  private get menuOpen() {
    return this.scene.get<MenuScene>('menu').isOpen;
  }

  /** The loading screen is still in front. It closes its clouds, and the clouds here part from the same place. */
  private prepare() {
    // The menu scene starts last, so by then everything is there.
    if (this.warm || !this.scene.isActive('menu') || !this.warmUp.step()) return;
    this.warm = true;
    void loadingScreen.finish().then(() => {
      this.state = 'page';
      this.clock = 0;
      this.ready = true;
      this.drop();
      this.layout();
      loadingScreen.leave();
    });
  }

  private wait(seconds: number) {
    const busy = this.menuOpen || !!document.querySelector('#staff, #problem');
    this.idle = busy ? 0 : this.idle + seconds;
    if (this.idle < ALONE_SECONDS) return;
    controls.forget();
    this.open();
  }

  private drop() {
    this.title.play('title/drop').chain('title/idle');
  }

  // ---- the clouds ----

  private move(toGame: boolean) {
    this.toGame = toGame;
    this.state = 'closing';
    this.clock = 0;
    this.pressed = null;
    gameSound.clouds();
  }

  /** Nothing but cloud is on screen now, so what is behind can change. */
  private closed() {
    this.clock = 0;
    this.idle = 0;
    this.showScenery(!this.toGame);
    if (this.toGame) {
      this.state = 'parting';
      this.scene.get<PlayScene>('play').uncover();
    } else {
      // The page waits with the clouds at its sides, so they only slide back that far.
      this.state = 'page';
      this.drop();
    }
  }

  private parted() {
    this.state = 'gone';
    this.blocker.setVisible(false).disableInteractive();
    this.banks.forEach((_, i) => this.showBank(i, false));
  }

  private showScenery(on: boolean) {
    this.scenery.forEach((part) => part.setVisible(on));
    for (const { sprite } of [...this.puffs, ...this.birds]) sprite.setVisible(on);
    this.blocker.setAlpha(on ? 1 : 0.01);
  }

  private showBank(i: number, on: boolean) {
    const { left, right } = this.banks[i]!;
    for (const part of [left.tile, left.edge, right.tile, right.edge]) part.setVisible(on);
  }

  /** Where a layer is right now, between two resting places. Worked out from the window each time, so a resize can't break it. */
  private bankX(i: number) {
    const between = (from: CurtainState, to: CurtainState, share: number, ease: (v: number) => number) => {
      const [a, b] = [curtainX(i, from, this.view), curtainX(i, to, this.view)];
      const t = ease(Phaser.Math.Clamp(share, 0, 1));
      return { left: a.left + (b.left - a.left) * t, right: a.right + (b.right - a.right) * t };
    };
    const { Cubic, Sine } = Phaser.Math.Easing;
    if (this.state === 'closing') return between(this.toGame ? 'peek' : 'gone', 'closed', this.clock / CLOSE_SECONDS, Cubic.Out);
    if (this.state === 'parting') return between('closed', 'gone', (this.clock - CURTAIN[i]!.wait) / PART_SECONDS, Cubic.InOut);
    if (this.state === 'gone') return curtainX(i, 'gone', this.view);
    if (this.state === 'loading') return { left: curtainX(i, 'closed', this.view).left + BREATH, right: curtainX(i, 'closed', this.view).right - BREATH };
    // The first moment of the page is the clouds sliding back to its sides. After that they breathe a little.
    const spot = between('closed', 'peek', (this.clock - CURTAIN[i]!.wait) / PART_SECONDS, Cubic.InOut);
    const breath = BREATH * Sine.InOut(0.5 + 0.5 * Math.sin(this.clock * 0.7 + i));
    return { left: spot.left + breath, right: spot.right - breath };
  }

  private layout() {
    const { left, top, width, height, bottom } = this.view;
    for (const { picture, lower } of this.marks) picture.place(this.view, lower);
    this.sky.above.setPosition(left, top).setSize(width, height);
    this.sky.picture.setPosition(left, 0).setSize(width, HEIGHT).setTilePosition(left, 0);
    this.sky.below.setPosition(left, HEIGHT).setSize(width, Math.max(1, bottom - HEIGHT)).setTilePosition(left, HEIGHT);
    this.banks.forEach((bank, i) => {
      const x = this.bankX(i);
      const [l, r] = [Math.round(x.left), Math.round(x.right)];
      bank.left.edge.setPosition(l, top).setSize(BANK.width, height).setTilePosition(0, top);
      bank.right.edge.setPosition(r, top).setSize(BANK.width, height).setTilePosition(0, top);
      bank.left.tile.setPosition(l, top).setSize(width, height).setTilePosition(-width, top);
      bank.right.tile.setPosition(r + BANK.width, top).setSize(width, height).setTilePosition(0, top);
    });
  }

  // ---- things to press ----

  /** A cloud that drifts past. Click it and it bursts, just for fun. */
  private puff(spot: { x: number; y: number; speed: number }, i: number) {
    const sprite = this.add.sprite(spot.x, spot.y, 'puff').setDepth(DEPTH.puff).setInteractive({ useHandCursor: true });
    sprite.play({ key: 'puff/float', startFrame: (i * 6) % 24 });
    const puff = { sprite, ...spot, away: 0 };
    sprite.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (puff.away) return;
      puff.away = PUFF_BACK_SECONDS;
      gameSound.pop();
      sprite.play('puff/pop').once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.setAlpha(0));
    });
    return puff;
  }

  private drift(seconds: number) {
    for (const one of this.birds) {
      const { fleeing } = one.bird;
      one.bird = fly(one.bird, seconds, this.view.left, this.view.right);
      if (fleeing !== null && one.bird.fleeing === null) one.sprite.play(`bird_${one.bird.look}/fly_${one.bird.side}`);
      one.sprite.setPosition(Math.round(one.bird.x), Math.round(one.bird.y)).setAlpha(isAway(one.bird) ? 0 : 1);
    }
    const [from, to] = [this.view.left - 40, this.view.right + 40];
    for (const puff of this.puffs) {
      puff.x += puff.speed * seconds;
      if (puff.away && (puff.away -= seconds) <= 0) {
        // It comes back from outside, never out of nowhere.
        puff.away = 0;
        puff.x = from;
        puff.sprite.setAlpha(1).play('puff/float');
      }
      if (puff.x > to) puff.x = from;
      puff.sprite.setPosition(Math.round(puff.x), puff.y);
    }
  }

  /** A bird that crosses the sky. Click it and it flees with a chirp, and leaves a few feathers. */
  private bird(start: Bird) {
    const sheet = `bird_${start.look}`;
    const sprite = this.add.sprite(start.x, start.y, sheet).setDepth(DEPTH.bird).setInteractive({ useHandCursor: true });
    sprite.play({ key: `${sheet}/fly_${start.side}`, startFrame: Math.floor(start.clock * 5) % 10 });
    const one = { sprite, bird: start };
    sprite.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (one.bird.fleeing !== null) return;
      one.bird = startle(one.bird);
      gameSound.tweet();
      sprite.play(`${sheet}/flee_${start.side}`);
      const feathers = this.add.sprite(sprite.x, sprite.y, sheet).setDepth(DEPTH.bird);
      feathers.play(`${sheet}/feathers`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => feathers.destroy());
    });
    return one;
  }

  private button(name: keyof typeof MENU, action: () => void) {
    const sprite = this.add.sprite(MENU[name].x, MENU[name].y, name).setDepth(DEPTH.menu).setInteractive({ useHandCursor: true });
    const show = (clip: string) => sprite.play(`${name}/${clip}`);
    show('idle');
    sprite.on(Phaser.Input.Events.POINTER_OVER, () => show('over'));
    sprite.on(Phaser.Input.Events.POINTER_OUT, () => show('idle'));
    sprite.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.state !== 'page' || this.page) return;
      this.pressed = sprite;
      gameSound.click();
      show('down');
    });
    sprite.on(Phaser.Input.Events.POINTER_UP, () => {
      if (this.pressed !== sprite) return;
      show('over');
      if (this.state === 'page' && !this.page) action();
    });
    this.buttons.push({ ...MENU[name], width: sprite.width, height: sprite.height, press: action });
    return sprite;
  }

  // ---- credits and help ----

  private openPage(name: PageName) {
    if (this.page || this.state !== 'page') return;
    this.idle = 0;
    const shade = this.add.rectangle(0, 0, 4 * this.view.width, 4 * this.view.height, 0x04121c, 0.45).setInteractive();
    shade.on(Phaser.Input.Events.POINTER_UP, () => this.closePage());
    const sprite = this.add.sprite(0, 0, `page_${name}`).setInteractive();
    sprite.on(Phaser.Input.Events.POINTER_UP, () => this.closePage());
    const words = this.add.container(0, 0, []).setVisible(false);
    const note = this.add.bitmapText(0, PAGE.bottom + 34, 'bold_white', HELP_LINES[handFor(controls.wanted)][0]!).setLetterSpacing(-2).setOrigin(0.5);
    words.add([note, ...(name === 'credits' ? this.credits(note) : [this.add.sprite(HELP_SHOW.x - PAGE.x, HELP_SHOW.y - PAGE.y, HELP_SHOWS[handFor(controls.wanted)]).play(`${HELP_SHOWS[handFor(controls.wanted)]}/loop`)])]);
    const box = this.add.container(PAGE.x, PAGE.y, [shade, sprite, words]).setDepth(DEPTH.page);
    if (name === 'help') {
      const lines = HELP_LINES[handFor(controls.wanted)];
      let line = 0;
      const turn = this.time.addEvent({ delay: HELP_LINE_SECONDS * 1000, loop: true, callback: () => note.setText(lines[++line % lines.length]!) });
      note.once('destroy', () => turn.remove());
    }
    this.pageFocus = 0;
    this.links = [
      { x: PAGE.x, y: PAGE.y + PAGE.bottom + 34, width: name === 'help' ? 244 : 124, height: 18, press: () => this.closePage() },
      ...(name === 'credits' ? LINK_NAMES.map((link) => ({ x: PAGE.x + CREDITS.buttons[link].x, y: PAGE.y + CREDITS.buttons[link].y, width: 122, height: 24, press: () => this.visit(link, note) })) : []),
    ];
    gameSound.open();
    this.page = { name, box, words, sprite };
    sprite.play(`page_${name}/open`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      sprite.play(`page_${name}/still`);
      words.setVisible(true);
    });
  }

  private credits(note: Phaser.GameObjects.BitmapText) {
    const { first, rest, disclaimer, step } = CREDITS;
    const line = (text: string, y: number, font = 'bold_ink') => this.add.bitmapText(0, y, font, text).setLetterSpacing(-2).setOrigin(0.5);
    return [
      ...CREDIT_LINES.map((text, i) => (i ? line(text, rest + (i - 1) * step) : line(text, first, 'bold_blue'))),
      line('DISCLAIMER', disclaimer, 'bold_blue'),
      ...DISCLAIMER.map((text, i) => line(text, disclaimer + (i + 1) * step)),
      ...this.marks.map((mark) => this.githubButton(mark, note)),
    ];
  }

  private githubButton(mark: GithubLink, note: Phaser.GameObjects.BitmapText) {
    const { name } = mark;
    const { x, y } = CREDITS.buttons[name];
    const button = this.add.sprite(x, y, name).play(`${name}/idle`).setInteractive({ useHandCursor: true });
    const show = (clip: 'idle' | 'over' | 'down') => {
      button.play(`${name}/${clip}`);
      mark.lower = clip === 'down' ? CREDITS.icon.down : 0;
    };
    mark.lower = 0;
    button.on(Phaser.Input.Events.POINTER_OVER, () => show('over'));
    button.on(Phaser.Input.Events.POINTER_OUT, () => show('idle'));
    button.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.pressed = button;
      gameSound.click();
      show('down');
    });
    button.on(Phaser.Input.Events.POINTER_UP, () => {
      if (this.pressed !== button) return;
      show('over');
      this.visit(name, note);
    });
    return button;
  }

  private visit(name: LinkName, note: Phaser.GameObjects.BitmapText) {
    const address = LINKS[name];
    if (!openGithub(address)) note.setText(address.replace('https://', '').toUpperCase());
  }
}
