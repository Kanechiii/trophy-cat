import * as Phaser from 'phaser';
import { tumbleFrame, wornSheet } from '../art/sprites';
import { awardFor, typicalReaction } from '../game/award';
import { ROUND, Round, type RoundEvent, type Trophy } from '../game/round';
import { MOODS } from '../game/score';
import { PLAIN_TROPHIES, Shelf, makeName, trophyFor, type Entry } from '../game/shelf';
import { CLOCK_AT, FLOOR_Y, HEIGHT, PUSH_REACH, SHELF_Y, SLOTS, TROPHY_Y, WIDTH } from '../game/screen';
import type { CatClip } from '../game/tricks';
import { showProblem } from '../problem';
import { Recovery } from '../recovery';
import { askToClear } from '../staff';

const GOLD = 'trophy_gold_cup';
const MOOD_LINES = ['', 'NOW IT BLUFFS!', 'WATCH THE DARK!', 'IT WILL NOT SIT STILL!', '+15 SECONDS. GUARD THE GOLD!'];
/** A result cannot be skipped by a click meant for the last trophy. */
const RESULT_LOCK = 1.2;
const RESULT_SECONDS = 14;
const BOARD_ROWS = 7;
const TAG_SECONDS = 2.5;
const DARKEST = 0.72;
/** The speed the running clip was drawn for, in pixels a second. */
const RUN_CLIP_SPEED = 140;
const DEPTH = { cat: 10, trophy: 20, mark: 25, dark: 30, eyes: 31, falling: 40, extras: 45, effects: 50, hud: 60, text: 61, result: 70 };

