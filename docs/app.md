# Trophy Cat as an app

The app opens the game in its own window and starts the database with it. Playing needs no internet.

## Get it

1. Download `Trophy-Cat-Setup.exe` from the [latest release](https://github.com/Kanechiii/trophy-cat/releases/latest).
2. Open it. It installs for you alone, without an administrator, and starts the game. **Trophy Cat** is now on the desktop and in the Start menu.

You need 64-bit Windows 10 or 11, and Edge, Chrome or Brave. Node.js is inside.

**If Windows says that it protected your PC**, press **More info**, then **Run anyway**. The file has no paid signature, so Windows doesn't know it yet. A computer with Smart App Control turned on, or a managed one from a company, may not offer that button. Use the [one-file game](booth.md) there.

**To update**, close the game and open the newer setup file. **To remove it**, use Installed apps in the Windows settings. It asks whether to delete the scores as well.

## Use it

1. Double-click **Trophy Cat**. The game opens in its own window. The database starts with it, out of sight.
2. Press F for full screen, and play.
3. Close the game's window to stop. The database closes with it.

Every finished round is saved in `trophy-cat.db` by itself. DataGrip does not have to be open. **Trophy Cat scores** in the Start menu opens the folder with the file, which is `%LOCALAPPDATA%\Trophy Cat`. For a report to share, press **Open report** in Settings. To look at every score, see [the booth database](database.md).

## Good to know

- **The leaderboard on the screen starts empty.** The app keeps its own, apart from the one in your usual browser. Rounds saved in the database earlier stay there.
- The database goes one way: from the game into the file. Changing a score in DataGrip does not change the leaderboard on the screen.
- Everything stays on this computer. Two booth computers have two databases.
- If the database program stops by accident, for example in Task Manager, where it is called Node.js, the game goes on and its rounds wait. Double-click the icon again, and they are saved.
- If another program uses the address of the game, the app takes the next free one. The leaderboard on the screen then starts empty, because the browser keeps one for each address. The database goes on as before.
- If something goes wrong, `app.log` beside the scores says what the app did. It holds no names or scores.
- To use another browser, set the Windows variable `TROPHY_CAT_BROWSER` to its full path. Chrome and Brave can do the same as Edge.

## From the source code

With Node.js 22.18 or newer, `npm install` and `npm run app:install` put an icon for this folder on the desktop instead. Run both again after every change of the game, or when the folder moves. That copy keeps its scores in `data/trophy-cat.db` in the folder. Both icons have the same name and the same address, so use one of them.

`npm run app:setup` makes the setup file on Linux, in `release`. GitHub does the same for every change, tries the file on Windows, and publishes it as a release when the version in `package.json` is new.
