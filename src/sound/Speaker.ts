import type { Cue } from './director';
import { RATE, SOUNDS, makeSound, type SoundName } from './effects';
import { SONG_STEPS, STEPS_IN_BAR, notesAt, stepSeconds, type Instrument, type Level, type Note } from './song';
import { gainFor, type VolumeName, type Volumes } from './volume';

/** Music notes are booked this far ahead, so a slow frame never makes the tune stumble. */
const AHEAD = 0.25;
const MOST_AT_ONCE = 28;
/** Two of the same sound closer than this just sound louder, not better. */
const CLOSEST = 0.025;
/** A cue that waits longer than this for the browser to allow sound is too late to play. */
const LATEST = 1;
/** How loud the audience stays while a trophy, the cat or a click makes a sound. */
const CROWD_BACK = 0.4;

const MIX: Record<Instrument, number> = { lead: 0.15, harmony: 0.09, sparkle: 0.1, bass: 0.3, kick: 0.42, snare: 0.2, hat: 0.075 };
const DUTY = { lead: 0.25, harmony: 0.5, sparkle: 0.125 } as const;

/** After a failure, a click brings the sound back, but not sooner than this many milliseconds. */
const TRY_AGAIN = 10_000;

/** Plays the effects and the music. Any failure turns sound off for a while and leaves the game running. */
export class Speaker {
  broken = false;
  private brokenAt = 0;
  /** The last step before the loudspeakers, so a test can measure what players hear. */
  output: AudioNode | null = null;
  private context: AudioContext | null = null;
  private gains: Record<VolumeName, GainNode> | null = null;
  private duck!: GainNode;
  /** The audience has its own way in, so it can step back for the game and stop at once. */
  private crowd!: GainNode;
  private crowdSources = new Set<AudioBufferSourceNode>();
  private waves!: Record<keyof typeof DUTY, PeriodicWave>;
  private hiss!: AudioBuffer;
  private readonly made = new Map<string, Float32Array>();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly takes = new Map<SoundName, number>();
  private readonly lastPlayed = new Map<SoundName, number>();
  private playing = 0;
  private unlockedAt = -Infinity;
  private level: Level = 'nap';
  private nextLevel: Level = 'nap';
  private step = 0;
  private nextNote = 0;
  private musicTimer: ReturnType<typeof setInterval> | undefined;
  private makeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(readonly volumes: Volumes, private readonly open: () => AudioContext = () => new AudioContext({ latencyHint: 'interactive' })) {}

  /** Makes the sounds one at a time between frames, so none has to be made during play. */
  prepare() {
    const waiting = (Object.keys(SOUNDS) as SoundName[]).flatMap((name) => Array.from({ length: SOUNDS[name].takes }, (_, take) => [name, take] as const));
    const next = () => {
      const one = waiting.shift();
      if (!one || this.broken) return;
      this.safely(() => this.samples(...one));
      this.makeTimer = setTimeout(next, 8);
    };
    next();
  }

  /** Browsers allow sound only after a click, so call this from every click. */
  unlock() {
    if (this.broken && performance.now() - this.brokenAt >= TRY_AGAIN) this.broken = false;
    this.safely(() => {
      // The browser can close it by itself, for example when the sound device goes away.
      if (this.context?.state === 'closed') this.close();
      if (!this.context) this.connect(this.open());
      if (this.context!.state === 'running') return;
      this.unlockedAt = performance.now();
      this.context!.resume().catch(() => {});
    });
  }

  /** Stops while the page is hidden, and picks up again when it is back. */
  setHidden(hidden: boolean) {
    this.safely(() => {
      if (!this.context) return;
      (hidden ? this.context.suspend() : this.context.resume()).catch(() => {});
    });
  }

  setVolume(name: VolumeName, level: number) {
    this.volumes.set(name, level);
    this.safely(() => this.gains?.[name].gain.setTargetAtTime(gainFor(this.volumes.now[name]), this.context!.currentTime, 0.015));
  }

  /** The music changes at its next bar. Going to or from the nap restarts it, after an optional rest. */
  setLevel(level: Level, rest = 0) {
    if (level === this.nextLevel && !rest) return;
    const restart = (level === 'nap') !== (this.nextLevel === 'nap');
    this.nextLevel = level;
    if (!restart) return;
    this.level = level;
    this.step = 0;
    this.nextNote = (this.context?.currentTime ?? 0) + rest;
  }

