# Trophy Cat design

These are working choices. Numbers marked * are first guesses that playtests should change.

## The idea

A cat walks along a shelf, looks you in the eye and pushes a trophy off. **Click a trophy only when it falls.** Everything else is the cat trying to make you break that rule. Every player wins a trophy, and it joins the shelf for later players to save.

It must work for one person or a whole queue, need no gaming knowledge or tutorial, and stay comfortable for shy players: no talking, typing or public failure.

## A round

The landing page comes first: a sky with the title, Play, Settings, Credits and a question mark for help. Birds and loose clouds cross the sky, and a click startles the one and bursts the other. Before it comes the loading screen: a line that fills from 0 to 100 percent, with the cat running along it after the golden trophy. Its clouds close when everything is ready, and part again on the landing page. Play closes the clouds over it, then they part to both sides and show the waiting cat. After 30 seconds* without a mouse move they part by themselves. Exit in the pause menu brings the page back. The next player at a booth does not see it, so a round is still one click away.

1. The cat naps. "Save the trophies. Don't trust the cat." Click to start.
2. The first push is slow and obvious, so it teaches the rule.
3. The round lasts 2 minutes, and catching the falling clock adds time: up to 30 seconds, so never more than 2:30. With the start and the result it stays under three minutes. Every player meets all five moods, and the last 20 seconds are a finale.
4. Results: the trophy with a silly award, points, trophies saved, the best combo and the typical reaction time, beside today's best six. A gold ribbon over the list says how many points were missing to the next place, or that the player is first. Samples are not on this list. After five seconds* the card turns over and shows the skill report: the fastest and the typical reaction, the accuracy, the bluffs spotted, and a skill title such as Ice Cold Paws. There are nine titles, all of them kind. Below both cards, the trophies of this player go into the booth goal, a bar of 1,000* that everybody fills together. When it is full, confetti falls and the next thousand starts. Accuracy is the share of clicks, or presses of the save key, that caught a trophy or the clock.
5. **Take it home** turns today's best over and shows a QR code for 45 seconds*. A phone that scans it opens the player's card on the game's website, where one button saves it as a picture. Nobody has to: it is one of three buttons.
6. After 16 seconds*, or a click, the cat goes back to sleep for the next player. While the code shows, only a button does that.

While the cat naps, today's five best players stay up for 8 seconds*. Then the cat wakes up, jumps off the desk to the glass of the screen and plays there for about 11 seconds*: it follows the mouse pointer with its eyes, taps on the glass, slaps at the pointer and presses its nose flat. With a mouse that lies still, it looks around by itself. The booth goal comes next, then a second visit, and then each trophy on the shelf shows a card with its player's rank, name, points and trophies saved, the best player first. The newest player is always on the list and on the shelf, and so are today's three best. The five paws grow with the score*: 7,000, 14,000, 22,000 and 33,000 points. After one round of all that, the cat plays by itself for 25 seconds while a pointer shows how to save trophies. It is labelled as a demo, and nothing in it is scored or damaged. A click starts a real round at any time. If the cat is at the glass then, it turns round and is back on the desk in 0.4 seconds, before it does anything in the round.

While the cat is Curious, every fall shows "CLICK!" or "!" above the trophy. From Cheeky on that help is gone. Every fall in every mood still tips the trophy off the shelf with a growing mark on the floor below it, and a finished bluff says "Just kidding!", so the game works without sound.

## Moods

A mood starts at its time, or sooner with enough points, and never drops during a round. So a slow player meets every mood and a strong one meets them earlier.

| Mood | Starts by* | Or from score* | Points | Fall time* | What is new |
| --- | --- | --- | --- | --- | --- |
| Curious | 0:00 | 0 | x1 | 1.50 s | Single pushes. After the first one, a trophy may shake when the cat walks past |
| Cheeky | 0:16 | 600 | x2 | 1.20 s | Bluffs, double pushes, the toy mouse gift, the yarn ball. A second trophy shakes while the cat holds the first, and never falls |
| Scheming | 0:36 | 2,100 | x3 | 1.05 s | The room dims, the cat leaps across the desk, the drinking glass, cactus and fishbowl, tail sweeps, fake naps. The second trophy that shakes falls half of the time, at the same moment as the first |
| Zoomies | 1:00 | 5,600 | x4 | 0.95 s | The cat runs the shelf, shakes every trophy it passes and drops up to three. The stack of papers |
| Boss Cat | 1:24 | 11,500 | x5 | 0.90 s | The stomp. A red-eyed boss with a heartbeat, and falls that speed up for a player on a long combo. The red alarm clock and the cardboard trophy |
| Finale | 1:40 | | x5 | 0.80 s | Opens with a stomp. Hardly a pause, no clock trick or nap, and up to four trophies in the air |

