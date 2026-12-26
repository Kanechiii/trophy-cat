# Trophy Cat

A pixel art reaction game for event booths. A cat pushes trophies off a shelf. Click them as they fall, and don't fall for its bluffs.

Made for Category 3 of the [Cloud9 x JetBrains hackathon](https://cloud9.devpost.com/). Unofficial entry, not owned or endorsed by Cloud9 or JetBrains.

## Status

The project runs and shows the room with the finished art. The game itself is not built yet. The steps are in [docs/plan.md](docs/plan.md).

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
| `npm test` | Runs the tests |
| `npm run build` | Checks the code and makes the final files in `dist` |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/game` | Rules and measurements, with no drawing code |
| `src/scenes` | What appears on screen |
| `src/art` | Loads the sprites |
| `public/assets/sprites` | The sprite sheets |
| `art` | Notes on the art and the scripts that draw it |
| `docs` | The game design, the build plan and the AI work log |

## Licence

[MIT](LICENSE), code and art. The game uses [Phaser](https://phaser.io/), also MIT.

## Without Wi-Fi

`npm run build:offline` makes `dist/trophy-cat-offline.html`. Copy that one file to the booth computer and double-click it. Scores are saved in that browser on that computer.
