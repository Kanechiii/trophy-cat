import { CLICK, judgeClick, settleFalse, type Falling } from './clicks';
import { DECOYS, decoyPath, nextDecoy, type DecoyKind } from './decoys';
import { CLOCKS, FINALE_AT, GOLDEN_BETWEEN, PACE, fallSecondsAt, heatAt, moodAt } from './pace';
import { EARLY_COST, EARLY_REST, GOLDEN, MOODS, savePoints } from './score';
import { CLOCK_AT, FLOOR_Y, HEIGHT, PUSH_REACH, SHELF_Y, SLOTS, TROPHY_Y } from './screen';
import { FINALE_OPENING, LENGTH, OPENING, makeRandom, nextTrick, planTrick, type Beat, type CatClip, type Cue, type Trick } from './tricks';

export const ROUND = {
  seconds: PACE.seconds,
  /** A slow frame moves the game by this much at most, so nothing falls while a tab is hidden. */
  longestStep: 0.05,
  backSeconds: 0.33,
  brokenSeconds: 1.3,
  mouseSeconds: 1.6,
  mouseRadius: 28,
  mousePoints: 150,
  clockSeconds: 1.5,
  clockRadius: 36,
  clockHiddenSeconds: 5,
} as const;

const BOSS = MOODS.length - 1;
/** The cat sits still this long before and after its next mood is announced, and looks again whether the air is clear. */
const PAUSE = 0.1;

export type Trophy = {
  /** Its slot on the shelf, 0 to 6. */
  id: number;
  x: number;
  y: number;
  phase: 'standing' | 'falling' | 'back' | 'broken';
  /** Seconds in this phase. */
  time: number;
  /** Seconds it still shakes on the shelf. It stands all the while, so a click is too early. Shaking says nothing about falling. */
  shake: number;
  /** Turn in radians while falling. Clockwise is positive. */
  angle: number;
  /** Only from its first glow until it is back on the shelf. */
  gold: boolean;
  /** Saves and drops in this round. */
  saves: number;
  drops: number;
};

export type RoundState = {
  time: number;
  left: number;
  /** Seconds won by catching clocks. */
  added: number;
  score: number;
  mood: number;
  /** How far this mood has warmed up, from 0 to 1. */
  heat: number;
  /** The last seconds, when the cat throws everything. */
  finale: boolean;
  streak: number;
  bestStreak: number;
  saved: number;
  dropped: number;
  falseClicks: number;
  /** Bluffs the cat finished, and those without an early click. */
  bluffs: number;
  bluffsResisted: number;
  /** Every click or key press meant to catch something, and those that did. */
  tries: number;
  hits: number;
  /** Seconds from each fall to its save. */
  reactions: number[];
  over: boolean;
  /** `beat` goes up each time a clip starts, so the same clip can be started again. */
  /** `hop` is how high above the shelf it is. */
  cat: { x: number; hop: number; clip: CatClip; time: number; beat: number };
  trophies: Trophy[];
  mouse: { x: number; y: number; time: number } | null;
  /** Breaks by itself if nobody touches it. A click on it costs points. */
  decoy: { kind: DecoyKind; x: number; y: number; time: number; /** Where it left the shelf. */ from: number } | null;
  /** `seconds` is what a catch adds. */
  clock: { phase: 'ticking' | 'falling' | 'gone'; x: number; y: number; time: number; seconds: number };
};

export type RoundEvent =
  | { kind: 'trick'; trick: Trick }
  | { kind: 'fall'; id: number }
  | { kind: 'shake'; id: number }
  /** One paw hits the desk. `hard` is the second one, which drops trophies. */
  | { kind: 'stomp'; hard: boolean }
  | { kind: 'save'; id: number; points: number; x: number; y: number; close: boolean; gold: boolean }
  | { kind: 'drop'; id: number }
  | { kind: 'false'; id: number; cost: number }
  | { kind: 'golden'; id: number }
  | { kind: 'bluff' }
  | { kind: 'mood'; mood: number }
  | { kind: 'finale' }
  | { kind: 'mouse' }
  | { kind: 'clockFell' }
  | { kind: 'clockLanded' }
  | { kind: 'bonus'; points: number; x: number; y: number }
  | { kind: 'time'; seconds: number; x: number; y: number }
  | { kind: 'decoy'; what: DecoyKind; x: number }
  | { kind: 'decoyHit'; what: DecoyKind; cost: number; x: number; y: number }
  | { kind: 'decoyLanded'; what: DecoyKind; x: number }
  | { kind: 'end' };

