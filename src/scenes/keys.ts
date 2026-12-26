import type Phaser from 'phaser';
import { isFull } from '../fullscreen';
import { isArrow, keyAction, type Where } from '../game/keys';
import type { LandingScene } from './LandingScene';
import type { MenuScene } from './MenuScene';
import type { PlayScene } from './PlayScene';
import { input } from './Ring';

/** One listener for every key. The mouse can do all of this too. */
export function listenForKeys(game: Phaser.Game) {
  window.addEventListener('keydown', (event) => {
    // The menu scene starts last, so by then everything is ready.
    if (!game.scene.isActive('menu')) return;
    const play = game.scene.getScene<PlayScene>('play');
    const menu = game.scene.getScene<MenuScene>('menu');
    const landing = game.scene.getScene<LandingScene>('landing');
    const on: Where = menu.isOpen || landing.hasPage ? 'menu' : landing.isUp ? 'landing' : play.where;
    const asking = !!document.querySelector('#staff, #problem');
    const action = keyAction(event, { on, asking, full: isFull(), leaving: menu.isLeaving });
    // The arrow keys must never scroll the page the game is on.
    if (action || (!asking && isArrow(event.key))) event.preventDefault();
    if (!action) return;
    if (action === 'mute') return menu.toggleMute();
    if (action === 'fullscreen') return menu.toggleFull('PRESS F AGAIN');
    if (action === 'pause') return menu.pause();
    if (action === 'askToLeave') return menu.askToLeave('PRESS ESC AGAIN');
    if (action === 'leave') return menu.leave();
    if (action === 'clear') return play.askStaff();
    input.keys = true;
    if (menu.isOpen) menu.key(action);
    else if (landing.isUp) landing.key(action);
    else play.key(action);
  });
  // A page that changes under a mouse lying still also counts as a move for some browsers.
  let [x, y] = [NaN, NaN];
  window.addEventListener('pointermove', (event) => {
    if (event.screenX !== x || event.screenY !== y) input.keys = false;
    [x, y] = [event.screenX, event.screenY];
  });
  window.addEventListener('pointerdown', () => (input.keys = false));
}
