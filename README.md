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

<p align="center"><a href="https://github.com/Kanechiii/trophy-cat/releases/latest"><img src="docs/media/download.gif" width="520" alt="Download the game"></a></p>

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

![Five pictures from a phone: the page that asks to turn it, the first page, a round, the settings and the result](docs/media/phone.png)

**On a phone.** The online game asks to be turned, fills the screen where the browser allows it, and is played with a finger. It is made for a computer first.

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

Every asset was drawn for this game, on one pixel grid and with one palette of 26 colours. `art/README.md` lists every sheet and clip.

### THE CAT

| ASSET | WHAT IT IS FOR |
| --- | --- |
| <img src="docs/media/assets/cat-idle.png" width="160" alt="The white and black cat sits and looks at the player"><br>**The cat** | Walks the shelf and looks the player in the eye before every trick |
| <img src="docs/media/assets/cat-push.png" width="160" alt="The cat pushes a star trophy with its paw"><br>**The push** | The real thing. The trophy leaves the shelf, and now a click saves it |
| <img src="docs/media/assets/cat-bluff.png" width="160" alt="The cat sits back with a smug look"><br>**The bluff** | It reached and held, but never pushed. A click now costs points |
| <img src="docs/media/assets/cat-tail.png" width="160" alt="The cat stretches its tail out to one side"><br>**The tail sweep** | Knocks off a trophy on one side while the cat looks to the other |
| <img src="docs/media/assets/cat-leap.png" width="160" alt="The cat jumps with all four legs stretched"><br>**The leap** | Moves the danger across the shelf in half a second. Runs in Zoomies drop up to three trophies |
| <img src="docs/media/assets/cat-stomp.png" width="160" alt="Boss Cat with one paw raised high"><br>**The stomp** | One paw makes the whole shelf shake, the other drops two or three trophies at once. Only Boss Cat does it |
| <img src="docs/media/assets/cat-nap.png" width="160" alt="The cat sleeps with closed eyes"><br>**The nap** | Shows that the booth is free. In a round, it is sometimes a trap |
| <img src="docs/media/assets/cat-front.png" width="160" alt="The cat jumps at the player with both paws up"><br>**The visitor** | While nobody plays, it jumps off the desk to the glass of the screen, follows the mouse pointer and slaps at it. A click sends it back to the desk, and the round begins |
| <img src="docs/media/assets/cat-offended.png" width="160" alt="The cat frowns with flat ears"><br>**The offended cat** | Tells the player that the click came too early |
| <img src="docs/media/assets/cat-eyes.png" width="160" alt="Two blue eyes in the dark"><br>**The glowing eyes** | Stay bright when the room goes dark, so the cat can still be read |
| <img src="docs/media/assets/cat-boss.png" width="160" alt="The cat with red eyes, a crown, a spiked collar and a red aura"><br>**Boss Cat** | The final boss, with a crown, red eyes and an aura that surges in the finale |

### THE TROPHIES

| ASSET | WHO GETS IT | WHAT IT IS FOR |
| --- | --- | --- |
| <img src="docs/media/assets/trophy-silver-cup.png" width="144" alt="A silver cup with a blue paw"><br>**Silver cup** | Below 22,000 points | One of four plain trophies. The player wins it, and it joins the shelf for the next players to save |
| <img src="docs/media/assets/trophy-star.png" width="144" alt="A silver star with a blue gem"><br>**Star** | Below 22,000 points | A plain trophy to win and to save. It rings brighter than the cup |
| <img src="docs/media/assets/trophy-yarn.png" width="144" alt="A blue ball of yarn on a trophy stand"><br>**Yarn trophy** | Below 22,000 points | A plain trophy to win and to save. Easy to mix up with the yarn ball that costs points |
| <img src="docs/media/assets/trophy-fish.png" width="144" alt="A blue fish on a trophy stand"><br>**Fish** | Below 22,000 points | A plain trophy to win and to save. It sounds like stone |
| <img src="docs/media/assets/trophy-winged-paw.png" width="144" alt="A paw medal with two white wings"><br>**Winged paw** | From 22,000 points | One of four grand trophies. They are taller, so the queue sees that a strong player was here |
| <img src="docs/media/assets/trophy-statue.png" width="144" alt="A white statue of a sitting cat"><br>**Cat statue** | From 22,000 points | A grand trophy to win and to save. It sounds like heavy stone |
| <img src="docs/media/assets/trophy-grand-cup.png" width="144" alt="A tall cup with a cat on its lid"><br>**Grand cup** | From 22,000 points | A grand trophy to win and to save. It has the deepest ring of all |
| <img src="docs/media/assets/trophy-cat-tree.png" width="144" alt="A small cat tree on a trophy stand"><br>**Cat tree** | From 22,000 points | A grand trophy to win and to save. It sounds like wood |
| <img src="docs/media/assets/trophy-golden.png" width="144" alt="A sparkling golden cup"><br>**Golden trophy** | Nobody keeps it | Appears once in every round. A save pays double and 1,500 points on top, and an early click costs four times as much |
| <img src="docs/media/assets/trophy-plasters.png" width="144" alt="The silver cup with plasters on it"><br>**Plasters** | Trophies that were dropped | Show how often a trophy hit the floor today. More drops, more plasters |
| <img src="docs/media/assets/trophy-gauze.png" width="144" alt="The star wrapped in white gauze"><br>**Gauze** | Trophies that were dropped | The other kind of bandage. Each trophy keeps its own kind all day |