const ON_THE_WALL = (): RoundState['clock'] => ({ phase: 'ticking', ...CLOCK_AT, time: 0, seconds: 0 });

/** Above everything that can be clicked. */
const NOWHERE = -1000;

type Fall = { seconds: number; turn: 1 | -1; trail: Falling['trail'] };

/** Falls slowly at first, then faster. `share` runs from 0 to 1. */
const dropCurve = (share: number) => share ** 1.8;

/** One player's round. It knows nothing about drawing: give it time and clicks, and draw its state. */
export class Round {
  readonly state: RoundState;
  private readonly random: () => number;
  private readonly falls = new Map<number, Fall>();
  private held: { id: number; seconds: number }[] = [];
  private beats: Beat[] = [];
  private beatFrom: number;
  private cuesDone = 0;
  private lastTrick: Trick | null = null;
  private falseInTrick = false;
  private paidAt = -Infinity;
  private tricks = 0;
  private bossMustRise = false;
  private moodSince = 0;
  /** Tricks a new mood opens with. */
  private opening: Trick[] = [];
  private length: number = ROUND.seconds;
  /** How many clocks have come down. */
  private clocks = 0;
  /** Every decoy so far, the last one at the end. */
  private decoys: DecoyKind[] = [];
  /** When the golden trophy is due, or null once it has come. */
  private goldenAt: number | null;

  /** `mood` is only for the demo. A player always starts with a Curious cat. */
  constructor(seed: number, mood = 0) {
    this.random = makeRandom(seed);
    const [from, to] = GOLDEN_BETWEEN;
    this.goldenAt = from + this.random() * (to - from);
    const x = SLOTS[3]!;
    this.beatFrom = x;
    this.beats = [{ clip: 'wake', seconds: 0.7 }];
    this.state = {
      time: 0, left: ROUND.seconds, added: 0, score: 0, mood, heat: 0, finale: false, streak: 0, bestStreak: 0,
      saved: 0, dropped: 0, falseClicks: 0, bluffs: 0, bluffsResisted: 0, tries: 0, hits: 0, reactions: [], over: false,
      cat: { x, hop: 0, clip: 'wake', time: 0, beat: 0 },
      trophies: SLOTS.map((slotX, id) => ({ id, x: slotX, y: TROPHY_Y, phase: 'standing', time: 0, shake: 0, angle: 0, gold: false, saves: 0, drops: 0 })),
      mouse: null,
      decoy: null,
      clock: ON_THE_WALL(),
    };
  }

  step(seconds: number): RoundEvent[] {
    const s = this.state;
    if (s.over || !(seconds > 0)) return [];
    const events: RoundEvent[] = [];
    const dt = Math.min(seconds, ROUND.longestStep, this.length - s.time);
    s.time += dt;
    s.left = Math.max(0, this.length - s.time);

    this.warmUp();
    this.moveTrophies(dt, events);
    this.moveExtras(dt, events);
    this.moveCat(dt, events);
    this.settleHeldClicks(dt, events);

    if (s.left < 1e-9) {
      s.left = 0;
      s.over = true;
      events.push({ kind: 'end' });
    }
    return events;
  }

  click(x: number, y: number): RoundEvent[] {
    const s = this.state;
    if (s.over || !Number.isFinite(x) || !Number.isFinite(y)) return [];
    s.tries++;
    const events: RoundEvent[] = [];
    const falling = [...this.falls].map(([id, { trail }]) => ({ id, trail }));
    const result = judgeClick(x, y, falling, s.trophies.filter((t) => t.phase === 'standing'));

    if (result.kind === 'save') this.save(s.trophies[result.id]!, events);
    else if (s.mouse && Math.hypot(x - s.mouse.x, y - s.mouse.y) <= ROUND.mouseRadius) {
      const { x: atX, y: atY } = s.mouse;
      s.mouse = null;
      const points = ROUND.mousePoints * MOODS[s.mood]!.points;
      events.push({ kind: 'bonus', points, x: atX, y: atY });
      s.score += points;
    } else if (s.clock.phase === 'falling' && Math.hypot(x - s.clock.x, y - s.clock.y) <= ROUND.clockRadius) {
      const { seconds: won, x: atX, y: atY } = s.clock;
      s.clock = ON_THE_WALL();
      s.added += won;
      this.length += won;
      s.left += won;
      events.push({ kind: 'time', seconds: won, x: atX, y: atY });
    } else if (s.decoy && Math.hypot(x - s.decoy.x, y - s.decoy.y) <= DECOYS[s.decoy.kind].radius) {
      const { kind: what, x: atX, y: atY } = s.decoy;
      s.decoy = null;
      const cost = DECOYS[what].cost * MOODS[s.mood]!.points;
      s.score -= cost;
      events.push({ kind: 'decoyHit', what, cost, x: atX, y: atY });
    } else if (result.kind === 'maybeFalse' && !this.held.some((h) => h.id === result.id)) {
      this.held.push({ id: result.id, seconds: 0 });
    }
    if (events.some(({ kind }) => kind === 'save' || kind === 'bonus' || kind === 'time')) s.hits++;
    return events;
  }