  play(cues: readonly Cue[]) {
    if (!cues.length) return;
    this.safely(() => {
      const { context } = this;
      if (!context || !this.gains) return;
      if (context.state !== 'running' && performance.now() - this.unlockedAt > LATEST * 1000) return;
      for (const cue of cues) this.playOne(context, this.gains.effects, cue);
      if (this.crowdSources.size) {
        // The game always comes first.
        this.crowd.gain.setTargetAtTime(CROWD_BACK, context.currentTime, 0.02);
        this.crowd.gain.setTargetAtTime(1, context.currentTime + 0.35, 0.2);
      }
    });
  }

  /** A cheer from the audience. A new one takes over from the one before. */
  cheer(cue: Cue) {
    this.stopCrowd();
    this.safely(() => {
      const { context } = this;
      if (!context || (context.state !== 'running' && performance.now() - this.unlockedAt > LATEST * 1000)) return;
      const source = this.playOne(context, this.crowd, cue);
      if (!source) return;
      this.crowdSources.add(source);
      source.addEventListener('ended', () => this.crowdSources.delete(source));
    });
  }

  /** Fades the audience out within a tenth of a second. */
  stopCrowd() {
    this.safely(() => {
      const { context } = this;
      if (!context || !this.crowdSources.size) return;
      const now = context.currentTime;
      const old = this.crowd;
      old.gain.cancelScheduledValues(now);
      old.gain.setTargetAtTime(0, now, 0.02);
      for (const source of this.crowdSources) source.stop(now + 0.1);
      this.crowdSources.clear();
      this.crowd = new GainNode(context);
      this.crowd.connect(this.gains!.effects);
      setTimeout(() => old.disconnect(), 300);
    });
  }

  close() {
    clearInterval(this.musicTimer);
    clearTimeout(this.makeTimer);
    this.context?.close().catch(() => {});
    this.context = null;
    this.gains = null;
    this.crowdSources.clear();
    this.playing = 0;
    // A new one counts its time from zero, so the old times would keep every sound quiet.
    this.lastPlayed.clear();
  }

  private safely(work: () => void) {
    if (this.broken) return;
    try {
      work();
    } catch (error) {
      this.broken = true;
      this.brokenAt = performance.now();
      this.close();
      console.warn('Sound is off, the game goes on:', error);
    }
  }

  private connect(context: AudioContext) {
    if (!context) throw new Error('no audio in this browser');
    this.context = context;
    // Effects and music each have a volume, then share the master. The limiter only catches rare pile-ups.
    const limiter = new DynamicsCompressorNode(context, { threshold: -8, knee: 6, ratio: 20, attack: 0.002, release: 0.12 });
    // Loud enough for a noisy hall. The trim undoes the lift that browsers add after a limiter.
    const lift = new GainNode(context, { gain: 1.7 });
    const trim = new GainNode(context, { gain: 0.8 });
    lift.connect(limiter).connect(trim).connect(context.destination);
    this.output = trim;
    const { now } = this.volumes;
    const master = new GainNode(context, { gain: gainFor(now.master) });
    const music = new GainNode(context, { gain: gainFor(now.music) });
    const effects = new GainNode(context, { gain: gainFor(now.effects) });
    this.duck = new GainNode(context);
    this.duck.connect(music).connect(master);
    effects.connect(master);
    this.crowd = new GainNode(context);
    this.crowd.connect(effects);
    master.connect(lift);
    this.gains = { master, music, effects };

    const wave = (duty: number) => {
      const real = Float32Array.from({ length: 24 }, (_, k) => (k ? (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty) : 0));
      return context.createPeriodicWave(real, new Float32Array(24), { disableNormalization: true });
    };
    this.waves = { lead: wave(DUTY.lead), harmony: wave(DUTY.harmony), sparkle: wave(DUTY.sparkle) };
    // Old consoles made drums from held random numbers. Holding each for a few samples gives that crunch.
    this.hiss = context.createBuffer(1, RATE / 2, RATE);
    const samples = this.hiss.getChannelData(0);
    for (let i = 0, held = 0; i < samples.length; i++) {
      if (i % 3 === 0) held = Math.random() < 0.5 ? -1 : 1;
      samples[i] = held;
    }
    this.nextNote = context.currentTime + 0.05;
    this.musicTimer = setInterval(() => this.safely(() => this.bookMusic(context)), 60);
  }

