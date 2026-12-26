import type Phaser from 'phaser';
import { isFull } from '../fullscreen';
import { keyAction } from '../game/keys';
import type { LandingScene } from './LandingScene';
import type { MenuScene } from './MenuScene';
import type { PlayScene } from './PlayScene';

/** One listener for every shortcut. The mouse can do all of this too. */
export function listenForKeys(game: Phaser.Game) {
  window.addEventListener('keydown', (event) => {
    // The menu scene starts last, so by then everything is ready.
    if (!game.scene.isActive('menu')) return;
    const play = game.scene.getScene<PlayScene>('play');
    const menu = game.scene.getScene<MenuScene>('menu');
    const landing = game.scene.getScene<LandingScene>('landing');
    const asking = !!document.querySelector('#staff, #problem');
    const action = keyAction(event, { asking, playing: play.playing, menu: menu.isOpen || landing.hasPage, full: isFull(), leaving: menu.isLeaving, landing: landing.isUp });
    if (!action) return;
    event.preventDefault();
    if (action === 'go') landing.isUp ? landing.open() : play.go();
    else if (action === 'clear') play.askStaff();
    else if (action === 'mute') menu.toggleMute();
    else if (action === 'pause') menu.pause();
    else if (action === 'back') menu.isOpen ? menu.back() : landing.closePage();
    else if (action === 'askToLeave') menu.askToLeave('PRESS ESC AGAIN');
    else if (action === 'leave') menu.leave();
    else menu.toggleFull('PRESS F AGAIN');
  });
}
