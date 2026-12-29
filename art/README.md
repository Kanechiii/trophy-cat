# Trophy Cat art set

All sheets and clips load and play in Phaser 4.3.0.

Every `.png` sheet has a `.json` beside it with its cell size, pivot, clips, loops and event frames. The three room layers are single pictures.

| Files | Clips |
|---|---|
| `cat_right`, `cat_left` | idle (in `cat_right`), reach, hold, push, fake |
| `cat_moods` | nap, wake, doze_off, doze, offended (false click), purr (gift), boss_rise, boss, arrive (landing after a run), stomp (one paw, then the other; `first_paw` and `second_paw` in the JSON say when they land) |
| `cat_tricks` | tail_right, tail_left, nap_push_right, nap_push_left, run_right, run_left, leap_right, leap_left |
| `cat_front`, `cat_front_paws`, `cat_front_glass` | the cat close up on the waiting screen: watch_0 (far left) to watch_4 (far right), land, come and back (eight sizes between the desk and the glass, picked by distance), tap and swat for each side, sniff, slide. Drawn at every size in `front.py`, never scaled |
| `glass_print`, `glass_breath` | what it leaves on the glass: a paw print that fades, and its breath |
| `cat_..._eyes` | only the eyes, on exactly the same frames as the matching cat sheet, for lights off |
| `trophy_silver_cup`, `trophy_star`, `trophy_yarn`, `trophy_fish`, `trophy_gold_cup` | still, wobble, tumble, saved, broken. The gold cup is the golden trophy that appears once in a round |
| `trophy_winged_paw`, `trophy_statue`, `trophy_grand_cup`, `trophy_cat_tree` | the same clips, taller and grander. Original cat ideas, not real event trophies |
| `trophy_..._worn1` to `_worn4` | the same nine trophies with plasters after being dropped. See Dropped trophies |
| `trophy_..._gauze1` to `_gauze4` | the same nine trophies wrapped in one long white strip of gauze |
| `toy_mouse` | still, wiggle, tumble |
| `glass` | still, tumble. The drink that costs points |
| `yarn`, `cactus`, `fishbowl`, `papers`, `alarm`, `cardboard` | still, tumble. The other things that cost points, drawn in `distractions.py`. The yarn also has squash and stretch, the papers swing in their tumble, and the alarm clock rings in its own |
| `pops` | what is left of the yarn, cactus, fishbowl, alarm clock and cardboard |
| `boom` | out. The cactus goes off |
| `splat` | small, large. Water on the floor, the puddle, and how it dries. The pivot is on the floor |
| `drops` | fall. Three sizes of water |
| `toy_fish` | flop. The wind-up fish out of its bowl |
| `wave` | out. The fishbowl's water runs along the desk |
| `paper` | sail, turn, flat. One loose sheet that swings, turns over, or lies on the floor |
| `clock` | tick, ring, tumble. The timer the cat can push off. The game writes the time on its face |
| `digits` | ink, red. Numbers 0 to 9 for the clock's face |
| `digits_small` | ink. Numbers 0 to 9 and a colon, for minutes and seconds on the clock |
| `gear` | still. The settings button |
| `bird_blue`, `bird_pink` | fly and flee for each side, feathers. The birds of the landing page, drawn in `birds.py` for both sides, so the light stays at the upper left |
| `effects` | dust, catch_ring, impact, sparkle, zzz, hearts, huff, splash (the glass breaks), landing_mark (a floor shadow, frame 0 far to frame 5 close) |
| `letters` | 47 characters and a space, in dark and white. The order is in the JSON |
| `panels` | white, blue, dark, red. Nine-slice, 8 pixel border |
| `sound` | on, off. Shows for a moment when M turns the sound off or on |
| `cursor` | up, down. The arrow for the player's mouse and the demo, the same as in `help_show`. The pivot is its tip |
| `click_ring` | out. The ring that runs outwards from a click |
| `finger` | up, down. The hand that takes the pointer's place on a phone. The pivot is the tip of its finger |
| `controls_mouse`, `controls_keys` | the two choices in the Controls popup, one loop each at 15 frames a second |
| `board`, `board_new` | the leaderboard for the waiting screen (open, still, close), and the strip behind the newest player. `src/art/leaderboard.ts` has every position |
| `crowd_board`, `crowd_row`, `crowd_card` | the second screen: today's eight best, the strip behind the newest player's row, and the last player's card in the colour of the rank |
| `goal` | the panel of the waiting screen with the booth goal, as big as the leaderboard |
| `goal_bar`, `goal_bar_small`, `goal_fill` | the same goal in one line, for the result and the second screen, and the slices that fill it |
| `result_goal` | the gold ribbon over the heading of today's best, for the points to the next place |
| `result_report` | the other side of the result card, with room for four numbers, their bars and the skill title |
| `take_home`, `take_home_phone`, `take_home_mark`, `take_home_title` | Take it home: the panel with a white field for the QR code, the phone that shows how it works, the small phone on the button, and the gold field on the card page for phones. The game draws the code |
| `result_card`, `result_board`, `result_row` | after a round: the player's card in the colour of the rank, today's best, and the strip behind the player's row |
| `combo`, `combo_digits` | the lettering for saves in a row: pop, hold and gone in blue, pink, red and gold, and its numbers |
| `points_edge`, `points_gold`, `points_red`, `points_blue` | chunky numbers, 9 pixels apart, with `, - + X` and a star (`*`). The edge lies behind the coloured one |
| `card`, `card_tail` | the card beside a trophy: open, still and close in gold, silver, bronze and plain. The pointer is separate, so the card can stay off the cat |
| `medals`, `medals_small`, `icons` | medals with room for the rank, and points, saved, combo, reaction, paw_on, paw_off |
| `room_1_sky`, `clouds`, `room_2_wall`, `bunting`, `room_3_shelf` | back to front. The windows in the wall are clear, so clouds move behind them |
| `place_<name>_...` | the other places. See Places |
| `sign_...` | the words on the manga page for a tougher cat: `pop`, `hold`, `gone` (cut in two along the page's slant). The words are part of the picture, drawn in `source/signs.py`. The page itself is drawn by `src/art/page.ts` |
| `page_clouds` | left, right. The two corners of that page |
| `sign_start`, `sign_demo`, `sign_fall` | the messages on the waiting screen and at the start of a round, with the same clips |
| `sign_time` | the message when time is up, with the same size and clips |
| `bold_ink`, `bold_white`, `bold_blue` | heavy letters, 8 pixels apart, with the same characters as `letters` |
| `title`, `puff`, `menu_...`, `page_...` | the landing page: the title, a loose cloud to click, the buttons, and the pages for Credits and help. `src/art/landing.ts` has every position |
| `help_show` | the moving part of the help page, one loop: a push, a click that saves the cup, and a bluff. 15 frames a second |
| `sign_start_keys`, `sign_fall_keys`, `help_show_keys` | the same for players who use the arrow keys and Space, with the same sizes and clips |
| `sign_start_touch`, `sign_demo_touch`, `sign_fall_touch`, `help_show_touch` | the same for phones, where a finger taps |
| `menu_github`, `menu_repo` | the two buttons for Credits, to the account and to the repository. The left side is free for GitHub's own icon, which is never redrawn |
| `src/loading/art.png` | the small sheet of the loading screen and of the page that asks to turn a phone, made by `loading.py` from finished frames and `turn.py`. It goes into the page itself |
| `landing_sky`, `cover_...` | the sky, and three layers of cloud that close over the page and part to both sides |
| `cat_..._boss`, `cat_..._boss_eyes` | Boss Cat: red eyes, a crown and a spiked collar, on the same frames as the plain sheets |
| `..._m2` to `..._m5` | every place, wall and shelf in the look of a tougher mood: evening, night, storm, red alert. Same size and holes. `src/art/places.ts` picks them |
| `boss_aura` | the aura round Boss Cat, on the cat's own pivot: rise, burn, surge (finale), run_right, run_left |
| `aftershock` | stones and dust, 240 wide and repeating: burst, dust |
| `..._m6` | walls and desks in ruins, for the finale. The desk's surface stays level. `src/art/stages.ts` has the rest |
| `mood_air` | rising sparks (few, many, finale) |

## Using it in Phaser

Made for Phaser 4 (checked with 4.3.0, MIT licence). Every sheet's `.json` is a Phaser atlas with frame names, positions, durations and pivots, plus the clip, event and click data. `sheets.json` lists everything to load.

- Game settings: `width: 480, height: 270, pixelArt: true, roundPixels: true`, and a whole-number zoom.
- `tools/art-pack.ts` puts all of it into two files for the page, `src/art/packed.ts` adds them, and `src/art/sprites.js` creates the clips and the letter fonts, and tells you when a trophy really leaves the shelf. The top of the file shows how.
- Clips are named `sheet/clip`, such as `trophy_star/wobble`, because the trophies share clip names. Frames are named `clip_number`, such as `push_right_4`.
- Pivots are applied for you. Place the cat with y on the shelf line. Place a trophy by its middle, 22 pixels above that line.
- `panels` work with `this.add.nineslice` without extra numbers. For the letters, use `setLetterSpacing(-2)`.
- Never scale or rotate a sprite in code. Use the drawn frames, so the pixels stay square.

## Playing the clips

- 20 frames a second.
- Push: reach, hold (loop as long as the game wants), push. Bluff: reach, hold, fake. Fake nap: doze_off, doze (loop), nap_push, wake.
- `trophy_leaves_shelf` in the JSON is the frame where a real fall starts. Open the click window there.
- `tail_right` knocks off the trophy on the right while the cat looks left.
- The target trophy stands 58 pixels left or right of the cat's pivot. The shelf's standing line is 1 pixel below the top of `room_3_shelf`; in the preview that is y = 166.
- `tumble` is one clockwise turn in 16 steps. For a fall to the left, play it backwards. Pick the frame from the angle instead of rotating the sprite.
- Running moves about 7 pixels a frame.
- Lights off: darken everything, then draw the eyes sheet and any falling trophy on top at full brightness.

## Dropped trophies

A trophy that has never been dropped always uses its plain sheet. Count the drops of each trophy, and swap the sheet when it comes back to the shelf:

| Drops | Level | Plasters, `_worn` | Gauze, `_gauze` |
|---|---|---|---|
| 0 | plain sheet | clean | clean |
| 1 or 2 | 1 | one, on that trophy's weak spot | one turn round the trophy |
| 3 to 5 | 2 | a second one somewhere else | a wider wrap |
| 6 to 9 | 3 | a third, and handles, tails or wings | wider still, on to other parts |
| 10 or more | 4 | nearly every part patched | wrapped almost all over |

![Every trophy clean, then with plasters at each level, then with gauze at each level](bandages.png)

- Every bandage is placed for its own trophy in `PLASTERS` and `GAUZE` in `source/trophy.py`: across a star's arm, round the fish's tail, over the statue's forehead. It bends with the surface and goes out of sight behind the edge. `build.py` fails if one changes the trophy's outline.
- `bandageFor(name)` in `src/game/shelf.ts` picks plasters or gauze from the player's made-up name. It looks random but never changes during the day. The golden trophy is always clean in the game.
- `wornSheet(scene, 'trophy_star', drops, 'gauze')` in `src/art/sprites.js` gives the right sheet name. The limits are in `worn_from_drops` in the JSON.
- Only a trophy that hits the floor counts. A saved trophy keeps the look it had.
- The counts stay for the day. The golden trophy has none: it only takes the place of a player's trophy for a moment, and dropping it damages neither.
- The clips, pivots and click areas are the same at every stage.

## Places

![The six places: first room, aquarium, sunset rooftop, space ship, snow train and arena](places.png)

`src/art/places.ts` lists the layers of each place, and `RoomScene.show(place)` swaps them. They are drawn in `source/places.py`. To look at one, add it to the address, such as `?place=arena`.

- Every place has a `_back`, a `_wall` with clear holes, a `_shelf` and a `_top` loop. The shelf surface, the seven spots and the floor line are the same everywhere, so the rules and click areas never change.
- All pictures join sideways every 480 pixels. The top 20 rows repeat upwards and rows 254 to 269 repeat downwards.
- The arena wall must not repeat, or there would be more than two teams. Wide windows use `place_arena_side` beside it.
- Nothing in the background has a dark outline. That is kept for the cat and trophies. The wall stays plain behind the shelf and below it.
- `lightOf(place)` is a very pale colour for tinting the cat and trophies.
- Every place is made up. The arena, its two teams and their paw and fish signs copy no real game, team or venue.

## Click areas

The numbers are in `click_area` in each trophy's JSON, in game pixels from the pivot. They are the same for every trophy, so no award is harder to save than another.

- Falling trophy: a circle, radius 36. It covers every pixel of every trophy at every angle, with at least 6 to spare.
- Trail: also accept a click inside the same circle at any place the trophy was in the last 0.10 seconds.
- Standing trophy (false click): a box 32 wide and 44 tall, smaller than most of the art, so grazing one costs nothing.
- Test falling trophies first. If two overlap, take the nearest middle.
- A miss within 60 pixels of a falling trophy is never a false click, even on top of its neighbour.
- Hold a false click for 0.10 seconds before judging it. If that same trophy starts to fall in that time, ignore the click: no points and no penalty.
- Clicks on empty space do nothing. The toy mouse uses radius 28, the clock radius 36, and the seven distractions radius 20, where a click costs points.
- Do not use the sprite's outline or `pixelPerfect` input for clicks.

`python source/click_check.py` compares these areas using pretend players. Those players are assumptions, so real playtests should confirm the numbers.

## Style lock

One pixel is one pixel at 480 x 270. One-pixel dark outline on characters and objects. Light from the upper left, about three tones per material. 26 colours, all in `source/pixelkit.py`. The three greens are only for the cactus. Gold is for whatever is worth the most, such as points, first place and the golden trophy.

`python source/build.py` redraws and checks every sheet (needs numpy and Pillow). It fails if art touches a cell edge, a colour is off the palette, a loop jumps, or a sheet is too big. `python source/report.py` then makes the picture above the event report, `booth/report.png`, and `python source/readme.py` cuts the pictures for the asset tables in the [main README](../README.md#game-assets) and makes `places.png`.

## Source and licence

Original art, drawn as code by Claude (Anthropic) for this project on 2026-12-27 (Manila), under Kanechiii's direction. No image generator, stock art or third-party sprites. Real esports trophies are not copied: the Category 3 rules and Riot's policies ask for original artwork. The letters are drawn for this project too. The licence is [MIT](../LICENSE), like the rest of the game.