  /**
   * The arrow keys' click at a place on the shelf. It also reaches a falling trophy one place away, because the keys
   * go place by place while a mouse goes straight there. A trophy that stands there can be a false click.
   */
  grab(slot: number): RoundEvent[] {
    const s = this.state;
    const here = s.trophies[slot];
    if (!here) return [];
    const near = s.trophies.filter((t) => t.phase === 'falling' && Math.abs(t.id - slot) <= 1);
    // The one right here first, then the one closest to the floor.
    const target = near.find((t) => t === here) ?? near.sort((a, b) => b.y - a.y)[0];
    if (target) return this.click(target.x, target.y);
    const inFront = (x: number) => Math.abs(x - here.x) <= PUSH_REACH / 2;
    if (s.mouse && inFront(s.mouse.x)) return this.click(s.mouse.x, s.mouse.y);
    // It hangs in the middle, so it gets the same reach as a trophy.
    if (s.clock.phase === 'falling' && Math.abs(s.clock.x - here.x) <= PUSH_REACH + 1) return this.click(s.clock.x, s.clock.y);
    if (s.decoy && inFront(s.decoy.x)) return this.click(s.decoy.x, s.decoy.y);
    // Nothing is there to catch, which still is a try.
    return this.click(here.x, here.phase === 'standing' ? here.y : NOWHERE);
  }

  private save(trophy: Trophy, events: RoundEvent[]) {
    const s = this.state;
    const fallShare = trophy.time / this.falls.get(trophy.id)!.seconds;
    const points = savePoints({ fallShare, streak: s.streak, mood: s.mood, gold: trophy.gold }) + (trophy.gold ? GOLDEN.bonus : 0);
    events.push({ kind: 'save', id: trophy.id, points, x: trophy.x, y: trophy.y, close: fallShare > 0.8, gold: trophy.gold });
    s.reactions.push(trophy.time);
    s.saved++;
    s.streak++;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    // The golden one only takes the place of a player's trophy for a moment.
    if (!trophy.gold) trophy.saves++;
    trophy.phase = 'back';
    trophy.time = 0;
    trophy.angle = 0;
    this.falls.delete(trophy.id);
    s.score += points;
  }

  /** Where the round is on its way from start to end. Seconds won put it back a little. */
  private get played() {
    return ROUND.seconds - this.state.left;
  }

  private warmUp() {
    const s = this.state;
    s.heat = heatAt(s.mood, this.moodSince, this.played);
  }

  /** Points bring the next mood sooner, and time brings it to everyone. One at a time, and the finale last. */
  private get due(): 'mood' | 'finale' | null {
    const s = this.state;
    if (moodAt(s.score, this.played) > s.mood) return 'mood';
    return !s.finale && this.played >= FINALE_AT ? 'finale' : null;
  }

  /** Nothing is in the air, on its way back, or waiting for a verdict. */
  private get calm() {
    const s = this.state;
    return !this.held.length && !s.mouse && !s.decoy && s.clock.phase !== 'falling' && s.trophies.every((t) => (t.phase === 'standing' && !t.shake) || t.phase === 'broken');
  }

  /** Only between two tricks and with nothing in the air, so the news never comes while something is about to drop. */
  private turnTougher(due: 'mood' | 'finale', events: RoundEvent[]) {
    const s = this.state;
    if (due === 'mood') this.enterMood(s.mood + 1, events);
    else {
      s.finale = true;
      this.opening = [...FINALE_OPENING];
      events.push({ kind: 'finale' });
    }
    this.warmUp();
  }

  private enterMood(mood: number, events: RoundEvent[]) {
    const s = this.state;
    s.mood = mood;
    this.moodSince = this.played;
    this.opening = [...OPENING[mood]!];
    events.push({ kind: 'mood', mood });
    if (mood < BOSS) return;
    this.bossMustRise = true;
  }

