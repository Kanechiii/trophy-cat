# Running Trophy Cat at a booth

Use the [desktop app](app.md) for Windows, Mac or Linux. It starts the game and the database together and needs no internet. `npm run booth` does the same for any browser.

For a computer without Node.js there is a single file, which has no database. `npm run build:offline` makes `dist/trophy-cat-offline.html`. Copy that one file to the booth computer and double-click it. Scores are saved in that browser on that computer.

## Controls

A round is played with the mouse only, or with the arrow keys only. Choose under **Controls** in Settings, where two moving pictures show both. Settings is on the first page, and behind the gear at the top left everywhere else. The mouse is the default. The choice counts from the next round, so nobody can use both in one, and goes back to the mouse when nobody is playing.

| For players | Mouse only | Arrow keys |
| --- | --- | --- |
| Save a trophy | Click it while it falls | Left and Right to choose a trophy, then Space, Enter or Down |
| Start, menus and nicknames | Click a button | The mouse, or arrow keys to choose and Space or Enter to press |

White corners show what the keys would press. The keys also save a trophy one place to the side, because they go place by place while a mouse goes straight there. Holding a key never saves.

| For staff | What it does |
| --- | --- |
| Esc | Pauses a round, or goes back one step in a menu, Credits, help or the name page. In full screen, press it twice to leave |
| F | Full screen on. Press it twice to leave |
| M | Sound off, or back to the volume it had. The volumes are in Settings |
| Shift + C | Clears Today's Shelf, or gives one player a made-up name again. It asks first, and works only between rounds |

M and F are ordinary letters while a player types a name.

The first Esc or F in full screen shows a question for three seconds, and a second press leaves. This works in Chrome and Edge, and should work in Firefox 151 and Safari 26.4 or newer. Brave blocks it while its fingerprinting protection is on. There, and in any other browser, the first Esc leaves at once and the round pauses by itself. Holding Esc always leaves, in every browser.

## A second screen for the queue

Open Settings between two rounds and press **Leaderboard** beside *Screen 2*. A second window opens with today's eight best, the last player and the cat. Drag it to the other monitor and click it once for full screen.

- It shows a new score the moment a round ends, without Wi-Fi, and it works from the offline file too. Both windows must be in the same browser on the same computer.
- It makes no sound, and nothing in it can start or change a round. If it is closed by accident, press Leaderboard again.
- If nothing opens, the browser is blocking pop-ups. Allow them for this page and press the button again.

## A report for organisers

Open Settings and press **Open report** for a document with the leaderboard, accuracy and busy hours, ready to save as a PDF. It needs the app or `npm run booth`. See [Make a report to share](database.md#make-a-report-to-share).

## A trophy to take home

After a round, **Take it home** shows a QR code for 45 seconds. The player points a phone camera at it, and their card opens with one button, **Download trophy**, which saves the card with its stats as a picture. On an iPhone, Safari asks first and puts it in the Files app. The booth computer needs no internet for this, but the phone does. **Today's best** brings the list back, and **Next player** makes room at once.

The code holds only what the screen shows already: the name in the game, the trophy and the numbers of the round. The phone opens a page of the game's website, and the website is not told any of that. Like every website, it does see that somebody visits.

## The booth goal

Everybody fills one bar together: 1,000 saved trophies. Confetti falls when a player fills it, and the next thousand starts. It shows on the waiting screen, after each round and on the second screen. It starts from zero on a new day, and when staff clear the players.

## Names and privacy

Every player gets a made-up name. After a round they can replace it with a nickname of up to 10 letters and digits, 4 digits at most. The page asks for a nickname and not a real name, blocks offensive words, and gives a second ACE the name ACE 2. If nobody touches it for 20 seconds, the made-up name stays and the next player can start.

A player who scans the QR code takes their name in the game along, in the link on their own phone. Names stay in the browser on that computer until the game is open on a later day or staff clear the shelf. With the app or `npm run booth` they are also in the database on that computer, until staff clear the shelf or remove them after the event. No filter knows every word, so staff can also replace one name with Shift + C.

## When something fails

The game looks after itself where it can, so staff rarely have to do anything.

| What happens | What the game does |
| --- | --- |
| It cannot start, or a file is missing | Says so and tries again after 15 seconds |
| One picture or sound fails during a round | Leaves it out and plays on. The round and its points stay |
| Something stays broken during a round | Goes back to the sleeping cat, or starts again if it keeps happening |
| The graphics drop out, for example after the computer slept | Pauses the round, and starts again if the picture is not back in 5 seconds |
| Hardware acceleration is off in the browser | Draws everything in a simpler way. It can move less smoothly, so turn it on if you can |
| The sound fails | Goes on without it, and tries again at a click 10 seconds later |
| The browser refuses to save scores | Goes on from memory. Settings says *Scores are not being saved*, and closing the page would lose them |

Starting again ends full screen, because browsers only allow that after a click or a key. Press F to go back.

**If the Windows taskbar stays on top:** a web page cannot move it. Answer any app whose taskbar icon is lit up or flashing, then leave full screen and enter it again. If it stays, restart Windows Explorer from Task Manager.
