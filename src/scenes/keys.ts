import type Phaser from 'phaser';
import { keyAction } from '../game/keys';
import type { PlayScene } from './PlayScene';
import type { SoundScene } from './SoundScene';

function toggleFullscreen() {
  // A browser may refuse. The game carries on in its window.
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

/** One listener for every shortcut. The mouse can do all of this too, except full screen, which is F11. */
export function listenForKeys(game: Phaser.Game) {
  window.addEventListener('keydown', (event) => {
    // The sound scene starts last, so by then everything is ready.
    if (!game.scene.isActive('sound')) return;
    const play = game.scene.getScene<PlayScene>('play');
    const sound = game.scene.getScene<SoundScene>('sound');
    const asking = !!document.querySelector('#staff, #problem');
    const action = keyAction(event, asking, sound.isOpen);
    if (!action) return;
    event.preventDefault();
    if (action === 'go') play.go();
    else if (action === 'clear') play.askStaff();
    else if (action === 'mute') sound.toggleMute();
    else if (action === 'close') sound.close();
    else toggleFullscreen();
  });
}