  private moveTrophies(dt: number, events: RoundEvent[]) {
    for (const t of this.state.trophies) {
      if (t.phase === 'standing') {
        t.shake = Math.max(0, t.shake - dt);
        continue;
      }
      t.time += dt;
      if (t.phase === 'falling') {
        const fall = this.falls.get(t.id)!;
        const share = t.time / fall.seconds;
        t.y = TROPHY_Y + dropCurve(Math.min(share, 1)) * (FLOOR_Y - TROPHY_Y);
        t.angle = fall.turn * share * 2.2;
        for (const point of fall.trail) point.age += dt;
        fall.trail = [{ x: t.x, y: t.y, age: 0 }, ...fall.trail.filter((p) => p.age <= CLICK.trailSeconds + 1e-9)];
        if (share >= 1) this.drop(t, events);
      } else if (t.phase === 'back' && t.time >= ROUND.backSeconds) this.stand(t);
      else if (t.phase === 'broken' && t.time >= ROUND.brokenSeconds) this.stand(t);
    }
  }

  private drop(t: Trophy, events: RoundEvent[]) {
    this.falls.delete(t.id);
    t.phase = 'broken';
    t.time = 0;
    t.angle = 0;
    if (!t.gold) t.drops++;
    this.state.dropped++;
    this.state.streak = 0;
    events.push({ kind: 'drop', id: t.id });
  }

  private stand(t: Trophy) {
    t.phase = 'standing';
    t.time = 0;
    t.y = TROPHY_Y;
    t.gold = false;
  }

  private moveExtras(dt: number, events: RoundEvent[]) {
    const s = this.state;
    if (s.mouse) {
      s.mouse.time += dt;
      const share = s.mouse.time / ROUND.mouseSeconds;
      s.mouse.y = SHELF_Y - 10 + dropCurve(Math.min(share, 1)) * (FLOOR_Y - SHELF_Y + 10);
      if (share >= 1) s.mouse = null;
    }
    if (s.decoy) {
      s.decoy.time += dt;
      const { kind: what, from } = s.decoy;
      const share = s.decoy.time / DECOYS[what].seconds;
      const { x, up, down } = decoyPath(what, share);
      s.decoy.x = from + x;
      s.decoy.y = SHELF_Y - 10 - up + down * (FLOOR_Y - SHELF_Y + 10);
      if (share >= 1) {
        events.push({ kind: 'decoyLanded', what, x: s.decoy.x });
        s.decoy = null;
      }
    }
    const { clock } = s;
    if (clock.phase === 'ticking') return;
    clock.time += dt;
    if (clock.phase === 'falling') {
      const share = clock.time / ROUND.clockSeconds;
      clock.y = CLOCK_AT.y + dropCurve(Math.min(share, 1)) * (HEIGHT - 26 - CLOCK_AT.y);
      if (share < 1) return;
      s.clock = { ...ON_THE_WALL(), phase: 'gone' };
      events.push({ kind: 'clockLanded' });
    } else if (clock.time >= ROUND.clockHiddenSeconds) s.clock = ON_THE_WALL();
  }

  private moveCat(dt: number, events: RoundEvent[]) {
    const { cat } = this.state;
    let rest = dt;
    for (;;) {
      const beat = this.beats[0]!;
      const used = Math.min(rest, beat.seconds - cat.time);
      cat.time += used;
      rest -= used;
      if (beat.to !== undefined) cat.x = this.beatFrom + (beat.to - this.beatFrom) * Math.min(1, cat.time / beat.seconds);
      cat.hop = beat.hop ? beat.hop * 4 * (cat.time / beat.seconds) * (1 - cat.time / beat.seconds) : 0;
      for (const cues = beat.cues ?? []; this.cuesDone < cues.length && cues[this.cuesDone]!.at <= cat.time + 1e-9; this.cuesDone++) {
        this.act(cues[this.cuesDone]!, events);
      }
      if (cat.time < beat.seconds - 1e-9) return;
      if (beat.to !== undefined) cat.x = beat.to;
      cat.hop = 0;
      this.beats.shift();
      if (!this.beats.length) this.startTrick(events);
      this.beatFrom = cat.x;
      this.cuesDone = 0;
      cat.clip = this.beats[0]!.clip;
      cat.time = 0;
      cat.beat++;
    }
  }

