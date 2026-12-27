import * as Phaser from 'phaser';
import { createClips, createLetters, loadSprites, type SheetIndex } from '../art/sprites';
import { addPackedArt, packedArt } from '../art/packed';
import { LANDING_ART } from '../art/landing';
import { isCrowdScreen } from '../game/crowd';
import { showProblem } from '../problem';
import type { LandingScene } from './LandingScene';

const FOLDER = 'assets/sprites';
/** Nothing arrived for this long, so something is stuck. */
const STUCK_SECONDS = 20;

/** Loads the landing page first and shows it, then everything else behind it. */
export class LoadScene extends Phaser.Scene {
  private stuck: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super('load');
  }

  preload() {
    // Tells the script in index.html that the game runs and can speak for itself.
    document.documentElement.dataset.started = '';
    this.waitForMore();
    this.load.on(Phaser.Loader.Events.PROGRESS, () => this.waitForMore());
    this.events.once('shutdown', () => clearTimeout(this.stuck));
    if (!packedArt()) this.load.json('sheets', `${FOLDER}/sheets.json`);
  }

  create() {
    const pack = packedArt();
    if (pack) {
      addPackedArt(this, pack)
        .then(() => {
          this.prepare(pack.index);
          if (!isCrowdScreen(window.location.search)) this.scene.launch('landing');
          this.scene.start('room');
        })
        .catch((error) => this.fail([String(error)]));
      return;
    }
    const index = this.cache.json.get('sheets') as SheetIndex | undefined;
    if (!index?.sheets) return this.fail(['sheets.json']);
    const rest = {
      sheets: index.sheets.filter((name) => !LANDING_ART.sheets.includes(name)),
      pictures: index.pictures.filter((name) => !LANDING_ART.pictures.includes(name)),
    };
    if (isCrowdScreen(window.location.search)) return this.fetch(index, () => this.scene.start('room'));
    this.fetch(LANDING_ART, () => {
      this.scene.launch('landing');
      const landing = this.scene.get<LandingScene>('landing');
      this.load.on(Phaser.Loader.Events.PROGRESS, (share: number) => landing.showLoading(share));
      this.fetch(rest, () => this.scene.start('room'));
    });
  }

  /** Loads these, checks that every one arrived, and gets them ready to use. */
  private fetch(art: SheetIndex, then: () => void) {
    const failed: string[] = [];
    const note = (file: Phaser.Loader.File) => failed.push(file.key);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, note);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, note);
      const missing = [...art.sheets, ...art.pictures].filter((name) => !this.textures.exists(name));
      if (failed.length || missing.length) return this.fail([...failed, ...missing]);
      try {
        this.prepare(art);
        then();
      } catch (error) {
        this.fail([String(error)]);
      }
    });
    loadSprites(this, FOLDER, art);
    this.load.start();
  }

  private prepare(art: SheetIndex) {
    createClips(this, art);
    createLetters(this, Phaser);
  }

  /** A connection that hangs gives no error, so the clock has to notice. */
  private waitForMore() {
    clearTimeout(this.stuck);
    this.stuck = setTimeout(() => this.fail(['nothing arrives any more']), STUCK_SECONDS * 1000);
  }

  private fail(files: string[]) {
    clearTimeout(this.stuck);
    console.error('Art that did not load:', [...new Set(files)].join(', '));
    showProblem('The cat is hiding. Some of the art did not load.');
  }
}