- Once in every round, at a random moment* between 40 and 84 seconds, one trophy turns to gold and sparkles. The cat goes for it at once, and half of the time it bluffs first. The trophy falls once, and then the player's own trophy is back in its place, without any new damage.
- Inside a mood the cat warms up: falls, pauses and its running slide toward the next line of the table, so it gets harder all the time.
- A manga page with speed lines announces every new mood and the finale: the name, what a save is worth now and one short line. It is about half as wide as the game and sits below the shelf in the middle, so the trophies and the cat stay in view. It is gone after 1.1 seconds*. The clock waits for it, and clicks cost nothing.
- The page only comes when nothing is about to drop. When a mood is due, the cat finishes the trick it is in, then sits still until no trophy, clock or toy mouse is left to deal with. So a mood can start up to about 5 seconds after its time in the table. Each page hits harder than the one before. It never flashes more than three times in a second, which `tests/cutin.test.ts` measures. The times are in `src/game/cutin.ts`.
- Each mood opens with a toy mouse to catch, then shows its new trick.
- From Scheming to the end the cat leaps*: it reaches for one trophy, jumps at least three places across the desk in half a second, and at once pushes another one there or bluffs.
- **Fake shakes.** A trophy that shakes wobbles and sounds exactly like one under the cat's paw. It still stands, so a click on it is too early and says "Only shaking!". Only leaving the shelf is a fall. Half* of the trophies the cat walks, runs or leaps past shake for 0.55 seconds*, but never the one it is going for, and none before the first push of a round.
- **The second trophy.** From Cheeky on, the cat holds one trophy while another one shakes, at least two places away. A quarter* of the time it is all a bluff and nothing falls. In Cheeky only the first can fall. From Scheming on both fall together half* of the time, and 60 percent* with Boss Cat.
- **The stomp.** Boss Cat brings one paw down and everything on the desk shakes. 0.4 seconds later the other paw comes down, and two or three trophies, picked at random, start to fall at the same moment while the rest go on shaking. Boss Cat and the finale both open with it.
- Trophies that start to fall together take 16 percent* longer for each extra one, so a quick hand can flick from one to the next and save them all. `tests/shakes.test.ts` plays that hand.
- Seven clocks fall in a round, at fixed moments. A catch adds 3 seconds in Cheeky (two clocks), 5 in Scheming (two), 2 in Zoomies (one) and 6 as Boss Cat (two). The number falls with the clock. All seven make exactly 30, and none falls in the finale, so there is one finale of 20 seconds.
- Times in the table are for a player who catches no clock. Time won makes the mood it is won in longer.
- Boss Cat dares good players: a run of 25 saves makes trophies fall up to 25% faster*. One miss and it is gentle again.
- The place gets tougher with the cat: evening, night, storm, then red alert. The desk gets scratched and spiked, and Boss Cat has red eyes, a crown, a spiked collar and an aura that burns around it. When the finale begins, an aftershock leaves every place and desk in ruins, and the aura surges. The next round starts whole again. It stays the same place all round. One look melts into the next in 0.6 seconds and never flashes.
- The length of the round and the times of the moods are in one place, `src/game/pace.ts`. The times are shares of the round, so a shorter round for a long queue needs one number.

The room dims slowly and never flashes. Falling trophies and the cat's eyes stay bright.

## Scoring

- The time left is on the clock's face, in minutes and seconds and then in big seconds for the last minute. From 10 seconds down it turns red and beats harder every second.
- The gear at the top left pauses a round and opens Settings, with the volumes and full screen in it. It is the only button on the screen during a game. On the first page the Settings button in the middle leads to the same place. Esc opens the menu: resume after 3, 2, 1, restart, settings, or exit to the sleeping cat without a result. A paused round nobody touches for 45 seconds ends.
- Points for a save = (50 + 100 x share of the fall still left + 4 x streak, up to 40) x mood, rounded. The golden trophy pays double and 1,500* on top, so about 2,000 to 3,000. A click before it falls costs four times* as much as usual.
- Toy mouse: 150 x mood. Falling clock: seconds instead of points. If the clock lands, the timer is hidden for 5 seconds.
- Some things only fall to trick people. A click right on one costs points, and one that is left alone costs nothing. Only one is in the air at a time, a round has about nine, and a new one always comes before one the player has seen.

Everything loose stays behind trophies that are falling, so an effect never hides a save.

| Distraction | From | A click costs* | What makes it tricky, and what gives it away |
| --- | --- | --- | --- |
| Yarn ball | Cheeky | 50 x mood | Bounces twice on the desk before it falls, then three times over the floor, pressed flat each time, until it comes undone. Has a loose thread and no stand, unlike the yarn trophy |
| Drinking glass | Scheming | 100 x mood | Falls like a trophy. Has a red straw. The water splashes on the floor and leaves a puddle that dries, clicked or not |
| Cactus | Scheming | 100 x mood | A click sets it off: a green burst with prickles in every direction, and the cat hisses and puffs up |
| Fishbowl | Scheming | 100 x mood | A large splash on the floor, clicked or not, and along the desk after a click. The fish is a tin wind-up toy with a turning key. It jumps out, flops over the floor and hops off unhurt |
| Stack of papers | Zoomies | 75 x mood | Swings from side to side, bends and hangs at the end of each swing, like real paper. After a click the stack comes apart, and loose sheets sail down at both sides of the screen |
| Red alarm clock | Boss Cat | 150 x mood | Looks like the good clock, but is red, smaller, has hands, shakes and rings with waves of noise at its sides, and no number falls with it |
| Cardboard trophy | Boss Cat | 150 x mood | A trophy cut out of a box, held by tape. It turns flat like a card, makes no metal sound and has no shadow on the floor |

