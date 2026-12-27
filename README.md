<p align="center"><img src="docs/media/icon.gif" width="240" alt="The Trophy Cat icon: the cat holds a golden trophy, pushes it away, looks innocent and gets it back"></p>

<h1 align="center">TROPHY CAT</h1>

<p align="center"><b>Save the trophies. Don't trust the cat.</b></p>

<p align="center">A two-minute pixel art reaction game for event booths.<br>One click to start, nothing to explain, and no Wi-Fi needed.</p>

<p align="center">
  <a href="https://cloud9.devpost.com/details/submission-specifics#h_3458828183671792689654594"><img src="docs/media/badges/category.svg" alt="Cloud9 x JetBrains: Category 3"></a>
  <a href="AI_SHOWCASE.md"><img src="docs/media/badges/junie.svg" alt="JetBrains: Junie CLI"></a>
  <a href="docs/database.md"><img src="docs/media/badges/datagrip.svg" alt="JetBrains: DataGrip"></a><br>
  <a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/badges/windows.svg" alt="Windows 10 and 11"></a>
  <a href="src"><img src="docs/media/badges/typescript.svg" alt="TypeScript 7"></a>
  <a href="LICENSE"><img src="docs/media/badges/licence.svg" alt="Licence: MIT"></a>
</p>

<p align="center"><img src="docs/media/gameplay.gif" width="960" alt="A round of Trophy Cat on the rooftop: the title page, the first saves, a bluff, the golden trophy, Boss Cat, the finale and the result"></p>

<p align="center"><a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/download.gif" width="520" alt="Download for Windows"></a></p>

## THE CHALLENGE

