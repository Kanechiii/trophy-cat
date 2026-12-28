import * as Phaser from 'phaser';
import { cloud9Logo, showsLogo } from '../art/cloud9';
import { layersAt, placeInAddress, type PlaceId } from '../art/places';
import type { SharpPicture } from '../art/sharp';
import { BOSS_MOOD, aftershock, sparks } from '../art/stages';
import { isCrowdScreen } from '../game/crowd';
import { HEIGHT, SHELF_Y, WIDTH, type View } from '../game/screen';
import { gameSound } from '../sound';
import type { Cheer } from '../sound/crowd';
import type { LandingScene } from './LandingScene';
import type { MenuScene } from './MenuScene';
import type { PlayScene } from './PlayScene';
import { followView } from './view';

/** In every wall picture the top rows can repeat upwards, and the floor downwards. */
const TOP = 20;
const FLOOR = 254;
const DEPTH = { back: 0, drift: 1, wall: 2, people: 3, strip: 3, rubble: 3.2, sparks: 3.4, top: 4, shelf: 5 };
/** The crowd's swaying, slower than its cheering. */
const CALM = 0.4;

/** One look takes this long to melt into the next. It never flashes. */
const BLEND_SECONDS = 0.6;

/** Everything that makes up the place in one mood. During a blend there are two of them. */
type Look = {
  parts: Phaser.GameObjects.GameObject[];
  drifters: { image: Phaser.GameObjects.Sprite; tile: number; x: number; speed: number }[];
  sliding: { strip: Phaser.GameObjects.TileSprite; speed: number }[];
  crowd: Phaser.GameObjects.Sprite[];
  /** The two teams in the arena. */
  teams: { sprite: Phaser.GameObjects.Sprite; pace: number }[];
  /** Parts that are there at once, instead of melting in. */
  sudden: Set<Phaser.GameObjects.GameObject>;
};

/** The place behind everything. It repeats sideways to fill any window. */
export class RoomScene extends Phaser.Scene {
  private place!: PlaceId;
  private view?: View;
  private mood = 0;
  private finale = false;
  /** The newest look is the last one. Older ones are melting away. */
  private looks: Look[] = [];
  /** Seconds left of the blend. */
  private blending = 0;
  /** Seconds left of what the audience and the teams do right now. */
  private cheering = 0;
  private reaction: Cheer['clip'] = 'cheer';
  private clock = 0;
  /** Made once, because the page outlives a restarted scene. */
  private logo?: SharpPicture;
  /** One function for good, so a restarted scene is not told twice. */
  private readonly whenCheered = (seconds: number, clip: Cheer['clip']) => this.cheer(seconds, clip);

  constructor() {
    super('room');
  }

  create() {
    this.view = undefined;
    this.logo ??= cloud9Logo();
    this.cheering = this.clock = 0;
    this.looks = [];
    this.mood = this.blending = 0;
    this.finale = false;
    this.place = placeInAddress(window.location.search);
    followView(this, (view) => {
      this.view = view;
      this.logo!.place(view);
      this.build();
    });
    gameSound.place(this.place);
    gameSound.onCheer(this.whenCheered);
    this.events.once('shutdown', () => {
      this.looks = [];
      this.logo!.show(false);
    });
    if (isCrowdScreen(window.location.search)) return void this.scene.launch('crowd');
    this.scene.launch('play');
    this.scene.launch('menu');
  }

  /** Changes the whole place at once. */
  show(place: PlaceId) {
    if (place === this.place && !this.mood && !this.blending) return;
    this.place = place;
    this.mood = 0;
    this.finale = false;
    this.cheering = 0;
    gameSound.place(place);
    this.build();
  }

  /** The same place gets tougher with the cat. The old look stays until the new one covers it. */
  toughen(mood: number, finale = false) {
    if (mood === this.mood && finale === this.finale) return;
    const shakes = finale && !this.finale;
    this.mood = mood;
    this.finale = finale;
    this.build(true, shakes);
  }

  /** The audience and the teams jump or gasp for this long. 0 settles them at once. Places without them ignore it. */
  cheer(seconds: number, clip: Cheer['clip']) {
    this.cheering = seconds;
    this.reaction = clip;
    this.moveCrowd();
  }

  private moveCrowd() {
    const waiting = this.finale ? 'finale' : this.mood >= BOSS_MOOD - 1 ? 'tense' : null;
    const clip = this.cheering > 0 ? this.reaction : waiting;
    for (const look of this.looks) {
      for (const fans of look.crowd) {
        fans.anims.timeScale = clip ? 1 : CALM;
        fans.play(`${fans.texture.key}/${clip ?? 'calm'}`, true);
      }
      for (const { sprite, pace } of look.teams) {
        sprite.anims.timeScale = clip ? 1 : pace;
        sprite.play(`${sprite.texture.key}/${clip ?? 'play'}`, true);
      }
    }
  }

