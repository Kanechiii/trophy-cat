import * as Phaser from 'phaser';
import { createClips, createLetters, loadSprites, type SheetIndex } from '../art/sprites';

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
    const index = this.cache.json.get('sheets') as SheetIndex;
    loadSprites(this, FOLDER, index);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      createClips(this, index);
      createLetters(this, Phaser);
      this.scene.start('room');
    });
    this.load.start();
  }
}
