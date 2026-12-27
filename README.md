<h1 align="center">TROPHY CAT</h1>

<p align="center"><b>Save the trophies. Don't trust the cat.</b></p>

<p align="center">A two-minute pixel art reaction game for event booths.<br>One click to start, nothing to explain, and no Wi-Fi needed.</p>

<p align="center"><img src="docs/media/gameplay.gif" width="960" alt="A round of Trophy Cat on the rooftop: the title page, the first saves, a bluff, the golden trophy, Boss Cat, the finale and the result"></p>

<p align="center"><sub>Recorded from the game itself, with a scripted player at the mouse. Scores named Sample are examples.</sub></p>

Made for **Category 3, Event Mini Game**, of the [Cloud9 x JetBrains hackathon](https://cloud9.devpost.com/). This is an unofficial entry. It is not owned or endorsed by Cloud9 or JetBrains.

## THE IDEA

A cat walks along a shelf, looks you in the eye and pushes a trophy off. Click a trophy **only when it falls**. Everything else is the cat trying to trick you.

Everyone who has met a cat knows the rule already, so the booth needs no tutorial. Every player wins a trophy with a silly award, and that trophy joins the shelf for the next players to save.

## PLAY IT

You need [Node.js](https://nodejs.org/) 22.18 or newer.

```
npm install
npm run dev
```

The game opens in your browser. Click **Play**, then click once more to start a round.

| COMMAND | WHAT IT DOES |
| --- | --- |
| `npm run dev` | Opens the game in the browser |
| `npm run app:install` | Puts Trophy Cat on the Windows desktop as an app, with its own window and score database |
| `npm run booth` | Runs the same game and database for any browser on any system |
| `npm run build:offline` | Makes one HTML file that plays without a server or internet |
| `npm test` | Runs all tests |

## HOW TO PLAY

1. **Wait for the fall.** The cat reaches, holds, and then pushes. Or it was only pretending.
2. **Click the trophy in the air.** Fast saves and long streaks earn more.
3. **Don't click early.** A trophy that still stands costs points and ends the streak.
4. **Leave the junk alone.** Yarn, a fishbowl and a cardboard trophy fall as well, and clicking them costs points.
5. **Catch the clock.** It adds seconds to the round.

The mouse is all you need. A round can also be played with the arrow keys and Space.

## SNAPSHOTS

| | |
| --- | --- |
| ![The arena with two made-up teams and a crowd, as a star trophy falls](docs/media/arena.png) | ![The cat looks away after a bluff and the player loses 100 points](docs/media/too-early.png) |
| **The arena.** One of six places, with a crowd that cheers | **Too early.** The cat was bluffing, and that cost 100 points |
| ![A dark train carriage where only the cat's eyes glow](docs/media/lights-out.png) | ![A golden trophy is saved for 2,679 points](docs/media/golden-trophy.png) |
| **Lights out.** The room dims, and the eyes give the cat away | **Pure gold.** One golden trophy in every round, worth thousands |
| ![The cat runs through the space ship under the sign Zoomies](docs/media/zoomies.png) | ![Boss Cat with red eyes, a crown and a burning aura](docs/media/boss-cat.png) |
| **Zoomies.** The cat runs the shelf and drops up to three | **Boss Cat.** Red eyes, a crown and faster falls |
| ![The finale in a ruined train carriage with three seconds left](docs/media/finale.png) | ![The result card beside today's best scores](docs/media/result.png) |
| **The finale.** Twenty seconds in which everything falls | **The result.** A trophy, an award and today's best |
| ![The skill report with reaction times, accuracy and bluffs spotted](docs/media/skill-report.png) | ![The second screen with today's eight best](docs/media/second-screen.png) |
| **The skill report.** Reaction, accuracy and bluffs spotted | **The second screen.** A live leaderboard for the queue |

## THE CAT GETS TOUGHER

Every player meets all five moods. A strong player meets them sooner, so the challenge follows the score.

| MOOD | STARTS BY | OR FROM SCORE | POINTS | WHAT IS NEW |
| --- | --- | --- | --- | --- |
| Curious | 0:00 | 0 | x1 | Slow, clear pushes that teach the rule |
| Cheeky | 0:16 | 600 | x2 | Bluffs, double pushes and a yarn ball |
| Scheming | 0:36 | 2,100 | x3 | Darkness, leaps, fake naps and tail sweeps |
| Zoomies | 1:00 | 5,600 | x4 | Runs that drop up to three trophies |
| Boss Cat | 1:24 | 11,500 | x5 | Falls that speed up for a player on a long streak |
| Finale | 1:40 | | x5 | Up to four trophies in the air at once |

A round lasts 2 minutes. Caught clocks add up to 30 seconds, so it always stays under three.

## BUILT FOR A BOOTH

| WHAT A BOOTH NEEDS | WHAT TROPHY CAT DOES |
| --- | --- |
| A quick start | One click from the sleeping cat to the round |
| No explaining | The first push is slow, and a sign says when to click |
| Short sessions | 2:30 at most, then the result and the next player |
| A clean reset | The game returns to the sleeping cat by itself, also when somebody walks away |
| Something to watch | The cat plays a demo when nobody is there, and a second screen shows the leaderboard |
| No Wi-Fi | The game, leaderboard and database all run on one computer |
| Many hours in a row | Left running for 30 minutes, it kept 60 frames a second and its memory did not grow |
| Trouble-free staff | The game recovers from a crash, lost graphics or missing sound by itself |
| Shy visitors | No sign-in, no talking and no forced name. Awards and skill titles are always kind |
| A reason to come back | A shared goal of 1,000 saved trophies, and a shelf that remembers every drop all day |

Staff keys, the second screen and what to do when something fails are in the [booth guide](docs/booth.md).

## HOW IT WORKS

<p align="center"><img src="docs/media/how-it-works.gif" width="960" alt="Animated diagram: the desktop icon starts the booth program, which opens the game window. The game sends every new score to the second screen and every finished round back to the booth program. That saves it in one SQLite file, which DataGrip can open"></p>

- **The rules** are plain TypeScript in `src/game`. They never draw, read the clock or roll dice themselves, so every rule can be tested exactly.
- **The scenes** are made with Phaser 4. They read the rules and draw them on a 480 x 270 pixel grid.
- **The sound** is calculated by code while the game runs. There are no audio files to load.
- **The booth program** runs on Node.js and answers only its own computer. It writes each finished round to one SQLite file.
- **DataGrip** can open that file. It holds leaderboards, daily totals, busy hours and reaction times, with [ready-made queries](booth/queries.sql). See [the booth database](docs/database.md).

## OUR APPROACH

A booth game has about ten seconds to win over somebody who is walking past. So we began with a scene that everybody understands at once, a cat and a shelf, and added one rule: click only when it falls.

The depth comes from the cat and not from the controls. It learns to bluff, turns off the light, runs, and becomes a boss. Reaction, focus and self-control are what gamers train, so the game measures them and gives them back as a skill report after each round.

Then we built it from the rules outwards. Each rule was written down with exact numbers, tested, and only then drawn. Times, scores and difficulty each live in one place, so an organiser can shorten the round for a long queue by changing one number.

## BUILT WITH JETBRAINS

<p align="center"><img src="docs/media/junie-workflow.gif" width="960" alt="Animated diagram of the workflow: Neil decides, Neil gives a spec, Junie writes the tests, the tests fail, Junie writes the code, the tests pass, Neil reviews it, GitHub checks it and Neil merges it"></p>

**Junie wrote the heart of the game first.** Before there was a cat on the screen, Junie CLI wrote the scoring rules that decide what every save is worth and when the cat changes its mood.

1. **Neil decided.** One idea out of four, one small task, and a written spec with exact names, numbers and examples.
2. **Junie wrote six tests first.** They failed, as they should, because the code did not exist yet.
3. **Junie wrote 25 lines of code.** All 74 tests and the build passed, and the code needed no fixes.
4. **Neil stayed in charge.** Junie was not allowed to commit. Neil reviewed the work, committed it, and GitHub tested it again before the merge.

Those two functions, `moodFor` and `savePoints`, still run in every round, exactly as Junie wrote them. The rounds, music, signs and balance were all built on top of them.

| TOOL | WHAT IT DID |
| --- | --- |
| **Junie CLI** (JetBrains) | Wrote the scoring and mood rules and their tests: [the pull request](https://github.com/Kanechiii/trophy-cat/pull/2), [the code](src/game/score.ts) and [the tests](tests/score.test.ts) |
| **DataGrip** (JetBrains) | The booth database is designed to be read in it, with views and queries for organisers. It wrote no code |
| **Claude** (Anthropic) | Helped to write the spec, and wrote most of the other code, the art and the sound under Neil's direction |

**[Read the full story: the real prompt, the mistake Junie made, and what we learned](AI_SHOWCASE.md)**

## TESTED

- 702 automatic tests cover the rules, the booth program and the database.
- Every change is checked on Linux and on a real Windows machine. The Windows check opens the desktop app from its icon, stops the database program on purpose, brings it back, and closes everything.
- A full round was played with the network cut off, and it was saved in the database.
- The difficulty was tuned with simulated players of different skill. It has not been tuned with a crowd of real visitors yet.

## WHERE THINGS ARE

| FOLDER | CONTENTS |
| --- | --- |
| `src/game` | The rules, with no drawing code |
| `src/scenes` | What appears on the screen |
| `src/sound` | Music, effects and volumes |
| `src/art` | Loads and places the sprites |
| `public/assets/sprites` | The sprite sheets |
| `art` | How the art is made, and the scripts that draw it |
| `booth` | The app, the booth program and the database |
| `tests` | The automatic tests |
| `docs` | [Game design](docs/design.md), [booth guide](docs/booth.md), [desktop app](docs/app.md), [database](docs/database.md) and [sound](docs/sound.md) |
| `.junie` | The rules that Junie reads before it works on the project |

## LICENCE AND CREDITS

Code, art and sound are original and under the [MIT licence](LICENSE).

| ITEM | SOURCE | LICENCE |
| --- | --- | --- |
| Game engine | [Phaser](https://phaser.io/) | MIT |
| Word filter for nicknames | [obscenity](https://github.com/jo3-l/obscenity) | MIT |
| Cloud9 logo | Cloud9's own unchanged file, [source and rules](third-party/cloud9/README.md) | Cloud9's trademark, not covered by MIT |
| GitHub mark | GitHub's own unchanged file, [source and rules](third-party/github/README.md) | GitHub's trademark, not covered by MIT |

Names of products and companies belong to their owners. Every trophy, team, place and award in the game is made up.