### THE CLOCK AND THE TOY

| ASSET | WHAT IT IS FOR | WHAT A CLICK DOES |
| --- | --- | --- |
| <img src="docs/media/assets/clock.png" width="144" alt="A round blue alarm clock that shows 43"><br>**The clock** | Shows the time left, and turns red for the last ten seconds. The cat knocks it down seven times in a round | Adds 2 to 6 seconds. If it lands, the time is hidden for 5 seconds |
| <img src="docs/media/assets/toy-mouse.png" width="144" alt="A white toy mouse with a pink tail"><br>**Toy mouse** | A gift from the cat at the start of most moods, and now and then later | Pays 150 points, times the mood |

### THE DISTRACTIONS

| ASSET | FALLS FROM | A CLICK COSTS | WHAT IT IS FOR, AND WHAT GIVES IT AWAY |
| --- | --- | --- | --- |
| <img src="docs/media/assets/yarn.png" width="144" alt="A pink ball of yarn with a loose thread"><br>**Yarn ball** | Cheeky | 50 x mood | Bounces on the shelf to tempt an early click. It is pink and has no stand, unlike the yarn trophy |
| <img src="docs/media/assets/glass.png" width="144" alt="A glass of water with a red straw"><br>**Drinking glass** | Scheming | 100 x mood | Falls just like a trophy, then leaves a puddle. It has a straw |
| <img src="docs/media/assets/cactus.png" width="144" alt="A green cactus in a pot"><br>**Cactus** | Scheming | 100 x mood | Bursts into prickles when clicked, and the cat hisses. Nothing else in the game is green |
| <img src="docs/media/assets/fishbowl.png" width="144" alt="A round fishbowl with a red toy fish"><br>**Fishbowl** | Scheming | 100 x mood | Makes the largest splash. The fish is a wind-up toy and hops off unhurt |
| <img src="docs/media/assets/papers.png" width="144" alt="Three loose sheets of paper"><br>**Stack of papers** | Zoomies | 75 x mood | Swings from side to side and pulls the eye away from the trophies |
| <img src="docs/media/assets/alarm.png" width="144" alt="A ringing red alarm clock with hands"><br>**Red alarm clock** | Boss Cat | 150 x mood | Pretends to be the good clock. It is red, has hands and rings |
| <img src="docs/media/assets/cardboard.png" width="144" alt="A flat trophy cut out of cardboard and held by tape"><br>**Cardboard trophy** | Boss Cat | 150 x mood | Pretends to be a trophy. It is flat, taped and has no shadow on the floor |

Leaving a distraction alone costs nothing. The mood is worth x1 to x5.

### THE PLACES