Trophy Cat is built for **Category 3: Event Mini Game** of the [Cloud9 x JetBrains hackathon](https://cloud9.devpost.com/details/submission-specifics#h_3458828183671792689654594).

> Build a fun, engaging, and fast-paced mini-game using a JetBrains tool that helps Cloud9 and JetBrains entertain fans at event booths.

| WHAT CATEGORY 3 ASKS FOR | HOW TROPHY CAT ANSWERS |
| --- | --- |
| **Fast and engaging.** Under 3 minutes, with high replayability | A round is 2:00, or 2:30 at most with every bonus clock. The place, the tricks and the golden trophy change every time |
| **Intuitive and accessible.** Simple controls and no tutorial | One mouse button and one rule: click when it falls. The first push is slow and teaches it |
| **Booth-ready.** Repeated play, a clean reset and no slowdown | It goes back to the sleeping cat by itself, also when a player walks away. After 30 minutes it still ran at 60 frames a second |
| **Thematic inspiration.** Gaming, with original names and art | An esports arena, a boss fight and trophies, all drawn for this game |
| **A useful gamer skill** | Reaction time, accuracy and the self-control not to fall for a bait, measured in a skill report after every round |
| **A local live leaderboard** | Today's best on a second monitor, updated the moment a round ends, without Wi-Fi |
| **A complete playable loop** | Start, play, result, next player |

## THE IDEA

A cat walks along a shelf, looks you in the eye and pushes a trophy off. Click a trophy **only when it falls**. Everything else is the cat trying to trick you.

Everyone who has met a cat knows the rule already, so the booth needs no tutorial. Every player wins a trophy with a silly award, and that trophy joins the shelf for the next players to save.

## PLAY IT

1. Press **Download for Windows** above, and get `Trophy-Cat-Setup.exe` from the latest release.
2. Open it. The game installs in a few seconds and starts by itself. Next time, use the icon on the desktop.

It runs on 64-bit Windows 10 and 11, and nothing else has to be installed. If Windows says that it protected your PC, press **More info** and **Run anyway**. The file is new and has no paid signature.

**Scores save themselves.** The app starts its own database, and every finished round goes into it without internet. **Trophy Cat scores** in the Start menu opens the folder with the file, which DataGrip can read. An update keeps it.

**From the source code**, on any system with Node.js 22.18 or newer:

```
npm install
npm run dev
```

| COMMAND | WHAT IT DOES |
| --- | --- |
| `npm run dev` | Opens the game in the browser |
| `npm run booth` | Runs the game with its database, for any browser |
| `npm run app:setup` | Makes the setup file for Windows |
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

## MADE FOR THE BOOTH

- **Something to watch.** The cat plays a demo when nobody is there, and the second screen keeps the queue entertained.
- **Trouble-free for staff.** The game recovers from a crash, lost graphics or missing sound by itself.
- **Kind to shy visitors.** No sign-in, no talking and no forced name. Every award and skill title is friendly.
- **A reason to come back.** All visitors work towards 1,000 saved trophies together, and the shelf remembers every drop all day.

Staff keys, the second screen and troubleshooting are explained in `docs/booth.md`.

## HOW IT WORKS

<p align="center"><img src="docs/media/how-it-works.gif" width="960" alt="Animated diagram: the desktop icon starts the booth program, which opens the game window. The game sends every new score to the second screen and every finished round back to the booth program. That saves it in one SQLite file, which DataGrip can open"></p>

- **The rules** are plain TypeScript in `src/game`. They never draw, read the clock or roll dice themselves, so every rule can be tested exactly.
- **The scenes** are made with Phaser 4. They read the rules and draw them on a 480 x 270 pixel grid.
- **The sound** is calculated by code while the game runs. There are no audio files to load.
- **The booth program** runs on Node.js and answers only its own computer. It writes each finished round to one SQLite file.
- **DataGrip** can open that file. It holds leaderboards, daily totals, busy hours and reaction times, with ready-made queries.
- **The report** turns those rounds into a PDF for organisers, with the leaderboard, accuracy and busy hours. Press Open report in Settings.

## OUR APPROACH

A booth game has about ten seconds to win over somebody who is walking past. So we began with a scene that everybody understands at once, a cat and a shelf, and added one rule: click only when it falls.

The depth comes from the cat and not from the controls. It learns to bluff, turns off the light, runs, and becomes a boss. Reaction, focus and self-control are what gamers train, so the game measures them and gives them back as a skill report after each round.

Then we built it from the rules outwards. Each rule was written down with exact numbers, tested, and only then drawn. Times, scores and difficulty each live in one place, so an organiser can shorten the round for a long queue by changing one number.

## BUILT WITH JETBRAINS

<p align="center"><img src="docs/media/junie-workflow.gif" width="960" alt="Animated diagram of the workflow: Kanechiii decides, Kanechiii gives a spec, Junie writes the tests, the tests fail, Junie writes the code, the tests pass, Kanechiii reviews it, GitHub checks it and Kanechiii merges it"></p>

**Junie wrote the heart of the game first.** Before there was a cat on the screen, Junie CLI wrote the scoring rules that decide what every save is worth and when the cat changes its mood.

1. **Kanechiii decided.** One idea out of four, one small task, and a written spec with exact names, numbers and examples.
2. **Junie wrote six tests first.** They failed, as they should, because the code did not exist yet.
3. **Junie wrote 25 lines of code.** All 74 tests and the build passed, and the code needed no fixes.
4. **Kanechiii stayed in charge.** Junie was not allowed to commit. Kanechiii reviewed the work, committed it, and GitHub tested it again before the merge.

Those two functions, `moodFor` and `savePoints`, still run in every round, exactly as Junie wrote them. The rounds, music, signs and balance were all built on top of them.

| TOOL | WHAT IT DID |
| --- | --- |
| **Junie CLI** (JetBrains) | Wrote the scoring and mood rules and their tests, in `src/game/score.ts` and `tests/score.test.ts` |
| **DataGrip** (JetBrains) | The booth database is designed to be read in it, with views and queries for organisers. It wrote no code |
| **Claude** (Anthropic) | Helped to write the spec, and wrote most of the other code, the art and the sound under Kanechiii's direction |

The full story, with the real prompt, the mistake Junie made and what we learned, is in **[AI_SHOWCASE.md](AI_SHOWCASE.md)**.

## TESTED

- 707 automatic tests cover the rules, the booth program and the database.
- Every change is checked on Linux and on a real Windows machine. There the setup file is installed, opened from its icon, updated and removed again, and a saved round has to survive all of it.
- A full round was played with the network cut off, and it was saved in the database.
- The difficulty was tuned with simulated players of different skill.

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
| `docs` | Game design, booth guide, desktop app, database and sound |
| `.junie` | The rules that Junie reads before it works on the project |

## LICENCE AND CREDITS

Code, art and sound are original and under the [MIT licence](LICENSE).

| ITEM | SOURCE | LICENCE |
| --- | --- | --- |
| Phaser, the game engine | `phaser` on npm | MIT |
| Node.js, inside the Windows app | nodejs.org | MIT, with the licences of its parts in the app |
| NSIS, which makes the setup file | nsis.sourceforge.io | zlib/libpng |
| obscenity, the word filter for nicknames | `obscenity` on npm | MIT |
| Cloud9 logo | Cloud9's own unchanged file, see `third-party/cloud9` | Cloud9's trademark, not covered by MIT |
| GitHub mark | GitHub's own unchanged file, see `third-party/github` | GitHub's trademark, not covered by MIT |

## DISCLAIMER

- This is an unofficial hackathon entry. It is not owned or endorsed by Cloud9 or JetBrains.
- Names of products and companies belong to their owners. Every trophy, team, place and award in the game is made up.
- The recording and most snapshots show the real game with a scripted player. Scores named Sample are examples.
- The difficulty was tuned with simulated players, and not yet with a crowd of real visitors.
