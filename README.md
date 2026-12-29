<p align="center"><img src="docs/media/icon.gif" width="240" alt="The Trophy Cat icon: the cat holds a golden trophy, pushes it away, looks innocent and gets it back"></p>

<h1 align="center">TROPHY CAT</h1>

<p align="center"><b>Save the trophies. Don't trust the cat.</b></p>

<p align="center">A two-minute pixel art reaction game for event booths.<br>One click to start, nothing to explain, and no Wi-Fi needed.</p>

<p align="center">
  <a href="https://cloud9.devpost.com/details/submission-specifics#h_3458828183671792689654594"><img src="docs/media/badges/category.svg" alt="Cloud9 x JetBrains: Category 3"></a>
  <a href="AI_SHOWCASE.md"><img src="docs/media/badges/junie.svg" alt="JetBrains: Junie CLI"></a>
  <a href="docs/database.md"><img src="docs/media/badges/datagrip.svg" alt="JetBrains: DataGrip"></a><br>
  <a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/badges/windows.svg" alt="Windows 10 and 11"></a>
  <a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/badges/mac.svg" alt="Mac with an Apple or Intel chip"></a>
  <a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/badges/linux.svg" alt="64-bit Linux"></a><br>
  <a href="https://phaser.io"><img src="docs/media/badges/phaser.svg" alt="Phaser 4"></a>
  <a href="src"><img src="docs/media/badges/typescript.svg" alt="TypeScript 7"></a>
  <a href="LICENSE"><img src="docs/media/badges/licence.svg" alt="Licence: MIT"></a>
</p>

<p align="center"><img src="docs/media/gameplay.gif" width="960" alt="A round of Trophy Cat on the rooftop: the title page, the cat at the screen, the first saves, a bluff, the golden trophy, Boss Cat, the finale and the result"></p>

<p align="center"><a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/download.gif" width="48%" alt="Download the game"></a> <a href="https://kanechiii.github.io/trophy-cat/"><img src="docs/media/play.gif" width="48%" alt="Play the demo"></a></p>

<p align="center"><b><a href="https://www.youtube.com/watch?v=LaVawU49iE4">Watch the demo video</a></b></p>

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

