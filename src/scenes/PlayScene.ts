import * as Phaser from 'phaser';
import { tumbleFrame, wornSheet } from '../art/sprites';
import { awardFor, typicalReaction } from '../game/award';
import { ROUND, Round, type RoundEvent, type Trophy } from '../game/round';
import { MOODS } from '../game/score';
import { CLOCK_AT, FLOOR_Y, HEIGHT, PUSH_REACH, SHELF_Y, SLOTS, TROPHY_Y, WIDTH } from '../game/screen';
import type { CatClip } from '../game/tricks';

const TROPHIES = ['trophy_silver_cup', 'trophy_star', 'trophy_yarn', 'trophy_fish', 'trophy_winged_paw', 'trophy_statue', 'trophy_grand_cup', 'trophy_cat_tree'];
const GOLD = 'trophy_gold_cup';
const MOOD_LINES = ['', 'NOW IT BLUFFS!', 'WATCH THE DARK!', 'IT WILL NOT SIT STILL!', '+15 SECONDS. GUARD THE GOLD!'];
/** A result cannot be skipped by a click meant for the last trophy. */
const RESULT_LOCK = 1.2;
const RESULT_SECONDS = 14;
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
  private names: string[] = [];
  /** Drops today for each kind of trophy, before this round. */
  private readonly dropsToday = new Map<string, number>();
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
    this.trophies = SLOTS.map((x) => this.add.sprite(x, TROPHY_Y, TROPHIES[0]!, 'still_0').setDepth(DEPTH.trophy));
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

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => this.press(p.x, p.y));
    this.nap();
  }

  override update(_time: number, delta: number) {
    // One very long frame must not skip the result screen or the nap either.
    const seconds = Math.min(delta / 1000, ROUND.longestStep);
    this.modeTime += seconds;
    if (this.mode === 'round') {
      this.show(this.round.step(seconds));
      if (this.mode === 'round') this.draw(seconds);
    } else if (this.mode === 'result' && this.modeTime >= RESULT_SECONDS) this.nap();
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
    this.names = Phaser.Utils.Array.Shuffle([...TROPHIES]).slice(0, SLOTS.length);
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
    this.say("SAVE THE TROPHIES. DON'T TRUST THE CAT.", 'CLICK TO START');
  }

  private begin() {
    this.mode = 'round';
    this.modeTime = 0;
    this.round = new Round(Date.now());
    this.cat.setDepth(DEPTH.cat);
    this.snore.setVisible(false);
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
      const name = this.names[t.id]!;
      this.dropsToday.set(name, (this.dropsToday.get(name) ?? 0) + dropsHere);
    }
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

    const reaction = typicalReaction(state.reactions);
    const lines: [string, string][] = [
      ['POINTS', state.score.toLocaleString('en-US')],
      ['TROPHIES SAVED', String(state.saved)],
      ['BLUFFS RESISTED', String(state.bluffsResisted)],
      ['TYPICAL REACTION', reaction === null ? 'NONE' : `${Math.round(reaction * 1000)} MS`],
    ];
    const left = WIDTH / 2 - 124;
    const right = WIDTH / 2 + 124;
    const next = this.letters(WIDTH / 2, 194, 'CLICK FOR THE NEXT PLAYER', 'ink').setVisible(false);
    this.time.delayedCall(RESULT_LOCK * 1000, () => next.active && next.setVisible(true));
    this.result = this.add.container(0, 0, [
      this.panel(WIDTH / 2, 130, 280, 156),
      this.letters(WIDTH / 2, 68, 'YOU WON', 'ink'),
      this.panel(WIDTH / 2, 88, 220, 24, 'blue'),
      this.letters(WIDTH / 2, 88, awardFor(state).toUpperCase(), 'ink'),
      ...lines.flatMap(([label, value], i) => [
        this.letters(left, 114 + i * 17, label, 'ink').setOrigin(0, 0.5),
        this.letters(right, 114 + i * 17, value, 'ink').setOrigin(1, 0.5),
      ]),
      next,
    ]).setDepth(DEPTH.result);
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
    const name = this.names[id]!;
    return wornSheet(this, name, (this.dropsToday.get(name) ?? 0) + dropsThisRound);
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
