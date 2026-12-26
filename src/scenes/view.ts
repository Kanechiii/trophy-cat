import type Phaser from 'phaser';
import type { View } from '../game/screen';

const KEY = 'view';

/** Tells every scene that the window changed size. */
export function setView(game: Phaser.Game, view: View) {
  game.scale.resize(view.width, view.height);
  game.scale.setZoom(view.zoom);
  game.registry.set(KEY, view);
}

/** Keeps the 480 by 270 game in its place inside the window, so its coordinates never change. */
export function followView(scene: Phaser.Scene, layout: (view: View) => void) {
  const apply = () => {
    const view = scene.registry.get(KEY) as View;
    scene.cameras.main.setSize(view.width, view.height).setScroll(view.left, view.top);
    layout(view);
  };
  scene.registry.events.on(`changedata-${KEY}`, apply);
  scene.events.once('shutdown', () => scene.registry.events.off(`changedata-${KEY}`, apply));
  apply();
}