**[Play it in the browser now](https://kanechiii.github.io/trophy-cat/)**, best on a computer with a mouse. Nothing is installed, no score leaves your computer, and the page always has the newest version.

To keep the game, press **Download the game** above and take the file for your computer. Nothing else has to be installed.

| COMPUTER | FILE | HOW TO OPEN IT |
| --- | --- | --- |
| **Any, right now** | `Trophy-Cat-Play-In-Browser.html` | Double-click it. The whole game is in this one page, and nothing is installed |
| **Windows 10 and 11** | `Trophy-Cat-Setup.exe` | Open it. The game installs, starts, and puts an icon on the desktop |
| **Mac**, macOS 13.5 or newer | `Trophy-Cat-Mac.dmg` | Open it, drag Trophy Cat onto Applications, and open it there |
| **Ubuntu, Debian, Mint** | `Trophy-Cat-Linux.deb` | Run `sudo apt install ./Trophy-Cat-Linux.deb`, then open Trophy Cat from the menu |
| **Other 64-bit Linux** | `Trophy-Cat-Linux.tar.gz` | Unpack it and run `./trophy-cat` in the folder |

**The first start brings a warning**, because the files have no paid signature. On Windows, press **More info** and **Run anyway**. On a Mac, press **Done**, then open System Settings, **Privacy & Security**, and press **Open Anyway**.

**For judges**, `Trophy-Cat-Judge-Kit.zip` holds the browser game, the pictures and recordings, and all the game art in one folder.

**Scores save themselves.** The app starts its own database, and every finished round goes into it without internet. DataGrip can read the file, and an update keeps it. The browser page keeps only its leaderboard.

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
| `npm run app:mac` | Makes the app for Mac, on a Mac |
| `npm run app:linux` | Makes the two files for Linux |
| `npm run judge-kit` | Makes the browser page and the zip for judges |
| `npm run sounds` | Opens a page that plays every sound one at a time |
| `npm run build:offline` | Makes one HTML file that plays without a server or internet |
| `npm test` | Runs all tests |
| `npm run check:card` | Reads the QR code from the screen and opens the card on pretend phones, after `npm run build:offline` |
| `npm run check:page` | Plays a whole round in Chrome on the finished build, after `npm run build` |
| `npm run check:browser -- edge` | The same with the window open, in `chrome`, `edge`, `firefox` or `safari`: sound, full screen, the mouse and pausing |

## HOW TO PLAY

1. **Wait for the fall.** The cat reaches, holds, and then pushes. Or it was only pretending.
2. **Click the trophy in the air.** Fast saves and long streaks earn more.
3. **Don't click early.** A trophy that still stands costs points and ends the streak.
4. **Leave the junk alone.** Yarn, a fishbowl and a cardboard trophy fall as well, and clicking them costs points.
5. **Shaking is not falling.** A trophy may wobble and stay. When the boss stomps, flick from one falling trophy to the next.
6. **Catch the clock.** It adds seconds to the round.

The mouse is all you need. A round can also be played with the arrow keys and Space.

## SNAPSHOTS

| | |
| --- | --- |
| ![The arena with two made-up teams and a crowd, as a star trophy falls](docs/media/arena.png) | ![The cat looks away after a bluff and the player loses 100 points](docs/media/too-early.png) |
| **The arena.** One of six places, with a crowd that cheers | **Too early.** The cat was bluffing, and that cost 100 points |
| ![The rooftop at night, where the cat's eyes glow as its tail knocks off a trophy](docs/media/lights-out.png) | ![A golden trophy is saved for 2,159 points](docs/media/golden-trophy.png) |
| **Lights out.** The room dims, and the eyes give the cat away | **Pure gold.** One golden trophy in every round, worth thousands |
| ![A small manga page below the shelf with the word Zoomies in heavy pink letters](docs/media/zoomies.png) | ![Boss Cat with red eyes, a crown and a burning aura](docs/media/boss-cat.png) |
| **A new mood.** Manga pages announce each one. In Zoomies the cat runs the shelf | **Boss Cat.** Red eyes, a crown and faster falls |
| ![The finale in a ruined train carriage with three seconds left](docs/media/finale.png) | ![The result card beside today's best scores](docs/media/result.png) |
| **The finale.** Twenty seconds in which everything falls | **The result.** A trophy, an award and today's best |
| ![The skill report with reaction times, accuracy and bluffs spotted](docs/media/skill-report.png) | ![The second screen with today's eight best](docs/media/second-screen.png) |
| **The skill report.** Reaction, accuracy and bluffs spotted | **The second screen.** A live leaderboard for the queue |
| ![The result with a QR code in place of today's best](docs/media/take-home.png) | ![The same card with its trophy on the page for phones](docs/media/trophy-card.png) |
| **Take it home.** The booth needs no Wi-Fi to make the code | **The trophy card.** On the player's phone, with a button that downloads it |

![Boss Cat brings one paw down and the whole shelf shakes, then the other one, and two trophies fall at once](docs/media/stomp.gif)

**The stomp.** One paw shakes everything, the other drops two or three trophies at the same moment. Which ones?

## THE CAT GETS TOUGHER

Every player meets all five moods. A strong player meets them sooner, so the challenge follows the score.

| MOOD | STARTS BY | OR FROM SCORE | POINTS | WHAT IS NEW |
| --- | --- | --- | --- | --- |
| Curious | 0:00 | 0 | x1 | Slow, clear pushes that teach the rule. A trophy may shake as the cat walks past, but it stays |
| Cheeky | 0:16 | 600 | x2 | Bluffs, double pushes and a yarn ball. A second trophy shakes beside the real one and never falls |
| Scheming | 0:36 | 2,100 | x3 | Darkness, leaps, fake naps and tail sweeps. Now the shaking one may really fall, at the same moment |
| Zoomies | 1:00 | 5,600 | x4 | Runs that shake every trophy on the way and drop up to three |
| Boss Cat | 1:24 | 11,500 | x5 | The stomp: everything shakes, then two or three trophies fall at once. Falls speed up on a long streak |
| Finale | 1:40 | | x5 | Opens with a stomp. Up to four trophies in the air at once |

A round lasts 2 minutes. Caught clocks add up to 30 seconds, so it always stays under three.

## GAME ASSETS

The cat, the trophies, the places and every sign were drawn for this game, on one pixel grid and with one palette of 26 colours. See them all in **[game-assets](game-assets)**.

## MADE FOR THE BOOTH

- **Something to watch.** The cat plays a demo when nobody is there, and the second screen keeps the queue entertained.
- **Trouble-free for staff.** The game recovers from a crash, lost graphics or missing sound by itself.
- **Kind to shy visitors.** No sign-in, no talking and no forced name. Every award and skill title is friendly.
- **A trophy to take home.** A QR code opens the player's card on their phone. No app, no sign-up, and the booth stays offline.
- **Private.** Names and scores stay on the booth computer, and staff can clear them at any time. A card taken home is only in the link on that phone, and no website is told what is on it.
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

## OUR APPROACH (METHODOLOGY)

<p align="center"><img src="docs/media/methodology.gif" width="960" alt="Animated picture of the methodology in six steps. The problem: a booth game has about ten seconds. One scene: a cat and a shelf of trophies. One rule: click a trophy only when it falls. The cat gets tougher: it bluffs, runs and becomes a boss. Rules before art: exact numbers, a failing test, the code, a check, then the drawing. Ready for the next player: a skill report, a live leaderboard and a clean reset."></p>

A booth game has about ten seconds to win over somebody who is walking past. So we began with a scene that everybody understands at once, a cat and a shelf, and added one rule: click only when it falls.

The depth comes from the cat and not from the controls. It learns to bluff, turns off the light, runs, and becomes a boss. Reaction, focus and self-control are what gamers train, so the game measures them and gives them back as a skill report after each round.

Then we built it from the rules outwards. Each rule was written down with exact numbers, tested, and only then drawn. Times, scores and difficulty each live in one place, so an organiser can shorten the round for a long queue by changing one number.

## BUILT WITH JETBRAINS

<p align="center"><img src="docs/media/junie-workflow.gif" width="960" alt="Animated diagram of the workflow: Kanechiii decides, Kanechiii gives a spec, Junie writes the tests, the tests fail, Junie writes the code, the tests pass, Kanechiii reviews it, GitHub checks it and Kanechiii merges it"></p>

**Junie wrote the heart of the game first.** Before there was a cat on the screen, Junie CLI wrote the scoring rules that decide what every save is worth and when the cat changes its mood.

1. **Kanechiii decided.** One idea out of four, one small task, and a written spec with exact names, numbers and examples.
2. **Junie wrote six tests first.** They failed, as they should, because the code did not exist yet.
3. **Junie wrote the scoring code and checked it.** It ran the full test suite and the build itself. Everything passed, and the code needed no fixes.
4. **Kanechiii stayed in charge.** Junie was not allowed to commit. Kanechiii reviewed the work, committed it, and GitHub tested it again before the merge.

Those two functions, `moodFor` and `savePoints`, still run in every round, exactly as Junie wrote them. The rounds, music, signs and balance were all built on top of them.

| JETBRAINS TOOL | WHAT IT DID |
| --- | --- |
| **Junie CLI** (JetBrains) | **Test writing:** the tests for the scoring and mood rules, in `tests/score.test.ts`<br>**Code editing:** the rules themselves, in `src/game/score.ts`<br>**Code checks:** ran the tests before and after the code, then the build<br>**Fixing and notes:** corrected its own missing test file and wrote down what happened |
| **DataGrip** (JetBrains) | The booth database is designed to be read in it, with views and queries for organisers. It wrote no code |

The parts of the game that are not named here were made without JetBrains tools. The full story, with the real prompt, the mistake Junie made and what we learned, is in **[AI_SHOWCASE.md](AI_SHOWCASE.md)**.

<h2 align="center">LICENCE</h2>

<p align="center">Trophy Cat is under the <a href="LICENSE">MIT licence</a>.</p>

## DISCLAIMER

- This is an entry for the Cloud9 x JetBrains hackathon, not an official Cloud9 or JetBrains game. Neither company owns or endorses it.
- Names and logos of products and companies belong to their owners, and the MIT licence does not cover them. `third-party/README.md` lists every item that is not ours. QR Code is a registered trademark of DENSO WAVE. Every trophy, team, place and award in the game is made up.
- The recording and most snapshots show the real game with a scripted player. Scores named Sample are examples.
- The difficulty was tuned with simulated players, and not yet with a crowd of real visitors.