  private build(blend = false, shakes = false) {
    const view = this.view!;
    const place = layersAt(this.place, this.mood, this.finale);
    // Moods can follow each other faster than a blend, so never keep more than one old look.
    this.forget(blend ? 1 : 0);
    this.blending = blend ? BLEND_SECONDS : 0;
    const look: Look = { parts: [], drifters: [], sliding: [], crowd: [], teams: [], sudden: new Set() };
    this.looks.push(look);
    const keep = <T extends Phaser.GameObjects.GameObject>(part: T): T => {
      look.parts.push(part);
      return part;
    };
    const [from, to] = [Math.floor(view.left / WIDTH), Math.ceil(view.right / WIDTH) - 1];
    const start = from * WIDTH;
    const width = (to - from + 1) * WIDTH;
    const loop = (x: number, y: number, sheet: string, clip: string, pace: number) => {
      const sprite = keep(this.add.sprite(x, y, sheet));
      sprite.anims.timeScale = pace;
      sprite.setTint(place.tint ?? 0xffffff);
      return sprite.play(`${sheet}/${clip}`);
    };

    // Pictures are drawn by their whole frame, because Phaser would otherwise pick one of the strips cut from them.
    for (const { name, speed } of place.back) {
      const strip = keep(this.add.tileSprite(start, 0, width, HEIGHT, name, '__BASE').setOrigin(0).setDepth(DEPTH.back));
      if (speed) look.sliding.push({ strip, speed });
    }
    // One more on each side, so nothing appears or vanishes at the window's edge.
    for (let tile = from - 1; tile <= to + 1; tile++) {
      for (const d of place.drifters) {
        look.drifters.push({ image: loop(0, d.y, d.sheet, d.clip, 0.6).setDepth(DEPTH.drift), tile, x: d.x, speed: d.speed });
      }
    }
    const side = place.side ?? place.wall;
    for (let tile = from; tile <= to; tile++) {
      const x = tile * WIDTH;
      if (place.crowd) look.crowd.push(keep(this.add.sprite(x, place.crowd.y, place.crowd.sheet).setDepth(DEPTH.drift).setTint(place.tint ?? 0xffffff)));
      keep(this.add.image(x, 0, tile ? side : place.wall, '__BASE').setOrigin(0).setDepth(DEPTH.wall));
      loop(x, place.top.y, place.top.sheet, place.top.clip, place.top.pace).setDepth(DEPTH.top);
    }
    if (place.people) look.teams.push({ sprite: loop(0, place.people.y, place.people.sheet, place.people.clip, place.people.pace).setDepth(DEPTH.people), pace: place.people.pace });
    if (this.finale) this.crumble(look, start, start + width, shakes);
    const air = sparks(this.place, this.mood, this.finale);
    for (let tile = from; air && tile <= to; tile++) {
      keep(this.add.sprite(tile * WIDTH + air.x, air.y, air.sheet).setOrigin(0).setDepth(air.behind ? DEPTH.drift : DEPTH.sparks)).play(`${air.sheet}/${air.clip}`);
    }
    keep(this.add.image(20, SHELF_Y - 1, place.shelf).setOrigin(0).setDepth(DEPTH.shelf));

    if (view.top < 0) {
      for (const [name, depth] of [[place.back[0]!.name, DEPTH.back], [side, DEPTH.strip]] as const) {
        keep(this.add.tileSprite(start, 0, width, -view.top, name, this.cut(name, 'above', 0, TOP)).setOrigin(0, 1).setDepth(depth));
      }
    }
    if (view.bottom > HEIGHT) {
      keep(this.add.tileSprite(start, HEIGHT, width, view.bottom - HEIGHT, side, this.cut(side, 'floor', FLOOR, HEIGHT - FLOOR)).setOrigin(0).setDepth(DEPTH.strip));
    }
    this.moveCrowd();
    this.drift();
    this.blend(0);
  }

  /** Stones burst out of the walls once and hide the change behind them. After that only dust falls. */
  private crumble(look: Look, from: number, to: number, shakes: boolean) {
    const { sheet, first, then, x, y, width, behind } = aftershock(this.place);
    for (let left = from + x; left < to; left += width) {
      const rubble = this.add.sprite(left, y, sheet).setOrigin(0).setDepth(behind ? DEPTH.drift : DEPTH.rubble);
      look.parts.push(rubble);
      if (!shakes) rubble.play(`${sheet}/${then}`);
      else {
        look.sudden.add(rubble);
        rubble.play(`${sheet}/${first}`).chain(`${sheet}/${then}`);
      }
    }
  }

  /** Clears away old looks until only this many are left. */
  private forget(keep: number) {
    while (this.looks.length > keep) for (const part of this.looks.shift()!.parts) part.destroy();
  }

  private blend(seconds: number) {
    if (!this.blending) return;
    this.blending = Math.max(0, this.blending - seconds);
    const alpha = 1 - this.blending / BLEND_SECONDS;
    const { parts, sudden } = this.looks.at(-1)!;
    for (const part of parts) if (!sudden.has(part)) (part as Phaser.GameObjects.Image).setAlpha(alpha);
    if (!this.blending) this.forget(1);
  }

  /** Nothing in the game may cover or dim the logo, so it goes away before anything could. */
  private showLogo() {
    const play = this.scene.get<PlayScene>('play');
    const menu = this.scene.get<MenuScene>('menu');
    this.logo!.show(showsLogo({
      place: this.place,
      result: play.showsResult,
      page: play.cuttingIn,
      menu: menu.isOpen || menu.isLeaving,
      landing: this.scene.get<LandingScene>('landing').isUp,
      fading: this.cameras.main.fadeEffect.isRunning,
      asking: !!document.querySelector('#staff, #problem'),
    }));
  }

  /** Names a strip of a picture, once. */
  private cut(name: string, strip: string, y: number, height: number): string {
    const picture = this.textures.get(name);
    if (!picture.has(strip)) picture.add(strip, 0, 0, y, WIDTH, height);
    return strip;
  }

  private drift() {
    for (const look of this.looks) {
      for (const d of look.drifters) d.image.x = Math.floor(d.tile * WIDTH + ((d.x + d.speed * this.clock) % WIDTH));
      for (const s of look.sliding) s.strip.tilePositionX = Math.floor(s.speed * this.clock) % WIDTH;
    }
  }

  override update(_time: number, delta: number) {
    const seconds = delta / 1000;
    this.clock += seconds;
    if (this.cheering > 0 && (this.cheering -= seconds) <= 0) this.moveCrowd();
    this.drift();
    this.blend(seconds);
    if (!isCrowdScreen(window.location.search)) this.showLogo();
  }
}
