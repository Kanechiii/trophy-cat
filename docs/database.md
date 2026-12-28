# The booth database

Every finished round becomes one row in a small database file on the booth computer, `trophy-cat.db`. Organisers and judges can open it in [DataGrip](https://www.jetbrains.com/datagrip/), or in any program that reads SQLite. It needs no Wi-Fi, no account and no server on the internet.

## Start it

Open the [Trophy Cat app](app.md). It starts the game and the database together, and nothing else has to be open, not even DataGrip.

| Started with | Where the file is |
| --- | --- |
| The downloaded app on Windows | `%LOCALAPPDATA%\Trophy Cat`. **Trophy Cat scores** in the Start menu opens it |
| The downloaded app on a Mac | `~/Library/Application Support/Trophy Cat` |
| The downloaded app on Linux | `~/.local/share/trophy-cat` |
| `npm run booth`, or an app made from this folder | `data` in this folder |

To play in another browser instead:

```
npm run booth
```

This builds the game and prints its address, `http://localhost:4180`. Play there, and keep the window with the program open. Each round is in the file as soon as it ends. If the program stops, the game goes on and the rounds wait in the browser. They are written once the program runs again.

The one-file offline game and `npm run dev` do not write to the database. They keep their leaderboard in the browser only.

## Make a report to share

In the app, open **Settings** and press **Open report**. A document opens in its own window, with the leaderboard, accuracy, best performances, busy hours, scores and awards. Press **Save as PDF or print**, choose *Save as PDF* as the printer, and send the file. None of this needs the internet.

![Three pages of an event report, made from practice rounds](media/report.png)

- It starts with the newest day. Choose another day or all days at the top.
- **Made-up names only** leaves out every nickname that a player typed. Use it when the report goes to people outside the booth.
- Press the button again for the newest rounds. A PDF does not change afterwards.
- With `npm run booth`, the report is also at `http://localhost:4180/report`. The one-file game has no database, so it has no report.

## Open it in DataGrip

1. Play one round, so there is something to see.
2. In the Database Explorer, press **+**, then **Data Source**, then **SQLite**.
3. Beside **File**, choose `trophy-cat.db` from that folder.
4. If DataGrip shows *Download missing driver files*, click it. This needs the internet once.
5. Press **Test Connection**, then **OK**.
6. Open **main**. Double-click `rounds` under *tables*, or a list under *views*. Press the refresh button to see new rounds.

[booth/queries.sql](../booth/queries.sql) has ready-made questions. To give somebody the numbers, right-click a table or view and choose **Export Data**, for example as CSV.

DataGrip can also change the data, so anybody who only looks should tick **Read-only** in the data source's **Options**.

## What is in it

| Table or view | What it shows |
| --- | --- |
| `rounds` | Everything below, one row for each finished round |
| `leaderboard_by_day` | The places of every day, ranked like the game |
| `leaderboard_all_days` | The best of the whole event |
| `daily_summary` | Rounds, best and average score, trophies, reaction time and minutes played for each day |
| `rounds_by_hour` | When the booth was busy |

| Columns of `rounds` | Meaning |
| --- | --- |
| `round_id`, `day`, `started_at`, `ended_at` | Which round, and when, in the booth computer's time |
| `player_name`, `made_up_name`, `nickname_typed` | The name on the leaderboard, the one the game made up, and 1 if the player typed a nickname |
| `score`, `paws`, `trophy`, `award`, `skill_title` | What the result screen shows |
| `trophies_saved`, `trophies_dropped`, `best_combo` | How the round went |
| `early_clicks`, `bluffs_seen`, `bluffs_spotted` | How often the cat fooled the player |
| `tries`, `hits`, `accuracy_percent` | Clicks, or presses of the save key, and how many caught something |
| `fastest_ms`, `typical_ms` | Time from the start of a fall to the save, in thousandths of a second. It includes the way to the trophy, so it is longer than a pure reaction test |
| `seconds_played`, `seconds_won` | Length without pauses, and what the falling clocks added |
| `controls`, `place` | Mouse or arrow keys, and the scenery |
| `cleared_at` | When staff cleared the leaderboard. Empty otherwise |

## What to know before using the numbers

- A row is a round, not a person. Nobody signs in, so somebody who plays twice counts twice.
- Only finished rounds are saved. The demo, the sample scores and rounds that were left or restarted are not.
- Clearing the leaderboard with Shift + C takes those rounds off both leaderboards and replaces their nicknames with made-up names. The rounds still count in `daily_summary`.

## Privacy and safety

The database holds nothing that the game does not show, apart from times. It has no real names, contact details, addresses or device details. A nickname is optional, but somebody may still type their own name.

| What could go wrong | What protects against it |
| --- | --- |
| Somebody on the network opens the scores | The program answers only this computer |
| Another website in the browser reads or changes scores | Its requests are refused, and it cannot show the game inside its own page |
| Something other than the game sends false or harmful data | Only names, labels and numbers that the game itself can make are accepted |
| Text from a player runs as code | The game's page runs only its own scripts and connects only to this program |
| A removed nickname stays hidden in the file | Clearing the leaderboard, or giving a made-up name with Shift + C, also overwrites the old copies |

**What it does not protect against:** the file has no password. Whoever can use this account on the computer can read and change it, so lock the computer when nobody is at the booth, and treat the scores as fun and not as proof for a prize. Copies made earlier, such as exports or backups, keep the names they had.

**After the event**, close the game and delete the file, or run the last lines of `booth/queries.sql` to remove every typed nickname and keep the scores. Git ignores `data`, so real players never end up in the repository.
