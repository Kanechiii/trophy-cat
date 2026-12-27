# Trophy Cat

A pixel art reaction game for event booths. A cat pushes trophies off a shelf. Click them as they fall, and don't fall for its bluffs.

Made for Category 3 of the [Cloud9 x JetBrains hackathon](https://cloud9.devpost.com/). Unofficial entry, not owned or endorsed by Cloud9 or JetBrains.

## Status

The game is playable from start to finish, with music and sound. What comes next is in [docs/plan.md](docs/plan.md).

## Run it

You need [Node.js](https://nodejs.org/) 22.18 or newer.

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
| `npm run app:install` | Puts Trophy Cat on the Windows desktop as an app. See [docs/app.md](docs/app.md) |
| `npm run app` | Opens the app without the icon |
| `npm run booth` | For any browser: runs the game and writes every round into a database for organisers |
| `npm run build` | Checks the code and makes the final files in `dist` |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/game` | Rules and measurements, with no drawing code |
| `src/scenes` | What appears on screen |
| `booth` | The program and the tables of the booth database |
| `src/sound` | Music, sound effects and volumes. See [docs/sound.md](docs/sound.md) |
| `src/art` | Loads the sprites |
| `public/assets/sprites` | The sprite sheets |
| `art` | Notes on the art and the scripts that draw it |
| `docs` | The game design, the build plan and the AI work log |

## Controls

A round is played with the mouse only, or with the arrow keys only. Choose under **Controls** in Settings, where two moving pictures show both. Settings is on the first page, and behind the gear at the top left everywhere else. The mouse is the default. The choice counts from the next round, so nobody can use both in one, and goes back to the mouse when nobody is playing.

| For players | Mouse only | Arrow keys |
| --- | --- | --- |
| Save a trophy | Click it while it falls | Left and Right to choose a trophy, then Space, Enter or Down |
| Start, menus and nicknames | Click a button | The mouse, or arrow keys to choose and Space or Enter to press |

White corners show what the keys would press. The keys also save a trophy one place to the side, because they go place by place while a mouse goes straight there. Holding a key never saves.

| For organisers | What it does |
| --- | --- |
| Esc | Pauses a round, or goes back one step in a menu, Credits, help or the name page. In full screen, press it twice to leave |
| F | Full screen on. Press it twice to leave |
| M | Sound off, or back to the volume it had. The volumes are in Settings |
| Shift + C | Clears Today's Shelf, or gives one player a made-up name again. It asks first, and works only between rounds |

M and F are ordinary letters while a player types a name.

The first Esc or F in full screen shows a question for three seconds, and a second press leaves. This works in Chrome and Edge, and should work in Firefox 151 and Safari 26.4 or newer. Brave blocks it while its fingerprinting protection is on. There, and in any other browser, the first Esc leaves at once and the round pauses by itself. Holding Esc always leaves, in every browser.

### A second screen for the queue

Open Settings between two rounds and press **Leaderboard** beside *Screen 2*. A second window opens with today's eight best, the last player and the cat. Drag it to the other monitor and click it once for full screen.

- It shows a new score the moment a round ends, without Wi-Fi, and it works from the offline file too. Both windows must be in the same browser on the same computer.
- It makes no sound, and nothing in it can start or change a round. If it is closed by accident, press Leaderboard again.
- If nothing opens, the browser is blocking pop-ups. Allow them for this page and press the button again.

### The booth goal

Everybody fills one bar together: 1,000 saved trophies. Confetti falls when a player fills it, and the next thousand starts. It shows on the waiting screen, after each round and on the second screen. It starts from zero on a new day, and when staff clear the players.

### If the Windows taskbar stays on top

A web page cannot move the taskbar. Answer any app whose taskbar icon is lit up or flashing, then leave full screen and enter it again. If it stays, restart Windows Explorer from Task Manager.

### When something fails

The game looks after itself where it can, so staff rarely have to do anything.

| What happens | What the game does |
| --- | --- |
| It cannot start, or a file is missing | Says so and tries again after 15 seconds |
| Something breaks during a round | Goes back to the sleeping cat, or starts again if it keeps happening |
| The graphics drop out, for example after the computer slept | Pauses the round, and starts again if the picture is not back in 5 seconds |
| The sound fails | Goes on without it, and tries again at a click 10 seconds later |
| The browser refuses to save scores | Goes on from memory. Settings says *Scores are not being saved*, and closing the page would lose them |

Starting again ends full screen, because browsers only allow that after a click or a key. Press F to go back.

## Names

Every player gets a made-up name. After a round they can replace it with a nickname of up to 10 letters and digits, 4 digits at most. The page asks for a nickname and not a real name, blocks offensive words, and gives a second ACE the name ACE 2. If nobody touches it for 20 seconds, the made-up name stays and the next player can start. Names stay in the browser on that computer until the day ends or staff clear the shelf. With the app or `npm run booth` they are also in the database on that computer, until staff clear the shelf or remove them after the event. No filter knows every word, so staff can also replace one name with Shift + C.

## A database for organisers

The [app](docs/app.md) writes every finished round into `data/trophy-cat.db`: name, score, award, accuracy, reaction time and more. Open the file in DataGrip to see leaderboards, daily totals and busy hours. It works without Wi-Fi. [docs/database.md](docs/database.md) has the steps, every column and the privacy notes.

## Without Wi-Fi

Use the [app](docs/app.md). It starts the game and the database together from an icon, and needs no internet.

For a computer without Node.js there is a single file, which has no database. `npm run build:offline` makes `dist/trophy-cat-offline.html`. Copy that one file to the booth computer and double-click it. Scores are saved in that browser on that computer.

## Licence

[MIT](LICENSE), code, art and sound. The game uses [Phaser](https://phaser.io/) and the word filter [obscenity](https://github.com/jo3-l/obscenity), both MIT.

The Cloud9 logo in `third-party/cloud9` is not covered by the MIT licence. It is Cloud9's trademark and its own unchanged file. See [where it comes from and the rules for it](third-party/cloud9/README.md). The same goes for the GitHub mark in `third-party/github`. See [its source and rules](third-party/github/README.md).
