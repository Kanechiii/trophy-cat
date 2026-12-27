# Trophy Cat build plan

**Goal:** a complete booth round that works offline: start, play, trophy, leaderboard, reset.

**Architecture:** plain TypeScript rules in `src/game`, tested without a browser. Phaser scenes in `src/scenes` pass in time and clicks, then draw what the rules say.

**Tools:** Phaser 4.3.0, TypeScript, Vite, Vitest. **Spec:** [design.md](design.md). **Always:** the rules in [AGENTS.md](../AGENTS.md).

Claude writes the code outside JetBrains tools. Junie wrote task 1. [ai-log.md](ai-log.md) records which tool really did what, because only JetBrains tools count toward the AI workflow story.

## Phases

| Phase | Tasks | Errors handled | Target (Manila) |
| --- | --- | --- | --- |
| 1. Rules | 1, 2, 3 | Late or early clicks, overlapping trophies, slow computers | Dec 28 |
| 2. First playable game | 4 | Art that fails to load, a hidden tab, a player who walks away | Dec 29 |
| 3. The shelf that remembers | 5 | Damaged or blocked saves, a crash that restarts at the nap | Dec 31 |
| 4. Improvements | 6, 7 | Slow frame rate, blocked sound | Jan 4 |
| 5. Booth | 8 | No Wi-Fi, a closed second screen, 30 minutes unattended | Jan 7 |
| 6. Fix and submit | 9 | Whatever playtests find | Jan 11 |

Fixes found on the way get their own pull request. The type check, tests and build must pass, here and on GitHub, before the next piece starts.

## Easy to miss

Each of these has a test in the task named beside it.

- The browser tab is hidden mid-round, then shown again: no trophy falls all at once (task 3).
- Two trophies overlap when clicked: the nearest middle is saved (task 2).
- A click lands just before the fall: neither a save nor a false click (task 2).
- Saved scores are missing, damaged or blocked by the browser: the game still starts (task 5).
- A player walks away mid-round: the round ends and resets by itself (task 4).

## Tasks

### 1. Score and moods

`src/game/score.ts`, `tests/score.test.ts`

- `MOODS: readonly { name: string; from: number; points: number; fallSeconds: number }[]`, with the values from the design.
- `moodFor(score: number): number` gives the index into `MOODS`.
- `savePoints(o: { fallShare: number; streak: number; mood: number; gold: boolean }): number`

- [x] Failing tests: `moodFor(499)` is 0, `moodFor(500)` is 1, `moodFor(6000)` is 4. A save at `fallShare` 0.5, streak 0, mood 0 gives 100. Streaks 10 and 50 give the same points. Gold gives double.
- [x] Write the code and run `npm.cmd test` and `npm.cmd run build`. Commit not made per request.

### 2. Clicks

`src/game/clicks.ts`, `tests/clicks.test.ts`

- `type Falling = { id: number; trail: { x: number; y: number; age: number }[] }`, newest point first, age in seconds.
- `type Standing = { id: number; x: number; y: number }`
- `judgeClick(x: number, y: number, falling: Falling[], standing: Standing[]): { kind: 'save' | 'maybeFalse'; id: number } | { kind: 'nothing' }`
- `settleFalse(secondsSinceClick: number, startedFalling: boolean): 'wait' | 'ignore' | 'false'`

- [x] Failing tests from the click areas: saved at 36 pixels and not at 37. A trail point aged 0.10 counts and 0.11 does not. The nearest of two overlapping falls wins. A miss within 60 pixels of a fall is `nothing`, even on a standing trophy. `settleFalse` waits until 0.10 seconds and ignores a trophy that started falling.
- [x] Write the code, run `npm test`, commit.

### 3. The round

`src/game/round.ts`, `src/game/tricks.ts`, `tests/round.test.ts`