| ASSET | WHAT IT IS FOR |
| --- | --- |
| <img src="docs/media/assets/place-room.png" width="240" alt="A blue room with two windows and bunting"><br>**First room** | A calm living room with clouds behind the windows |
| <img src="docs/media/assets/place-aquarium.png" width="240" alt="Large windows into the sea"><br>**Aquarium** | A whale, a school of fish and jellyfish drift past |
| <img src="docs/media/assets/place-rooftop.png" width="240" alt="A rooftop at sunset with a skyline and a balloon"><br>**Sunset rooftop** | Lights, a skyline and a hot-air balloon |
| <img src="docs/media/assets/place-space.png" width="240" alt="A space ship with planets behind its windows"><br>**Space ship** | A rocket, a satellite and a rock float by |
| <img src="docs/media/assets/place-train.png" width="240" alt="A red train carriage with snowy mountains outside"><br>**Snow train** | The mountains slide past while the train rolls |
| <img src="docs/media/assets/place-arena.png" width="240" alt="An arena with two teams of five and a crowd"><br>**Esports arena** | Two made-up teams and a crowd that cheers, gasps and claps |
| <img src="docs/media/assets/place-ruins.png" width="240" alt="The rooftop in ruins under a red sky, with Boss Cat"><br>**The finale** | Every place gets tougher with the cat and ends in ruins, so the last 20 seconds feel like a boss fight |

The game picks one of the six places at random for each round, so the queue sees something new. The shelf and the click areas are the same in all of them.

### SIGNS AND EFFECTS

| ASSET | WHAT IT IS FOR |
| --- | --- |
| <img src="docs/media/assets/sign.png" width="328" alt="Heavy red comic letters with the words Boss Cat, x5 and Spot the fakes"><br>**Mood titles** | Slam into a manga page that announces a new mood and what a save is worth now |
| <img src="docs/media/assets/combo.png" width="328" alt="The golden word Combo with the number 27"><br>**Combo** | Counts saves in a row, from three on. It turns pink, red and gold |
| <img src="docs/media/assets/points.png" width="328" alt="The golden number +2,679"><br>**Points** | Rise in gold when points are won, and sink in red when they are lost |
| <img src="docs/media/assets/catch-ring.png" width="328" alt="A white ring behind a tilted star trophy"><br>**Catch ring** | Confirms a save the moment it happens |
| <img src="docs/media/assets/landing-mark.png" width="328" alt="Three shadows that grow from small to large"><br>**Landing mark** | Grows on the floor below a falling trophy, so the game works without sound |
| <img src="docs/media/assets/splash.png" width="328" alt="A splash of water over a puddle"><br>**Water** | Splashes and dries when the glass or the fishbowl lands |
| <img src="docs/media/assets/prickles.png" width="328" alt="A green burst with white prickles"><br>**Prickles** | The answer to a click on the cactus |
| <img src="docs/media/assets/toy-fish.png" width="328" alt="A red tin fish with a turning key, twice"><br>**Wind-up fish** | Jumps out of the fishbowl and flops away |
| <img src="docs/media/assets/feelings.png" width="328" alt="Pink hearts, an angry mark and two letters Z"><br>**Hearts, huff and snore** | Show what the cat feels: happy, annoyed or asleep |

### SCREENS AND BUTTONS

| ASSET | WHAT IT IS FOR |
| --- | --- |
| <img src="docs/media/assets/title.png" width="328" alt="The words Trophy Cat with the cat looking over them"><br>**Title** | Names the game on the first page |
| <img src="docs/media/assets/buttons.png" width="328" alt="The Play button and the question mark"><br>**Menu buttons** | Start the game, or open the help. Settings and Credits look the same |
| <img src="docs/media/assets/corner-buttons.png" width="328" alt="A gear and a speaker"><br>**Corner signs** | The gear opens the menu during a game. The speaker shows for a moment when M turns the sound off or on |
| <img src="docs/media/assets/birds.png" width="328" alt="A blue and a pink bird flying to the right, and a startled pink one"><br>**Birds** | Cross the sky of the first page. A click startles one, and it leaves a few feathers |
| <img src="docs/media/loading.gif" width="328" alt="The cat running after the golden trophy"><br>**Loading screen** | The cat chases the golden trophy along a line from 0 to 100 percent |
| <img src="docs/media/turn.gif" width="328" alt="A phone that turns on its side, with the golden trophy on its screen"><br>**Turn your phone** | Asks a player to turn a phone that is held upright |
| <img src="docs/media/assets/cursor.png" width="328" alt="A white arrow inside a golden ring"><br>**Pointer and click ring** | Shows where the mouse is and that a click was seen. The demo uses it too |
| <img src="docs/media/assets/finger.png" width="328" alt="A white hand with one finger up, inside a golden ring"><br>**Finger** | Takes the place of the pointer on a phone, in the help and the demo |
| <img src="docs/media/assets/controls.png" width="328" alt="Two small pictures: a mouse, and arrow keys with the space bar"><br>**Controls** | Let the player choose between the mouse and the arrow keys |
| <img src="docs/media/assets/card.png" width="328" alt="An empty white card with a golden medal"><br>**Trophy card** | Stands beside a trophy on the waiting screen, with the rank, name, points and saves of its player |
| <img src="docs/media/assets/take-home.png" width="328" alt="Three steps on a phone: it scans a code, the card slides up, and the card is there"><br>**Take it home** | Shows how to get the trophy card onto a phone, beside a QR code that the game draws for each player |
| <img src="docs/media/assets/medals.png" width="328" alt="A gold, a silver and a bronze medal"><br>**Medals** | Mark the first three places on every leaderboard |
| <img src="docs/media/assets/paws.png" width="328" alt="Four blue paws and one pale paw"><br>**Paws** | Rate a round from one to five |
| <img src="docs/media/assets/goal.png" width="328" alt="A white bar with a small trophy and the word Goal"><br>**Booth goal** | Fills up as all visitors together save 1,000 trophies |