- A falling trophy in the same spot is saved first, and the combo goes on. The arrow keys only hit it when they stand in front of it and nothing else falls.
- A click on a trophy that is not falling costs 50 x mood and ends the streak. The score may go below zero, and is then red. After paying, half a second of early clicks costs nothing more. A click up to 0.10 seconds before the fall is forgiven. The arrow keys pay the same.
- Pretend players who click seven times a second without looking end far below zero, so spamming never pays.
- From three saves in a row, comic letters under the score show the combo for 1.3 seconds. It turns pink at 8, red at 15 and gold at 25.
- A trophy that lands ends the streak and comes back more battered. It gets plasters or a long gauze wrap, fitted to its own shape, and more of it with every few drops.

Click areas are in [art/README.md](../art/README.md#click-areas).

## The shelf

- Seven trophies stand on the shelf, chosen from everyone who played today. The newest player's trophy is always one of them.
- Each trophy remembers how many saves it has survived and how often it was dropped.
- *Today's Shelf* lists the best scores. It works without Wi-Fi and is saved on the booth computer. Staff can clear it, or replace one name, with Shift + C while the cat naps, and a new day starts empty.
- After a round, a player can replace the made-up name with a nickname, by mouse, arrow keys or typing. It is optional, 10 letters and digits at most, checked for offensive words, and given up after 20 seconds* without input, so the queue never stops.
- A round is played with the mouse only or with the arrow keys only, chosen in Settings before it. The mouse is the default, and the choice goes back to it when the demo starts. The other one does nothing in a round but show a short hint. Menus take both. A key press reaches one place to each side. With pretend players, keys and mouse earn about the same, and the keys never more.
- Sample trophies fill an empty shelf and are labelled as samples. They leave every leaderboard as soon as somebody has played, so the first player of the day stands at the top.
- The four grand trophies are only for players who reach 22,000* points. Everyone else wins one of the plain four.
- Damage stays on a trophy all day, for every player who plays after it.
- A second window, opened from Settings, shows the crowd today's eight best, the last player with their trophy, and the cat. A score below zero is not shown there, only how many trophies that player saved. It reads what the game saves, so it needs no Wi-Fi, and it never plays a round or a sound. The place changes every 90 seconds*. The arena is left out, because the list would cover the Cloud9 logo there.

## On a phone

The game is made for a computer, and the online page also plays on a phone. `src/loading/phone.js` decides which one it is by the browser's own name. A phone whose browser asks for the desktop site gets the computer's game, and so does a tablet.

- Held upright, a phone shows a phone that turns on its side. It covers the game from the first moment, and a round behind it is paused.
- The first tap fills the screen and locks it on its side, where the browser allows that. Browsers want a tap for it. If the player leaves full screen, the round pauses and the next tap fills the screen again. An iPhone gives full screen only to videos, so there the browser's bars stay unless the player opens the game from the Home Screen. The settings say so.
- A tap does what a click does, and up to three fingers count. Signs, help and demo say "tap" and show a finger. Settings hold only the volumes.
- The game keeps whole pixels where they use at least 90 percent of the height. Otherwise it fills the height, because a smaller game would be hard to hit. The score and the gear keep clear of the camera.
- A phone can't scan its own screen, so **Take it home** opens the card itself.

## The card for the phone

The whole card is inside the link: trophy, award, points, place, the three numbers, the skill title and the name. The game makes the QR code itself, without a network, so it works at a booth without Wi-Fi. Only the phone needs internet. Everything about the player stands behind the `#` of the link, and a browser never sends that part to a website, so nothing about a player is sent or stored online.

`src/game/takehome.ts` writes and reads the link. Its lists of trophies, awards and titles may only grow at the end, or cards that people took home would change. It accepts only names that the game itself makes or takes, so nobody can write a message on a card by hand. The page for phones is `card/index.html` with `src/card`, about 50 KB of code without the game engine.

## Look

The game is 480 x 270 pixels at the largest whole-number zoom that fits. The room carries on to every edge of the window, so there are no empty bars. There are six places: the first room, an aquarium, a sunset rooftop, a space ship, a snow train and an esports arena with two teams of five and a crowd. The place for the next game is picked at random when the waiting screen opens, never the same one more than twice in a row. It stays through the demo, the click, the round, Restart and the result. The game uses 26 colours led by C9 Blue `#00AEEF`, white and black. The cat is white and black with a plain blue collar.

## Not included

Logins, online play, a camera, microphones, real players' likenesses, betting or chance-based prizes.
