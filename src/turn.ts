import type * as Phaser from 'phaser';
import { phone } from './phone';
import type { LandingScene } from './scenes/LandingScene';
import type { MenuScene } from './scenes/MenuScene';
import { speaker } from './sound';

/** Behind the page that asks to turn the phone, the game stands still and is quiet. It loads on, so it is ready after the turn. */
export function holdWhileUpright(game: Phaser.Game) {
  const look = () => {
    const up = phone.upright();
    if (up === game.isPaused) return;
    if (!up) game.resume();
    else if (game.scene.getScene<LandingScene>('landing')?.ready) {
      // A round goes on after the 3, 2, 1 of the pause menu.
      game.scene.getScene<MenuScene>('menu').pause();
      game.pause();
    } else return;
    speaker.setHidden(up || document.hidden);
  };
  // The page can turn before the game is ready, so an event for the turn is not enough.
  const watch = () => {
    look();
    requestAnimationFrame(watch);
  };
  watch();
}
