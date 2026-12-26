import * as Phaser from 'phaser';
import { createClips, createLetters, loadSprites, type SheetIndex } from '../art/sprites';
import { showProblem } from '../problem';

const FOLDER = 'assets/sprites';

/** Reads the list of sheets, loads them all, then opens the room. */
export class LoadScene extends Phaser.Scene {
  constructor() {
    super('load');
  }

  preload() {
    this.load.json('sheets', `${FOLDER}/sheets.json`);
  }

  create() {
    const index = this.cache.json.get('sheets') as SheetIndex | undefined;
    if (!index?.sheets) return this.fail(['sheets.json']);
    const failed: string[] = [];
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => failed.push(file.key));
    loadSprites(this, FOLDER, index);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      const missing = [...index.sheets, ...index.pictures].filter((name) => !this.textures.exists(name));
      if (failed.length || missing.length) return this.fail([...failed, ...missing]);
      createClips(this, index);
      createLetters(this, Phaser);
      this.scene.start('room');
    });
    this.load.start();
  }

  private fail(files: string[]) {
    console.error('Art that did not load:', [...new Set(files)].join(', '));
    showProblem('The cat is hiding. Some of the art did not load.');
  }
}
