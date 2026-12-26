# Trophy Cat

A pixel art reaction game for event booths. A cat pushes trophies off a shelf. Click them as they fall, and don't fall for its bluffs.

Made for Category 3 of the [Cloud9 x JetBrains hackathon](https://cloud9.devpost.com/). Unofficial entry, not owned or endorsed by Cloud9 or JetBrains.

## Status

The game is playable from start to finish, with music and sound. What comes next is in [docs/plan.md](docs/plan.md).

## Run it

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```
npm install
npm run dev
```

In VS Code, open the folder, run `npm install` once in the terminal, then press F5. The page updates by itself when you save a file.

| Command | What it does |
| --- | --- |
| `npm run dev` | Opens the game in your browser |
| `npm run sounds` | Opens a page that plays every sound and music level one at a time |
| `npm test` | Runs the tests |
| `npm run build` | Checks the code and makes the final files in `dist` |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/game` | Rules and measurements, with no drawing code |
| `src/scenes` | What appears on screen |
| `src/sound` | Music, sound effects and volumes. See [docs/sound.md](docs/sound.md) |
| `src/art` | Loads the sprites |
| `public/assets/sprites` | The sprite sheets |
| `art` | Notes on the art and the scripts that draw it |
| `docs` | The game design, the build plan and the AI work log |

## Keys

The mouse plays the whole game. These keys are extras.

| Key | What it does |
| --- | --- |
| Space or Enter | Presses Play on the first page, starts a round, or moves on from the result. Does nothing during a round |
| M | Sound off, or back to the volume it had |
| F | Full screen on. Press it twice to leave |
| Esc | Pauses a round, or goes back one step in a menu, Credits or help. In full screen, press it twice to leave |
| Shift + C | Staff: asks before clearing Today's Shelf. Only between rounds |

The first Esc or F in full screen shows a question for three seconds, and a second press leaves. This works in Chrome and Edge, and should work in Firefox 151 and Safari 26.4 or newer. Brave blocks it while its fingerprinting protection is on. There, and in any other browser, the first Esc leaves at once and the round pauses by itself. Holding Esc always leaves, in every browser.

### If the Windows taskbar stays on top

A web page cannot move the taskbar. Answer any app whose taskbar icon is lit up or flashing, then leave full screen and enter it again. If it stays, restart Windows Explorer from Task Manager.

## Without Wi-Fi

`npm run build:offline` makes `dist/trophy-cat-offline.html`. Copy that one file to the booth computer and double-click it. Scores are saved in that browser on that computer.

## Licence

[MIT](LICENSE), code, art and sound. The game uses [Phaser](https://phaser.io/), also MIT.

The Cloud9 logo in `third-party/cloud9` is not covered by the MIT licence. It is Cloud9's trademark and its own unchanged file. See [where it comes from and the rules for it](third-party/cloud9/README.md). The same goes for the GitHub mark in `third-party/github`. See [its source and rules](third-party/github/README.md).
