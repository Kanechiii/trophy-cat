# Trophy Cat sound

All music and sound is made by code in `src/sound` while the game runs. There are no recordings, samples or sound files, so nothing has to load and it works offline.

Hear everything one at a time with `npm run sounds`.

## Source and licence

| Item | Source | Licence |
| --- | --- | --- |
| Music, `song.ts` | Original tune, written as notes by Claude (Anthropic) for this project on 2026-12-27 (Manila) | MIT, with the game |
| Trophy, cat, clock, mouse, click and crowd sounds, `effects.ts` and `synth.ts` | Original, calculated from physics and voice models by Claude for this project on the same day | MIT, with the game |

No third-party sound, music or audio library is used.

## Music

An 8-bit tune of 16 bars that repeats. It has ten levels: one where each mood starts, one when it is half warm, and the finale. A new level starts at the next bar.

| Level | Beats a minute | What joins |
| --- | --- | --- |
| Nap | 76 | A quiet music box |
| Curious | 104 | Tune and slow bass |
| half warm | 108 | Broken chords, light hi-hat |
| Cheeky | 114 | Bouncing bass, kick, snare |
| half warm | 118 | Hi-hat on every eighth |
| Scheming | 124 | Running bass |
| half warm | 130 | A second voice under the tune |
| Zoomies | 142 | Fast chords, kick on every beat, drum fills |
| half warm | 148 | Fast hi-hat |
| Boss Cat | 158 | Two keys higher, with the tune doubled |
| Finale | 168 | Extra kicks between the beats |

## Effects

- Trophies sound like metal, gold, stone, wood or yarn when they wobble, are caught, are put back or hit the floor. `TROPHY_SOUND` in `director.ts` says which. A new trophy name sounds like metal until it is listed.
- A pushed trophy scrapes. One knocked by the tail swishes. Both rush through the air.
- A wobble sounds the same before a real push and before a bluff, so sound never gives the trick away.
- Every distraction has its own sound when it leaves the shelf, when it is clicked and when it lands. `DECOY_SOUND` in `director.ts` lists them. Water is heard when it reaches the floor, the yarn ball and the toy fish each time they land, and the cactus goes off with a pop and a patter of prickles. The times are in `src/game/aftermath.ts`, which the picture uses as well. The cat hisses after the cactus and huffs after the rest.
- Points lost always play the same three falling notes, lower the more they cost. That goes for early clicks too.
- The combo has a short run of notes when it changes colour, three keys higher each time, and a small slide down when it ends.
- A leap whooshes and lands on four paws. A clock that is caught winds up once for every second won, then rings.
- The golden trophy glitters when it appears and gets a fanfare when it is saved.
- When time is up, the clock rings three times and the last tune follows. The music stops there, and the quiet tune comes back with the result.
- The result ticks while the points count, then the ribbon, the trophies going into the booth goal, the card turning over, the lines of the skill report and the stamp of the title are heard as they are seen. First place gets a fanfare. The times are in `result.ts`, which the picture uses as well.
- Pages open and close with two notes. Letters of a nickname click like keys, and a name that is refused, or a press with the wrong controls, gives a low double note. The two choices of controls sound like keys and like a mouse.
- The manga page of a new mood is heard as it is seen: a blade, a deep hit with a power chord as the word lands, and a second blade that cuts the page in two. The chord climbs with every mood. The times are in `src/game/cutin.ts`, which the picture uses as well.
- Boss Cat lands with a stomp when the page has gone, and its heart beats faster until the finale. The beat keeps its own time, so it gives nothing away.
- The save sound climbs with the streak. The clock ticks for the last ten seconds.
- The cat has a voice for each mood, and also yawns, chirps, huffs, purrs, snores and patters.
- The demo that plays while nobody is there makes no effects. Only the quiet nap music goes on.

## The arena's audience

The arena has a crowd that cheers as a new game starts, then at random moments 7 to 14 seconds apart, and claps for everyone at the end. It also cheers every fifth save in a row, every new mood and the finale, and gasps at a drop. The audience and both teams move to match. The other places have none.

- `crowd.ts` follows the clock, chance and what has already happened, never what the cat is about to do, so a cheer gives nothing away.
- The finale begins with a rumble as its manga page slams in, together with the aftershock.
- The crowd drops to under half its volume whenever a trophy, the cat or a click makes a sound. It follows the effects volume.
- A pause fades it out within a tenth of a second.
- `gameSound.place(id)` says which place is on screen. `gameSound.onCheer(watch)` tells the picture how many seconds to move for, or 0 to settle, even when the sound is off.
- The voices are calculated like the cat's and say no words. No real event, game or broadcast was recorded.

## Volume

Settings has master, music and effects, each from 0 to 10. It is on the first page, and behind the gear at the top left everywhere else. M turns all sound off and on, and shows a speaker below the gear for a moment. A round waits while the panel is open. The panel closes by itself after 12 seconds. The settings are kept on the booth computer for every player.

## When something goes wrong

- Browsers allow sound only after the first click or key press. The click that starts a round is enough.
- If the browser has no sound or refuses it, the game carries on in silence and the volume panel says so.
- Damaged or blocked settings fall back to the defaults: master 8, music 6, effects 8.
- Sound stops while the page is hidden.