  private startTrick(events: RoundEvent[]) {
    const s = this.state;
    const { due } = this;
    if (due) {
      if (this.calm) this.turnTougher(due, events);
      this.beats = [{ clip: 'idle', seconds: PAUSE }];
      return;
    }
    const clock = CLOCKS[this.clocks];
    const clockDue = !!clock && this.played >= clock.at && s.clock.phase === 'ticking' && !s.finale;
    const goldenDue = !clockDue && this.goldenAt !== null && this.played >= this.goldenAt && !s.finale;
    const opening = clockDue ? 'clock' : goldenDue ? 'golden' : this.opening.shift();
    const trick = opening && (clockDue || goldenDue || opening !== this.lastTrick) ? opening : nextTrick(s.mood, this.lastTrick, this.random, s.finale);
    this.beats = planTrick(trick, { catX: s.cat.x, standing: s.trophies.map((t) => t.phase === 'standing'), mood: s.mood, first: this.tricks === 0, heat: s.heat, finale: s.finale }, this.random);
    if (this.bossMustRise) this.beats.unshift({ clip: 'boss_rise', seconds: LENGTH.boss_rise });
    this.bossMustRise = false;
    this.lastTrick = trick;
    this.falseInTrick = false;
    this.tricks++;
    events.push({ kind: 'trick', trick });
  }

  private act(cue: Cue, events: RoundEvent[]) {
    const s = this.state;
    if (cue.kind === 'fall') {
      const t = s.trophies[cue.slot]!;
      if (t.phase !== 'standing') return;
      t.phase = 'falling';
      t.time = 0;
      t.shake = 0;
      this.falls.set(t.id, { seconds: fallSecondsAt(s.mood, s.heat, s.streak, cue.together), turn: s.cat.x <= t.x ? 1 : -1, trail: [{ x: t.x, y: t.y, age: 0 }] });
      events.push({ kind: 'fall', id: t.id });
    } else if (cue.kind === 'shake') {
      const t = s.trophies[cue.slot]!;
      if (t.phase !== 'standing') return;
      t.shake = Math.max(t.shake, cue.seconds);
      events.push({ kind: 'shake', id: t.id });
    } else if (cue.kind === 'stomp') {
      events.push({ kind: 'stomp', hard: cue.hard });
    } else if (cue.kind === 'golden') {
      s.trophies[cue.slot]!.gold = true;
      this.goldenAt = null;
      events.push({ kind: 'golden', id: cue.slot });
    } else if (cue.kind === 'bluff') {
      s.bluffs++;
      if (this.falseInTrick || this.held.length) return;
      s.bluffsResisted++;
      events.push({ kind: 'bluff' });
    } else if (cue.kind === 'mouse') {
      if (s.mouse) return;
      s.mouse = { x: s.cat.x + (s.cat.x < SLOTS[3]! ? 20 : -20), y: SHELF_Y - 10, time: 0 };
      events.push({ kind: 'mouse' });
    } else if (cue.kind === 'decoy') {
      const what = nextDecoy(s.mood, this.decoys, this.random);
      if (s.decoy || !what) return;
      this.decoys.push(what);
      const x = s.cat.x + (s.cat.x < SLOTS[3]! ? 20 : -20);
      s.decoy = { kind: what, x, y: SHELF_Y - 10, time: 0, from: x };
      events.push({ kind: 'decoy', what, x });
    } else if (s.clock.phase === 'ticking' && !s.finale && CLOCKS[this.clocks]) {
      s.clock = { ...ON_THE_WALL(), phase: 'falling', seconds: CLOCKS[this.clocks++]!.seconds };
      events.push({ kind: 'clockFell' });
    }
  }

  private settleHeldClicks(dt: number, events: RoundEvent[]) {
    const s = this.state;
    this.held = this.held.filter((held) => {
      held.seconds += dt;
      const verdict = settleFalse(held.seconds, s.trophies[held.id]!.phase === 'falling');
      if (verdict === 'false') {
        s.streak = 0;
        s.falseClicks++;
        this.falseInTrick = true;
        const cost = s.time - this.paidAt < EARLY_REST ? 0 : EARLY_COST * MOODS[s.mood]!.points * (s.trophies[held.id]!.gold ? GOLDEN.early : 1);
        if (cost) this.paidAt = s.time;
        // The cat never calms down again, whatever the score.
        s.score -= cost;
        events.push({ kind: 'false', id: held.id, cost });
      }
      return verdict === 'wait';
    });
  }
}
