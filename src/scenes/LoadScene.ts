import * as Phaser from 'phaser';
import { fetchPatiently } from '../art/fetch';
import { addPackedArt, packedArt, unpack, type ArtPack, type Pack } from '../art/packed';
import { createClips, createLetters } from '../art/sprites';
import { isCrowdScreen } from '../game/crowd';
import { loadingScreen } from '../loading';
import { showProblem } from '../problem';

/** What each part is worth on the loading line. The rest is for the landing page, which gets the graphics ready. */
const SHARE = { files: 0.8, art: 0.15 };

/** Loads all art behind the loading screen, then starts the game. */
export class LoadScene extends Phaser.Scene {
  constructor() {
    super('load');
  }

  create() {
    // Tells the script in index.html that the game runs and can speak for itself.
    document.documentElement.dataset.started = '';
    this.begin().catch((error) => {
      console.error('Art that did not load:', error instanceof Error ? error.message : error);
      showProblem('The cat is hiding. Some of the art did not load.');
    });
  }

  private async begin() {
    const pack = packedArt() ?? (await this.download());
    await addPackedArt(this, pack, (share) => loadingScreen.show(SHARE.files + SHARE.art * share));
    createClips(this, pack.index);
    createLetters(this, Phaser);
    if (isCrowdScreen(window.location.search)) {
      this.scene.start('room');
      return void loadingScreen.finish().then(() => loadingScreen.leave(true));
    }
    this.scene.launch('landing');
    this.scene.start('room');
  }

  /** Two files instead of hundreds, so one lost answer out of hundreds can't stop the game. */
  private async download(): Promise<Pack> {
    const got = [0, 0];
    const all = ART_BYTES[0] + ART_BYTES[1];
    const get = (i: 0 | 1, end: string) =>
      fetchPatiently(`assets/art.${end}?v=${ART_VERSION}`, ART_BYTES[i], (bytes) => {
        got[i] = bytes;
        loadingScreen.show((SHARE.files * (got[0]! + got[1]!)) / all);
      });
    const [facts, pictures] = await Promise.all([get(0, 'json'), get(1, 'bin')]);
    return unpack(JSON.parse(new TextDecoder().decode(facts)) as ArtPack, pictures);
  }
}
