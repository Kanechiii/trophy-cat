# Trophy Cat design

These are working choices. Numbers marked * are first guesses that playtests should change.

## The idea

A cat walks along a shelf, looks you in the eye and pushes a trophy off. **Click a trophy only when it falls.** Everything else is the cat trying to make you break that rule. Every player wins a trophy, and it joins the shelf for later players to save.

It must work for one person or a whole queue, need no gaming knowledge or tutorial, and stay comfortable for shy players: no talking, typing or public failure.

## A round

The landing page comes first: a sky with the title, Play, Settings, Credits and a question mark for help. It shows while the rest of the art loads. Play closes the clouds over it, then they part to both sides and show the waiting cat. After 30 seconds* without a mouse move they part by themselves. Exit in the pause menu brings the page back. The next player at a booth does not see it, so a round is still one click away.

1. The cat naps. "Save the trophies. Don't trust the cat." Click to start.
2. The first push is slow and obvious, so it teaches the rule.
3. The round lasts 45 seconds. Reaching Boss Cat adds 15 seconds once, so 60 is the longest possible.
4. Results: a silly award, points, trophies saved, bluffs resisted and typical reaction time.
5. After 14 seconds*, or a click, the cat goes back to sleep for the next player.

While the cat naps, today's five best players stay up for 8 seconds*. Then each trophy on the shelf shows a card with its player's rank, made-up name, points and trophies saved, the best player first. The newest player is always on the list and on the shelf, and so are today's three best. The five paws show how far a player got with the cat. After one round of all that, the cat plays by itself for 25 seconds while a pointer shows how to save trophies. It is labelled as a demo, and nothing in it is scored or damaged. A click starts a real round at any time.

While the cat is Curious, every fall shows "CLICK!" or "!" above the trophy. From Cheeky on that help is gone. Every fall in every mood still tips the trophy off the shelf with a growing mark on the floor below it, and a finished bluff says "Just kidding!", so the game works without sound.

## Moods

The mood follows the score and never drops during a round.

| Mood | From score* | Points | Fall time* | What is new |
| --- | --- | --- | --- | --- |
| Curious | 0 | x1 | 1.50 s | Single pushes |
| Cheeky | 500 | x2 | 1.20 s | Bluffs, double pushes, the toy mouse gift |
| Scheming | 1,500 | x3 | 1.05 s | The room dims, tail sweeps, fake naps, the clock can fall |
| Zoomies | 3,500 | x4 | 0.95 s | The cat runs the shelf and drops up to three |
| Boss Cat | 6,000 | x5 | 0.90 s | 15 more seconds and a golden trophy worth double |

The room dims slowly and never flashes. Falling trophies and the cat's eyes stay bright.

## Scoring

- The time left is on the clock's face. From 10 seconds down it turns red and beats harder every second.
- The volume and full screen buttons pause a round and open a menu: resume after 3, 2, 1, restart, settings, or exit to the sleeping cat without a result. A paused round nobody touches for 45 seconds ends.
- Points for a save = (50 + 100 x share of the fall still left + 4 x streak, up to 40) x mood, doubled for gold, rounded.
- Toy mouse: 150 x mood. Falling clock: 100 x mood. If the clock lands, the timer is hidden for 5 seconds.
- A false click ends the streak. It never takes points away.
- A trophy that lands ends the streak and comes back more battered. It gets plasters or a long gauze wrap, fitted to its own shape, and more of it with every few drops.

Click areas are in [art/README.md](../art/README.md#click-areas).

## The shelf

- Seven trophies stand on the shelf, chosen from everyone who played today. The newest player's trophy is always one of them.
- Each trophy remembers how many saves it has survived and how often it was dropped. The gold one starts clean every round.
- *Today's Shelf* lists the best scores. It works without Wi-Fi and is saved on the booth computer. Staff can clear it with Shift + C while the cat naps, and a new day starts empty.
- Sample trophies fill an empty shelf and are labelled as samples.
- The four grand trophies are only for players who reach 3,500* points. Everyone else wins one of the plain four.
- Damage stays on a trophy all day, for every player who plays after it.
- A second window shows the cat and Today's Shelf to the crowd.

## Look

The game is 480 x 270 pixels at the largest whole-number zoom that fits. The room carries on to every edge of the window, so there are no empty bars. There are six places: the first room, an aquarium, a sunset rooftop, a space ship, a snow train and an esports arena with two teams of five and a crowd. The place for the next game is picked at random when the waiting screen opens, never the same one more than twice in a row. It stays through the demo, the click, the round, Restart and the result. The game uses 21 colours led by C9 Blue `#00AEEF`, white and black. The cat is white and black with a plain blue collar.

## Not included

Logins, online play, a camera, microphones, phones, real players' likenesses, betting or chance-based prizes.
