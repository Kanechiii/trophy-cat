import * as Phaser from 'phaser';
import { createClips, createLetters, loadSprites, type SheetIndex } from '../art/sprites';
import { addPackedArt, packedArt } from '../art/packed';
import { showProblem } from '../problem';

const FOLDER = 'assets/sprites';

/** Reads the list of sheets, loads them all, then opens the room. */
export class LoadScene extends Phaser.Scene {
  constructor() {
    super('load');
  }

  preload() {
    if (!packedArt()) this.load.json('sheets', `${FOLDER}/sheets.json`);
  }

  create() {
    const pack = packedArt();
    if (pack) {
      addPackedArt(this, pack).then(() => this.open(pack.index, [])).catch((error) => this.fail([String(error)]));
      return;
    }
    const index = this.cache.json.get('sheets') as SheetIndex | undefined;
    if (!index?.sheets) return this.fail(['sheets.json']);
    const failed: string[] = [];
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => failed.push(file.key));
    loadSprites(this, FOLDER, index);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => this.open(index, failed));
    this.load.start();
  }

  private open(index: SheetIndex, failed: string[]) {
    const missing = [...index.sheets, ...index.pictures].filter((name) => !this.textures.exists(name));
    if (failed.length || missing.length) return this.fail([...failed, ...missing]);
    createClips(this, index);
    createLetters(this, Phaser);
    this.scene.start('room');
  }

  private fail(files: string[]) {
    console.error('Art that did not load:', [...new Set(files)].join(', '));
    showProblem('The cat is hiding. Some of the art did not load.');
  }
}
