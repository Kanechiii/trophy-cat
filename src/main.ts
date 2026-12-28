import * as Phaser from 'phaser';
import { isCrowdScreen } from './game/crowd';
import { fitView } from './game/screen';
import { CrowdScene } from './scenes/CrowdScene';
import { LoadScene } from './scenes/LoadScene';
import { PlayScene } from './scenes/PlayScene';
import { RoomScene } from './scenes/RoomScene';
import { LandingScene } from './scenes/LandingScene';
import { MenuScene } from './scenes/MenuScene';
import { listenForKeys } from './scenes/keys';
import { drawPanelsWithoutWebGL } from './scenes/panels';
import { setView } from './scenes/view';
import { gameSound, speaker, startSound } from './sound';
import { startRecords } from './records';
import { watchForFreeze, watchGraphics } from './watch';

const fit = () => fitView(window.innerWidth, window.innerHeight, window.devicePixelRatio);
const first = fit();
/** The second screen, for the people in the queue. It has no round, no keys and no sound. */
const crowd = isCrowdScreen(window.location.search);

drawPanelsWithoutWebGL();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: first.width,
  height: first.height,
  backgroundColor: '#04121c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: first.zoom },
  // A stray right click must not open the browser's menu over the game.
  disableContextMenu: true,
  // The game makes its own sound in src/sound.
  audio: { noAudio: true },
  callbacks: { preBoot: (g) => g.registry.set('view', first) },
  scene: crowd ? [LoadScene, RoomScene, CrowdScene] : [LoadScene, RoomScene, PlayScene, LandingScene, MenuScene],
});

window.addEventListener('resize', () => setView(game, fit()));
watchForFreeze(() => game.loop);
// The second screen has no round to pause.
watchGraphics(() => !crowd && game.scene.getScene<MenuScene>('menu').pause());
if (crowd) document.title = "Trophy Cat - Today's Best";
else {
  listenForKeys(game);
  startSound();
  startRecords();
}

// Lets a test in the browser read the round. Left out of the real build.
if (import.meta.env.DEV) Object.assign(window, { trophyCat: game, trophySound: speaker, trophyGameSound: gameSound });
