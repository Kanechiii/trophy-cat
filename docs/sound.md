# Trophy Cat sound

All music and sound is made by code in `src/sound` while the game runs. There are no recordings, samples or sound files, so nothing has to load and it works offline.

Hear everything one at a time with `npm run sounds`.

## Source and licence

| Item | Source | Licence |
| --- | --- | --- |
| Music, `song.ts` | Original tune, written as notes by Claude (Anthropic) for this project on 2026-12-27 (Manila) | MIT, with the game |
| Trophy, cat, clock, mouse and click sounds, `effects.ts` and `synth.ts` | Original, calculated from physics and voice models by Claude for this project on the same day | MIT, with the game |

No third-party sound, music or audio library is used. The work was done outside JetBrains tools, so it does not count toward the bonus story.

## Music

An 8-bit tune of 16 bars that repeats. It has nine levels: one where each mood starts and one halfway to the next. A new level starts at the next bar.

| Level | From score | Beats a minute | What joins |
| --- | --- | --- | --- |
| Nap | | 76 | A quiet music box |
| Curious | 0 | 104 | Tune and slow bass |
| halfway | 250 | 108 | Broken chords, light hi-hat |
| Cheeky | 500 | 114 | Bouncing bass, kick, snare |
| halfway | 1,000 | 118 | Hi-hat on every eighth |
| Scheming | 1,500 | 124 | Running bass |
| halfway | 2,500 | 130 | A second voice under the tune |
| Zoomies | 3,500 | 142 | Fast chords, kick on every beat, drum fills |
| halfway | 4,750 | 148 | Fast hi-hat |
| Boss Cat | 6,000 | 158 | Two keys higher, with the tune doubled |

## Effects

- Trophies sound like metal, gold, stone, wood or yarn when they wobble, are caught, are put back or hit the floor. `TROPHY_SOUND` in `director.ts` says which. A new trophy name sounds like metal until it is listed.
- A pushed trophy scrapes. One knocked by the tail swishes. Both rush through the air.
- A wobble sounds the same before a real push and before a bluff, so sound never gives the trick away.
- The save sound climbs with the streak. The clock ticks for the last ten seconds.
- The cat has a voice for each mood, and also yawns, chirps, huffs, purrs, snores and patters.
- The demo that plays while nobody is there makes no effects. Only the quiet nap music goes on.

## Volume

The button in the bottom right corner opens master, music and effects, each from 0 to 10. A round waits while the panel is open. The panel closes by itself after 12 seconds. The settings are kept on the booth computer for every player.

## When something goes wrong

- Browsers allow sound only after the first click or key press. The click that starts a round is enough.
- If the browser has no sound or refuses it, the game carries on in silence and the volume panel says so.
- Damaged or blocked settings fall back to the defaults: master 8, music 6, effects 8.
- Sound stops while the page is hidden.
