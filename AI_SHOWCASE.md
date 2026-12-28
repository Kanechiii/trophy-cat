# HOW JUNIE BUILT THE HEART OF TROPHY CAT

<p align="center"><img src="docs/media/junie-workflow.gif" width="960" alt="Animated diagram of the workflow: Kanechiii decides, Kanechiii gives a spec, Junie writes the tests, the tests fail, Junie writes the code, the tests pass, Kanechiii reviews it, GitHub checks it and Kanechiii merges it"></p>

[Trophy Cat](README.md) is a two-minute booth game. A cat pushes trophies off a shelf, and you click them only when they fall. This is the story of its first working part, which **Junie CLI by JetBrains** wrote: the rules that decide what every save is worth, and when the cat gets tougher.

## IN SHORT

| | |
| --- | --- |
| **JetBrains tool** | Junie CLI |
| **Task** | Scoring and the five moods of the cat |
| **What Junie did** | Wrote the tests, wrote the game code, ran the checks, corrected its own mistake and updated the project's notes |
| **Fixes the game code needed** | None |
| **Time** | Committed 14 minutes after the project setup was merged |
| **Still in the game** | Yes. Both functions are unchanged and run in every round |
| **Proof** | [Pull request 2](https://github.com/Kanechiii/trophy-cat/pull/2), with `src/game/score.ts` and `tests/score.test.ts` |

## WHY WE STARTED WITH THE SCORE

Trophy Cat gets harder as the score rises. The score decides the mood, and the mood decides how fast trophies fall, how much they are worth and which tricks the cat may use. If the score is wrong, everything above it is wrong as well.

It was also the right size to hand to an AI agent: small, exact, and easy to prove right or wrong without looking at a screen.

## STEP 1. DECIDE BEFORE ASKING

Kanechiii picked Trophy Cat out of four ideas and settled the design first. The task was then written down with the exact names and types, and with examples that have only one right answer:

- 499 points is still the first mood, and 500 points is the second.
- A save halfway through the fall is worth 100 points.
- A streak of 10 and a streak of 50 give the same bonus.
- A golden trophy pays double.

The project's lasting rules went into a file that Junie reads before it starts. Today that file is `.junie/AGENTS.md`.

## STEP 2. ONE SMALL TASK, ONE CLEAR PROMPT

This is the real prompt, word for word:

> Read AGENTS.md, docs/design.md and docs/plan.md. Do only task 1, "Score and moods".
>
> First write tests/score.test.ts with the tests the plan lists. Run "npm.cmd test" and show me that they fail. Then write src/game/score.ts with the exact names and types from the plan and the values from the Moods and Scoring sections of docs/design.md. fallShare is how much of the fall has already happened, from 0 to 1. The streak bonus is 4 points per streak, never more than 40.
>
> Do not import Phaser, use Math.random or read the clock. Do not change any other game file. Finish by running "npm.cmd test" and "npm.cmd run build". Tick task 1 in docs/plan.md and add a truthful line to docs/ai-log.md: Junie CLI, the model used, what it did, and anything you had to fix.
>
> Do not commit or push.

Each part has a job:

| IN THE PROMPT | WHY IT IS THERE |
| --- | --- |
| "Do only task 1" | Keeps the change small enough to read in one sitting |
| "Show me that they fail" | Proves that the tests really test something |
| "How much of the fall has already happened" | Clears up the one name that could be read two ways |
| "Do not import Phaser, use Math.random or read the clock" | Keeps the rules exact and testable |
| "A truthful line [...] anything you had to fix" | Asks for the mistakes as well as the result |
| "Do not commit or push" | Leaves the last word to a person |

## STEP 3. RED, THEN GREEN

1. Junie wrote the tests. Its first attempt did not create the test file. Junie noticed and corrected it before going on.
2. It ran them, and they failed because `score.ts` did not exist yet. That was the failure we wanted to see.
3. It wrote `score.ts` and ran everything again. All 74 tests in the project passed, and so did the build.

This is one of the two functions, as Junie wrote it and as it runs today:

```ts
export function savePoints(o: { fallShare: number; streak: number; mood: number; gold: boolean }): number {
  const fallRemaining = 1 - o.fallShare;
  const streakBonus = Math.min(4 * o.streak, 40);
  const moodPoints = MOODS[o.mood]!.points;
  const goldMultiplier = o.gold ? 2 : 1;
  return Math.round((50 + 100 * fallRemaining + streakBonus) * moodPoints * goldMultiplier);
}
```

It turned the unclear input into a clearly named value, `fallRemaining`, before using it. Anybody can check that line against the design.

## STEP 4. A PERSON HAS THE LAST WORD

Junie stopped there, as it was told. Kanechiii reviewed the change, committed it and opened the pull request. GitHub ran the type check, the tests and the build once more on a clean computer, and then Kanechiii merged it.

## WHAT GREW ON TOP OF IT

- **15 files use it now.** The rounds, the speed of the game, the music and the comic signs all read the moods that Junie set up.
- **The balance changed, the code did not.** The score each mood starts from was tuned several times later. Every time it was a change of numbers in one table, and never of the two functions.
- **The way of working stayed.** Spec, failing test, code, check, merge. The project now has 820 tests.

## WHAT EACH TOOL DID

Only the work of JetBrains tools counts for this story, so here is the whole picture:

| TOOL | WHAT IT DID |
| --- | --- |
| **Junie CLI** (JetBrains) | **Test writing:** the first tests for the scoring and mood rules<br>**Code editing:** the scoring and mood rules<br>**Code checks:** ran the tests before and after the code, then the type check and the build<br>**Fixing:** noticed that its test file was missing and corrected it<br>**Notes:** ticked off the task in the plan and logged its work, with the mistake |
| **DataGrip** (JetBrains) | The program the booth database is designed for. Its leaderboards, daily totals and queries are made for organisers to open there. It was not used to write code |
| **Claude** (Anthropic) | Helped to write the design and the spec, and wrote most of the other code, the art and the sound under Kanechiii's direction |

## WHAT WE LEARNED

1. **Give an agent examples, not adjectives.** "499 is the first mood, 500 is the second" leaves nothing to guess.
2. **Ask to see the failure.** A test that has never failed proves nothing.
3. **Say what not to touch.** The limits in the prompt kept the change to two new files and two notes.
4. **Ask for the mistakes.** The missing test file is in this story only because the prompt asked for it.
5. **Start with the part that everything stands on.** Careful rules at the bottom were worth more than a quick demo.