const MOOD_CLIPS: CatClip[] = ['purr', 'doze_off', 'doze', 'wake', 'arrive', 'boss_rise'];
function catSheet(clip: string): string {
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
  private mode: 'nap' | 'round' | 'result' = 'nap';
  private modeTime = 0;
  private round = new Round(1);
  private cat!: Phaser.GameObjects.Sprite;
  private eyes!: Phaser.GameObjects.Sprite;
  private dark!: Phaser.GameObjects.Rectangle;
  private darkness = 0;
  private trophies: Phaser.GameObjects.Sprite[] = [];
  private marks: Phaser.GameObjects.Sprite[] = [];
  private readonly shelf = new Shelf(() => window.localStorage, today());
  private readonly recovery = new Recovery();
  /** Whose trophy stands in each place. */
  private entries: Entry[] = [];
  /** The name tag that visits the trophies while the cat naps. */
  private tag: { box: Phaser.GameObjects.Container; at: number } | null = null;
  private gold: { id: number; dropsBefore: number } | null = null;
  private savedFrom: number[] = [];
  private lastPhase: Trophy['phase'][] = [];
  private lastBeat = -1;
  private lastCatX = 0;
  private mouse!: Phaser.GameObjects.Sprite;
  private clock!: Phaser.GameObjects.Sprite;
  private timer!: Letters;
  private timerPanel!: Panel;
  private snore!: Phaser.GameObjects.Sprite;
  private score!: Letters;
  private times!: Letters;
  private moodName!: Letters;
  private streak!: Letters;
  private streakPanel!: Panel;
  private hud: Phaser.GameObjects.Components.Visible[] = [];
  private prompt: Phaser.GameObjects.Container | null = null;
  private result: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('play');
  }

  create() {
    this.cat = this.add.sprite(SLOTS[3]!, SHELF_Y, 'cat_moods').setDepth(DEPTH.cat);
    this.eyes = this.add.sprite(0, SHELF_Y, 'cat_moods_eyes').setDepth(DEPTH.eyes).setAlpha(0);
    this.dark = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x04121c).setOrigin(0).setDepth(DEPTH.dark).setAlpha(0);
    this.trophies = SLOTS.map((x) => this.add.sprite(x, TROPHY_Y, PLAIN_TROPHIES[0]!, 'still_0').setDepth(DEPTH.trophy));
    this.marks = SLOTS.map((x) => this.add.sprite(x, FLOOR_Y + 22, 'effects', 'landing_mark_0').setDepth(DEPTH.mark).setVisible(false));
    this.mouse = this.add.sprite(0, 0, 'toy_mouse', 'still_0').setDepth(DEPTH.extras).setVisible(false);
    this.clock = this.add.sprite(CLOCK_AT.x, CLOCK_AT.y, 'clock').setDepth(DEPTH.extras);

    this.snore = this.add.sprite(SLOTS[3]! + 34, SHELF_Y - 86, 'effects').setDepth(DEPTH.effects).play('effects/zzz');

    const scorePanel = this.panel(62, 22, 104, 24);
    this.score = this.letters(18, 22, '', 'ink').setOrigin(0, 0.5);
    this.times = this.letters(108, 22, '', 'ink').setOrigin(1, 0.5);
    const moodPanel = this.panel(WIDTH - 62, 22, 104, 24);
    this.moodName = this.letters(WIDTH - 62, 22, '', 'ink');
    this.streakPanel = this.panel(62, 46, 104, 22);
    this.streak = this.letters(62, 46, '', 'ink');
    this.timerPanel = this.panel(CLOCK_AT.x + 42, CLOCK_AT.y, 36, 24);
    this.timer = this.letters(CLOCK_AT.x + 42, CLOCK_AT.y, '', 'ink');
    this.hud = [scorePanel, this.timerPanel, this.score, this.times, moodPanel, this.moodName, this.streakPanel, this.streak, this.timer, this.clock];

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => this.safely(() => this.press(p.x, p.y)));
    this.input.keyboard?.on('keydown-C', (key: KeyboardEvent) => {
      if (key.shiftKey && this.mode === 'nap') askToClear(this.shelf.count, this.shelf.saving, () => { this.shelf.clear(); this.nap(); });
    });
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
    this.modeTime += seconds;
    if (this.mode === 'round') {
      this.show(this.round.step(seconds));
      if (this.mode === 'round') this.draw(seconds);
    } else if (this.mode === 'nap') this.moveTag();
    else if (this.modeTime >= RESULT_SECONDS) this.nap();
  }

  private press(x: number, y: number) {
    if (this.mode === 'nap') this.begin();
    else if (this.mode === 'round') this.show(this.round.click(x, y));
    else if (this.modeTime >= RESULT_LOCK) this.nap();
  }

  // ---- the three modes ----

  private nap() {
    this.mode = 'nap';
    this.modeTime = 0;
    this.result?.destroy();
    this.result = null;
    this.setDarkness(0);
    this.shelf.openDay(today());
    this.entries = this.shelf.pick(Math.random);
    this.gold = null;
    this.trophies.forEach((sprite, id) => {
      sprite.stop().setPosition(SLOTS[id]!, TROPHY_Y).setDepth(DEPTH.trophy);
      sprite.setTexture(this.sheetFor(id, 0), 'still_0');
    });
    this.marks.forEach((mark) => mark.setVisible(false));
    this.mouse.setVisible(false);
    this.hud.forEach((part) => part.setVisible(false));
    this.cat.anims.timeScale = 1;
    // Asleep, the cat lies in front of the shelf's middle trophy so its face shows.
    this.cat.setPosition(SLOTS[3]!, SHELF_Y).setDepth(DEPTH.trophy + 1).play('cat_moods/nap');
    this.snore.setVisible(true);
    this.clearTag();
    this.say("SAVE THE TROPHIES. DON'T TRUST THE CAT.", 'CLICK TO START');
  }

  private begin() {
    this.mode = 'round';
    this.modeTime = 0;
    this.round = new Round(Date.now());
    this.cat.setDepth(DEPTH.cat);
    this.snore.setVisible(false);
    this.clearTag();
    this.lastBeat = -1;
    this.lastCatX = this.round.state.cat.x;
    this.lastPhase = this.trophies.map(() => 'standing');
    this.savedFrom = this.trophies.map(() => TROPHY_Y);
    this.hud.forEach((part) => part.setVisible(true));
    this.say('CLICK ONLY WHEN ONE FALLS', undefined, 3.2);
    this.draw(0);
  }

  private finish() {
    this.mode = 'result';
    this.modeTime = 0;
    const { state } = this.round;
    for (const t of state.trophies) {
      const dropsHere = this.gold?.id === t.id ? this.gold.dropsBefore : t.drops;
      this.shelf.record(this.entries[t.id]!, t.saves, dropsHere);
    }
    const player: Entry = {
      name: makeName(this.shelf.names(), Math.random), award: awardFor(state), trophy: trophyFor(state.score, Math.random),
      score: state.score, survived: 0, drops: 0, sample: false,
    };
    this.shelf.add(player);
    // Nothing hangs in the air behind the result.
    this.trophies.forEach((sprite, id) => {
      sprite.stop().setTexture(this.sheetFor(id, 0), 'still_0').setPosition(SLOTS[id]!, TROPHY_Y).setDepth(DEPTH.trophy);
      this.marks[id]!.setVisible(false);
    });
    this.clearPrompt();
    this.setDarkness(0.6);
    this.eyes.setAlpha(0);
    this.hud.forEach((part) => part.setVisible(false));
    this.mouse.setVisible(false);
    this.cat.anims.timeScale = 1;
    this.cat.play('cat_moods/purr');

    this.result = this.add.container(0, 0, [...this.wonPanel(player), ...this.boardPanel(player)]).setDepth(DEPTH.result);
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
    const next = this.letters(middle, 214, 'CLICK FOR THE NEXT PLAYER', 'ink').setVisible(false);
    this.time.delayedCall(RESULT_LOCK * 1000, () => next.active && next.setVisible(true));
    return [
      this.panel(middle, 135, 252, 190),
      this.add.sprite(left + 26, 74, player.trophy).play(`${player.trophy}/saved`),
      this.letters(left + 60, 58, 'YOU WON THE TROPHY OF', 'ink').setOrigin(0, 0.5),
      this.letters(left + 60, 74, player.name.toUpperCase(), 'ink').setOrigin(0, 0.5),
      this.panel(middle, 108, 228, 24, 'blue'),
      this.letters(middle, 108, player.award.toUpperCase(), 'ink'),
      ...lines.flatMap(([label, value], i) => [
        this.letters(left, 134 + i * 14, label, 'ink').setOrigin(0, 0.5),
        this.letters(right, 134 + i * 14, value, 'ink').setOrigin(1, 0.5),
      ]),
      this.letters(middle, 196, 'IT IS ON THE SHELF NOW. GOOD LUCK!', 'ink'),
      next,
    ];
  }

  /** Today's best, with this player marked. A player below the list gets the last line. */
  private boardPanel(player: Entry): Phaser.GameObjects.GameObject[] {
    const rows = this.shelf.top(BOARD_ROWS);
    if (!rows.includes(player)) rows[rows.length - 1] = player;
    const [left, right, middle] = [292, 456, 374];
    return [
      this.panel(middle, 135, 184, 190),
      this.letters(middle, 54, "TODAY'S SHELF", 'ink'),
      ...rows.flatMap((entry, i) => {
        const y = 78 + i * 18;
        const parts: Phaser.GameObjects.GameObject[] = [
          this.letters(left, y, entry.sample ? '-' : String(this.shelf.rank(entry)), 'ink').setOrigin(0, 0.5),
          this.letters(left + 20, y, entry.name.toUpperCase(), 'ink').setOrigin(0, 0.5),
          this.letters(right, y, entry.score.toLocaleString('en-US'), 'ink').setOrigin(1, 0.5),
        ];
        if (entry === player) parts.unshift(this.panel(middle, y, 176, 20, 'blue'));
        return parts;
      }),
    ];
  }

  // ---- the name tags during the nap ----

  private moveTag() {
    const at = Math.floor(this.modeTime / TAG_SECONDS);
    if (this.tag?.at === at) return;
    this.clearTag();
    // The sleeping cat hides the middle trophy, so its tag is skipped.
    const id = [0, 4, 2, 6, 1, 5][at % 6]!;
    const entry = this.entries[id]!;
    const text = entry.name.toUpperCase();
    const story = `SAVED ${entry.survived}, DROPPED ${entry.drops}`;
    const width = Math.max(text.length, story.length) * 6 + 20;
    const x = Phaser.Math.Clamp(SLOTS[id]!, width / 2 + 6, WIDTH - width / 2 - 6);
    const box = this.add.container(Math.round(x), 98, [this.panel(0, 0, width, 34), this.letters(0, -7, text, 'ink'), this.letters(0, 5, story, 'ink')]);
    this.tag = { box: box.setDepth(DEPTH.hud), at };
  }

  private clearTag() {
    this.tag?.box.destroy();
    this.tag = null;
  }

  // ---- drawing the round ----

  private draw(seconds: number) {
    const { state } = this.round;
    this.drawCat(seconds);
    state.trophies.forEach((t) => this.drawTrophy(t));

    const { mouse, clock } = state;
    this.mouse.setVisible(!!mouse);
    if (mouse) this.mouse.setPosition(mouse.x, Math.round(mouse.y)).setFrame(tumbleFrame(mouse.time * 4));

    this.clock.setVisible(clock.phase !== 'gone').setPosition(clock.x, Math.round(clock.y));
    this.timerPanel.setVisible(clock.phase === 'ticking');
    this.timer.setVisible(clock.phase === 'ticking').setText(String(Math.ceil(state.left)));
    if (clock.phase === 'falling') this.clock.stop().setFrame(tumbleFrame(clock.time * 2));
    else this.clock.play(state.left <= 10 ? 'clock/ring' : 'clock/tick', true);

    this.score.setText(state.score.toLocaleString('en-US'));
    this.times.setText(`X${MOODS[state.mood]!.points}`);
    this.moodName.setText(MOODS[state.mood]!.name.toUpperCase());
    this.streakPanel.setVisible(state.streak > 2);
    this.streak.setText(state.streak > 2 ? `${state.streak} IN A ROW` : '');

    // The lights go down slowly and never flash.
    const lightsOut = state.mood === 2 ? state.time % 9 > 5.5 : state.mood > 2 && state.time % 13 > 10;
    this.setDarkness(Phaser.Math.Clamp(this.darkness + (lightsOut ? seconds : -seconds), 0, DARKEST));
  }

  private drawCat(seconds: number) {
    const { cat } = this.round.state;
    if (cat.beat !== this.lastBeat) {
      this.lastBeat = cat.beat;
      this.cat.play(`${catSheet(cat.clip)}/${cat.clip}`);
    }
    const running = cat.clip.startsWith('run_');
    const speed = seconds > 0 ? Math.abs(cat.x - this.lastCatX) / seconds : RUN_CLIP_SPEED;
    this.cat.anims.timeScale = running ? Phaser.Math.Clamp(speed / RUN_CLIP_SPEED, 0.5, 2.5) : 1;
    this.lastCatX = cat.x;
    this.cat.x = Math.round(cat.x);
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
      mark.setVisible(true).setFrame(`landing_mark_${Math.min(5, Math.floor(share * 6))}`);
      return;
    }
    mark.setVisible(false);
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
    if (this.gold?.id === id) return wornSheet(this, GOLD, dropsThisRound - this.gold.dropsBefore);
    const entry = this.entries[id]!;
    return wornSheet(this, entry.trophy, entry.drops + dropsThisRound);
  }

  private setDarkness(amount: number) {
    this.darkness = amount;
    this.dark.setAlpha(amount);
    this.eyes.setAlpha(this.mode === 'round' ? Math.min(1, amount * 2) : 0);
  }

  // ---- things that happen once ----

  private show(events: RoundEvent[]) {
    const { state } = this.round;
    for (const e of events) {
      if (e.kind === 'save') {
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
      } else if (e.kind === 'clockLanded') this.float(WIDTH / 2, HEIGHT - 40, 'THERE GOES YOUR CLOCK');
      else if (e.kind === 'mood') {
        const gold = state.trophies.find((t) => t.gold);
        if (gold && !this.gold) this.gold = { id: gold.id, dropsBefore: gold.drops };
        this.say(`${MOODS[e.mood]!.name.toUpperCase()}  X${MOODS[e.mood]!.points}`, MOOD_LINES[e.mood], 2);
      } else if (e.kind === 'end') return this.finish();
    }
  }

  private effect(clip: string, x: number, y: number, seconds?: number) {
    const sprite = this.add.sprite(Math.round(x), Math.round(y), 'effects').setDepth(DEPTH.effects).play(`effects/${clip}`);
    if (seconds) this.time.delayedCall(seconds * 1000, () => sprite.destroy());
    else sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
  }

  private float(x: number, y: number, text: string) {
    // A dark edge keeps the white letters readable over the windows.
    const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => this.letters(dx!, dy!, text, 'ink'));
    const label = this.add.container(Math.round(Phaser.Math.Clamp(x, 56, WIDTH - 56)), y, [...edge, this.letters(0, 0, text, 'white')]).setDepth(DEPTH.effects + 1);
    this.tweens.add({ targets: label, y: y - 18, duration: 800, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  private say(first: string, second?: string, seconds?: number) {
    this.clearPrompt();
    const parts: Phaser.GameObjects.GameObject[] = [this.panel(0, 0, 310, second ? 42 : 28), this.letters(0, second ? -7 : 0, first, 'ink')];
    if (second) parts.push(this.letters(0, 8, second, 'ink'));
    const prompt = this.add.container(WIDTH / 2, 226, parts).setDepth(DEPTH.hud);
    this.prompt = prompt;
    if (seconds) this.time.delayedCall(seconds * 1000, () => this.prompt === prompt && this.clearPrompt());
  }

  private clearPrompt() {
    this.prompt?.destroy();
    this.prompt = null;
  }

  private panel(x: number, y: number, width: number, height: number, colour: 'white' | 'blue' | 'dark' = 'white'): Panel {
    return this.add.nineslice(x, y, 'panels', `${colour}_0`, width, height).setDepth(DEPTH.hud);
  }

  private letters(x: number, y: number, text: string, colour: 'ink' | 'white'): Letters {
    return this.add.bitmapText(x, y, `letters_${colour}`, text).setLetterSpacing(-2).setOrigin(0.5).setDepth(DEPTH.text);
  }
}