- `makeRandom(seed: number): () => number`
- `nextTrick(mood: number, last: Trick | null, random: () => number): Trick`, where `Trick` is `'push' | 'tap' | 'stare' | 'double' | 'tail' | 'nap' | 'gift' | 'clock' | 'zoomies'`.
- `class Round { constructor(seed: number); step(seconds: number): RoundEvent[]; click(x: number, y: number): RoundEvent[]; readonly state: RoundState }`. `step` treats anything over 0.05 seconds as 0.05.
- `planTrick(trick, shelf, random): Beat[]` turns a trick into cat clips with exact cue times.
- `RoundEvent` has a `kind`: `trick`, `fall`, `save`, `drop`, `false`, `bluff`, `mood`, `mouse`, `clockFell`, `clockLanded`, `bonus`, `end`.

- [x] Failing tests: the same seed and clicks give the same events. Curious only ever pushes. With no clicks the round ends at 45 seconds. Reaching 6,000 adds 15 seconds only once. (Replaced later, see the design.) `step(10)` moves time by 0.05. A false click keeps the score and sets the streak to 0.
- [x] Write the code, run `npm test`, commit.

### 4. Play it

`src/scenes/PlayScene.ts`, `src/scenes/RoomScene.ts`

- [x] If the art cannot load, say so in plain words and offer a retry.
- [x] Click to start, run a `Round`, and play the matching cat and trophy clips. The round decides when a trophy falls. Its times match the `trophy_leaves_shelf` frames, and a test checks that.
- [x] Add the score, mood, timer, false-click huff and short prompts. Return to the nap 14 seconds after the end.
- [x] Play rounds in a browser, one of them without touching the mouse.
- [ ] **Show it to three people before adding anything else.**

### 5. The shelf that remembers

`src/game/shelf.ts`, `tests/shelf.test.ts`, `src/scenes/PlayScene.ts`

- `type Entry = { name: string; award: string; trophy: string; score: number; survived: number; drops: number; sample: boolean }`
- `class Shelf { constructor(store: () => Pick<Storage, 'getItem' | 'setItem'>, day: string); pick(random: () => number): Entry[]; add(entry: Entry): void; top(count: number): Entry[]; clear(): void }`

- [x] Failing tests: `pick` gives seven including the newest. Damaged text and a store that throws both give the labelled samples. `clear` keeps only samples.
- [x] If a scene throws, go back to the nap instead of freezing.
- [x] Write the code. Add the result screen with the award, and a staff clear button that asks first.

### 6. Pretend players

`tools/players.ts`, `tests/players.test.ts`

- [ ] Play 200 seeded rounds each with reaction times of 250, 400 and 600 ms. Record the moods they reach. Slow players should reach Cheeky, and only fast ones Boss Cat.
- [ ] Change the starred numbers if not, and log the before and after.

### 7. Feel and sound

- [x] Give every fall and every finished bluff a clear picture cue, so the game works on mute.
- [x] Attract mode: while nobody plays, the cat causes trouble by itself. A click starts a real round.
- [x] Music that builds with the score, trophy, cat and click sounds, and separate volumes for everything, music and effects. See [sound.md](sound.md).
- [x] Add dust, catch ring, sparkles and hearts, plus the dimmed room with bright eyes.
- [x] Run for 30 minutes unattended and record frame rate and memory at the start and end. Dec 27: 60 frames a second and 17 to 18 MB of script memory from start to end, in Chromium in the cloud. To be repeated on the booth computer.

### 8. The booth

- [x] Add a second window with the cat and Today's Shelf, opened from the first one.
- [x] Add `npm run build:offline`: one HTML file with the art inside, opened by double-click with Wi-Fi off.
- [ ] Put the official Cloud9 logo, unchanged, on the start and result screens, in its own folder with a note that the MIT licence does not cover it.

### 9. Submit

- [ ] Playtest with at least 10 people, fix what confuses them, then freeze features.
- [ ] Make the repository public, record the video, and finish `AI_SHOWCASE.md` from the work log.
