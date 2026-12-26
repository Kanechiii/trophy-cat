# AI work log

A true record for the "how we built it" write-up. Add an entry when a tool did real work. Keep the actual prompt, what went wrong and how it was caught.

| Date (Manila) | Tool | What it did | What was wrong or changed | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-27 | Claude, outside JetBrains tools | Helped shape the game idea, drew the sprites as code, made a throwaway preview | An earlier pigeon game was rejected in favour of the cat | `art/source` |
| 2026-12-27 | Claude, outside JetBrains tools | Set up this project and wrote the plan. No game rules | | First pull request |
| 2026-12-27 | Junie CLI (`gpt-6-luna`) | Added task 1 score tests and the score/mood rules; marked task 1 complete | First test-file patch did not create the file; corrected it before the red test run. No score implementation fixes were needed. No commit was made per request. | `npm.cmd test` failed before implementation on the missing module, then passed (3 files, 74 tests); `npm.cmd run build` passed |
| 2026-12-27 | Claude, outside JetBrains tools | Wrote the click rules and their tests, and split the plan into phases | Dropped an unused `id` input that the plan gave `settleFalse` | `npm test` failed on the missing module first, then passed |
| 2026-12-27 | Claude, outside JetBrains tools | Wrote the round, the cat's nine tricks and their tests | Moved Boss Cat's rise to between tricks, so it cannot cut into a push | `tests/round.test.ts`, `tests/tricks.test.ts` |
| 2026-12-27 | Claude, outside JetBrains tools | Built the first playable screen, the result screen and the message for art that fails to load | Browser play showed the timer hidden behind the clock hands, pale points over the windows and a trophy over the sleeping cat's face. All three fixed | Automated browser rounds, no human playtest yet |
| 2026-12-27 | Claude, outside JetBrains tools | Built the shelf that remembers, Today's Shelf, name tags, the staff clear question and crash recovery | Checked by blocking storage, damaging saves and crashing a round on purpose | `tests/shelf.test.ts`, automated browser runs |
| 2026-12-27 | Claude, outside JetBrains tools | Added picture cues for falls and bluffs, and the demo that plays while nobody is there | Browser play showed messages covering falling trophies. Trophies now pass in front | `tests/demo.test.ts`, automated browser runs |
| 2026-12-27 | Claude, outside JetBrains tools | Added the one-file offline build | | A whole round played from the file with the network off |
| 2026-12-27 | Claude, outside JetBrains tools | Wrote the music as notes and the sound effects as code, with volume settings and a page for checking sounds | Measurements showed metal drops buried under a thump, cat voices with too much breath, and a mix too quiet for a hall. All three changed. Checked with measurements and spectrum pictures, not by ear | `tests/sound-*.test.ts`, automated browser runs |
| 2026-12-27 | Claude, outside JetBrains tools | Made the game fill any window and added five shortcuts | Browser play showed the wall missing after its picture was cut into strips. Fixed | `tests/screen.test.ts`, `tests/keys.test.ts`, eight window sizes and a whole round with six resizes in a browser |