The arena also shows the Cloud9 logo, as the official file and unchanged. All music and sound is made by code, so it has no files. `docs/sound.md` explains it.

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

| TOOL | WHAT IT DID |
| --- | --- |
| **Junie CLI** (JetBrains) | **Test writing:** the tests for the scoring and mood rules, in `tests/score.test.ts`<br>**Code editing:** the rules themselves, in `src/game/score.ts`<br>**Code checks:** ran the tests before and after the code, then the build<br>**Fixing and notes:** corrected its own missing test file and wrote down what happened |
| **DataGrip** (JetBrains) | The booth database is designed to be read in it, with views and queries for organisers. It wrote no code |
| **Claude** (Anthropic) | Helped to write the spec, and wrote most of the other code, the art and the sound under Kanechiii's direction |

The full story, with the real prompt, the mistake Junie made and what we learned, is in **[AI_SHOWCASE.md](AI_SHOWCASE.md)**.

## TESTED

- 879 automatic tests cover the rules, the booth program and the database.
- Every change is checked on real Windows, Mac and Linux machines. The app is installed, opened, given a round to save and closed again.
- Before the web page changes, Chrome plays a whole round on the new files, also with a bad connection. Afterwards it plays the round again on the live page.
- The online game is also played on three pretend phones: turned, tapped, paused and turned back. Real phones may still differ.
- On all three systems the QR code is read from the screen while the network is off. The card then opens in Chrome as an Android phone and in WebKit, the engine of Safari, as an iPhone. These are pretend phones, not real ones.
- On Windows the setup file is also updated and removed, and a saved round has to survive that. The Mac app is checked on an Apple chip and on an Intel chip.
- The Mac and Linux apps are also checked in Safari and Firefox, for computers without Chrome or Edge.
- A full round was played with the network cut off, and it was saved in the database.
- The difficulty was tuned with simulated players of different skill.

## WHERE THINGS ARE

| FOLDER | CONTENTS |
| --- | --- |
| `src/game` | The rules, with no drawing code |
| `src/scenes` | What appears on the screen |
| `src/sound` | Music, effects and volumes |
| `src/art` | Loads and places the sprites |
| `src/card`, `card` | The page that shows a trophy card on a phone |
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
| Node.js, inside the apps | nodejs.org | MIT, with the licences of its parts in the app |
| NSIS, which makes the Windows setup file | nsis.sourceforge.io | zlib/libpng |
| obscenity, the word filter for nicknames | `obscenity` on npm | MIT |
| uqr, which makes the QR codes | `uqr` on npm | MIT |
| jsQR, which reads them in the tests and is not part of the game | `jsqr` on npm | Apache 2.0 |
| Playwright, which tests the web page and is not part of the game | `playwright-core` on npm | Apache 2.0 |
| Cloud9 logo | Cloud9's own unchanged file, see `third-party/cloud9` | Cloud9's trademark, not covered by MIT |
| GitHub mark | GitHub's own unchanged file, see `third-party/github` | GitHub's trademark, not covered by MIT |

## DISCLAIMER

- This is an entry for the Cloud9 x JetBrains hackathon, not an official Cloud9 or JetBrains game. Neither company owns or endorses it.
- Names of products and companies belong to their owners. QR Code is a registered trademark of DENSO WAVE. Every trophy, team, place and award in the game is made up.
- The recording and most snapshots show the real game with a scripted player. Scores named Sample are examples.
- The difficulty was tuned with simulated players, and not yet with a crowd of real visitors.
