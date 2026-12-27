# Trophy Cat design

These are working choices. Numbers marked * are first guesses that playtests should change.

## The idea

A cat walks along a shelf, looks you in the eye and pushes a trophy off. **Click a trophy only when it falls.** Everything else is the cat trying to make you break that rule. Every player wins a trophy, and it joins the shelf for later players to save.

It must work for one person or a whole queue, need no gaming knowledge or tutorial, and stay comfortable for shy players: no talking, typing or public failure.

## A round

The landing page comes first: a sky with the title, Play, Settings, Credits and a question mark for help. It shows while the rest of the art loads. Play closes the clouds over it, then they part to both sides and show the waiting cat. After 30 seconds* without a mouse move they part by themselves. Exit in the pause menu brings the page back. The next player at a booth does not see it, so a round is still one click away.

1. The cat naps. "Save the trophies. Don't trust the cat." Click to start.
2. The first push is slow and obvious, so it teaches the rule.
3. The round lasts 2 minutes and 30 seconds, always. With the start and the result it stays under three minutes. Every player meets all five moods, and the last 20 seconds are a finale.
4. Results: the trophy with a silly award, points, trophies saved, the best combo and the typical reaction time, beside today's best six.
5. After 14 seconds*, or a click, the cat goes back to sleep for the next player.

While the cat naps, today's five best players stay up for 8 seconds*. Then each trophy on the shelf shows a card with its player's rank, name, points and trophies saved, the best player first. The newest player is always on the list and on the shelf, and so are today's three best. The five paws grow with the score*: 8,000, 16,000, 26,000 and 38,000 points. After one round of all that, the cat plays by itself for 25 seconds while a pointer shows how to save trophies. It is labelled as a demo, and nothing in it is scored or damaged. A click starts a real round at any time.

While the cat is Curious, every fall shows "CLICK!" or "!" above the trophy. From Cheeky on that help is gone. Every fall in every mood still tips the trophy off the shelf with a growing mark on the floor below it, and a finished bluff says "Just kidding!", so the game works without sound.

## Moods

A mood starts at its time, or sooner with enough points, and never drops during a round. So a slow player meets every mood and a strong one meets them earlier.

| Mood | Starts by* | Or from score* | Points | Fall time* | What is new |
| --- | --- | --- | --- | --- | --- |
| Curious | 0:00 | 0 | x1 | 1.50 s | Single pushes |
| Cheeky | 0:21 | 700 | x2 | 1.20 s | Bluffs, double pushes, the toy mouse gift |
| Scheming | 0:46 | 2,600 | x3 | 1.05 s | The room dims, tail sweeps, fake naps, the clock can fall |
| Zoomies | 1:16 | 7,000 | x4 | 0.95 s | The cat runs the shelf and drops up to three |
| Boss Cat | 1:46 | 14,000 | x5 | 0.90 s | A golden trophy worth double |
| Finale | 2:10 | | x5 | 0.80 s | Hardly a pause, no clock trick or nap, and up to four trophies in the air |

- Inside a mood the cat warms up: falls, pauses and its running slide toward the next line of the table, so it gets harder all the time.
- Each mood opens with a toy mouse to catch, then shows its new trick.
- Boss Cat dares good players: a run of 25 saves makes trophies fall up to 25% faster*. One miss and it is gentle again.
- The place gets tougher with the cat: evening, night, storm, then red alert. The desk gets scratched and spiked, and Boss Cat has red eyes, a crown, a spiked collar and an aura that burns around it. When the finale begins, an aftershock leaves every place and desk in ruins, and the aura surges. The next round starts whole again. It stays the same place all round. One look melts into the next in 0.6 seconds and never flashes.
- The length of the round and the times of the moods are in one place, `src/game/pace.ts`. The times are shares of the round, so a shorter round for a long queue needs one number.

The room dims slowly and never flashes. Falling trophies and the cat's eyes stay bright.

## Scoring

- The time left is on the clock's face, in minutes and seconds and then in big seconds for the last minute. From 10 seconds down it turns red and beats harder every second.
- The volume and full screen buttons pause a round and open a menu: resume after 3, 2, 1, restart, settings, or exit to the sleeping cat without a result. A paused round nobody touches for 45 seconds ends.
- Points for a save = (50 + 100 x share of the fall still left + 4 x streak, up to 40) x mood, doubled for gold, rounded.
- Toy mouse: 150 x mood. Falling clock: 100 x mood. If the clock lands, the timer is hidden for 5 seconds.
- A click on a trophy that is not falling costs 50 x mood and ends the streak. The score may go below zero, and is then red. After paying, half a second of early clicks costs nothing more. A click up to 0.10 seconds before the fall is forgiven. The arrow keys pay the same.
- Pretend players who click seven times a second without looking end far below zero, so spamming never pays.
- From three saves in a row, a small cloud under the score shows the combo for 1.3 seconds. It turns pink at 8, red at 15 and gold at 25.
- A trophy that lands ends the streak and comes back more battered. It gets plasters or a long gauze wrap, fitted to its own shape, and more of it with every few drops.

Click areas are in [art/README.md](../art/README.md#click-areas).

## The shelf

- Seven trophies stand on the shelf, chosen from everyone who played today. The newest player's trophy is always one of them.
- Each trophy remembers how many saves it has survived and how often it was dropped. The gold one starts clean every round.
- *Today's Shelf* lists the best scores. It works without Wi-Fi and is saved on the booth computer. Staff can clear it, or replace one name, with Shift + C while the cat naps, and a new day starts empty.
- After a round, a player can replace the made-up name with a nickname, by mouse, arrow keys or typing. It is optional, 10 letters and digits at most, checked for offensive words, and given up after 20 seconds* without input, so the queue never stops.
- A round is played with the mouse only or with the arrow keys only, chosen in Settings before it. The mouse is the default, and the choice goes back to it when the demo starts. The other one does nothing in a round but show a short hint. Menus take both. A key press reaches one place to each side. With pretend players, keys and mouse earn about the same, and the keys never more.
- Sample trophies fill an empty shelf and are labelled as samples.
- The four grand trophies are only for players who reach 26,000* points. Everyone else wins one of the plain four.
- Damage stays on a trophy all day, for every player who plays after it.
- A second window shows the cat and Today's Shelf to the crowd.

## Look

The game is 480 x 270 pixels at the largest whole-number zoom that fits. The room carries on to every edge of the window, so there are no empty bars. There are six places: the first room, an aquarium, a sunset rooftop, a space ship, a snow train and an esports arena with two teams of five and a crowd. The place for the next game is picked at random when the waiting screen opens, never the same one more than twice in a row. It stays through the demo, the click, the round, Restart and the result. The game uses 23 colours led by C9 Blue `#00AEEF`, white and black. The cat is white and black with a plain blue collar.

## Not included

Logins, online play, a camera, microphones, phones, real players' likenesses, betting or chance-based prizes.