  private samples(name: SoundName, take: number) {
    const key = `${name}/${take}`;
    let samples = this.made.get(key);
    if (!samples) this.made.set(key, (samples = makeSound(name, take)));
    return samples;
  }

  private playOne(context: AudioContext, out: AudioNode, { sound, volume = 1, rate = 1, pan = 0, delay = 0 }: Cue) {
    const now = context.currentTime;
    if (this.playing >= MOST_AT_ONCE || now + delay - (this.lastPlayed.get(sound) ?? -1) < CLOSEST) return null;
    this.lastPlayed.set(sound, now + delay);
    const take = ((this.takes.get(sound) ?? -1) + 1) % SOUNDS[sound].takes;
    this.takes.set(sound, take);

    const key = `${sound}/${take}`;
    let buffer = this.buffers.get(key);
    if (!buffer) {
      const samples = this.samples(sound, take);
      buffer = context.createBuffer(1, samples.length, RATE);
      buffer.getChannelData(0).set(samples);
      this.buffers.set(key, buffer);
      this.made.delete(key);
    }
    // Tunes stay in key. Everything else shifts a little, so repeats sound alive.
    const inTune = sound === 'blip' || sound === 'rise' || sound === 'sting' || sound === 'finish';
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate * (inTune ? 1 : 0.97 + Math.random() * 0.06) });
    const size = new GainNode(context, { gain: volume });
    const side = new StereoPannerNode(context, { pan });
    source.connect(size).connect(side).connect(out);
    source.start(now + delay);
    this.playing++;
    source.onended = () => { this.playing = Math.max(0, this.playing - 1); side.disconnect(); };

    if (sound === 'rise' || sound === 'sting' || sound === 'finish') {
      // The music steps back so the big moments are clear.
      this.duck.gain.setTargetAtTime(0.35, now, 0.03);
      this.duck.gain.setTargetAtTime(1, now + 0.9, 0.25);
    }
    return source;
  }

  private bookMusic(context: AudioContext) {
    if (context.state !== 'running') return;
    if (this.nextNote < context.currentTime) this.nextNote = context.currentTime + 0.05;
    while (this.nextNote < context.currentTime + AHEAD) {
      if (this.step % STEPS_IN_BAR === 0) this.level = this.nextLevel;
      const seconds = stepSeconds(this.level);
      for (const note of notesAt(this.level, this.step)) this.playNote(context, note, this.nextNote, note.steps * seconds);
      this.step = (this.step + 1) % SONG_STEPS;
      this.nextNote += seconds;
    }
  }

  private playNote(context: AudioContext, { voice, midi, volume }: Note, at: number, seconds: number) {
    const loud = MIX[voice] * volume;
    const size = new GainNode(context, { gain: 0 });
    size.connect(this.duck);
    if (voice === 'snare' || voice === 'hat') {
      const fade = voice === 'hat' ? 0.035 : 0.13;
      const source = new AudioBufferSourceNode(context, { buffer: this.hiss, playbackRate: voice === 'hat' ? 1.9 : 0.8 });
      const filter = new BiquadFilterNode(context, { type: 'highpass', frequency: voice === 'hat' ? 7000 : 900 });
      source.connect(filter).connect(size);
      size.gain.setValueAtTime(loud, at);
      size.gain.exponentialRampToValueAtTime(0.0005, at + fade);
      source.start(at, Math.random() * 0.25);
      source.stop(at + fade);
      source.onended = () => size.disconnect();
      return;
    }
    const tone = new OscillatorNode(context, { type: 'triangle', frequency: 440 * 2 ** ((midi - 69) / 12) });
    tone.connect(size);
    let end = at + seconds * 0.92;
    if (voice === 'kick') {
      end = at + 0.13;
      tone.frequency.setValueAtTime(165, at);
      tone.frequency.exponentialRampToValueAtTime(45, at + 0.09);
      size.gain.setValueAtTime(loud, at);
      size.gain.linearRampToValueAtTime(0, end);
    } else {
      if (voice !== 'bass') tone.setPeriodicWave(this.waves[voice]);
      size.gain.setValueAtTime(0, at);
      size.gain.linearRampToValueAtTime(loud, at + 0.006);
      size.gain.linearRampToValueAtTime(loud * (voice === 'bass' ? 0.7 : 0.4), end - 0.02);
      size.gain.linearRampToValueAtTime(0, end);
    }
    tone.start(at);
    tone.stop(end + 0.01);
    tone.onended = () => size.disconnect();
  }
}
