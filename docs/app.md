# Trophy Cat as an app

The app opens the game in its own window and starts the database with it. Playing needs no internet.

## Get it

### Windows

1. Download `Trophy-Cat-Setup.exe` from the [latest release](https://github.com/Kanechiii/trophy-cat/releases/latest).
2. Open it. It installs for you alone, without an administrator, and starts the game. **Trophy Cat** is now on the desktop and in the Start menu.

You need 64-bit Windows 10 or 11, and Edge, Chrome or Brave. Node.js is inside.

**If Windows says that it protected your PC**, press **More info**, then **Run anyway**. The file has no paid signature, so Windows doesn't know it yet. A computer with Smart App Control turned on, or a managed one from a company, may not offer that button. Use the [one-file game](booth.md) there.

**To update**, close the game and open the newer setup file. **To remove it**, use Installed apps in the Windows settings. It asks whether to delete the scores as well.

### Mac

1. Download `Trophy-Cat-Mac.dmg` from the same page and open it.
2. Drag **Trophy Cat** onto the Applications folder beside it, then open it from Applications.
3. The first time, your Mac says that it could not check the app, because it has no paid Apple signature. Press **Done**. Open System Settings, then **Privacy & Security**, scroll down to Security, and press **Open Anyway**. The button is there for about an hour after you tried to open the game.

You need macOS 13.5 or newer. One file fits Macs with an Apple chip and with an Intel chip.

**To update**, close the game and drag the newer one onto Applications. **To remove it**, move it to the Trash. The scores stay in their folder.

### Linux

On Ubuntu, Debian and Mint, download `Trophy-Cat-Linux.deb` and run `sudo apt install ./Trophy-Cat-Linux.deb` in that folder. **Trophy Cat** is then in the menu. Remove it with `sudo apt remove trophy-cat`.

On another 64-bit Linux, unpack `Trophy-Cat-Linux.tar.gz` and run `./trophy-cat` in the folder. To remove it, delete the folder.

The scores stay after an update and after removing it.

## Use it

1. Double-click **Trophy Cat**. The game opens in its own window. The database starts with it, out of sight.
2. Press F for full screen, and play.
3. Close the game's window to stop. The database closes with it.

Every finished round is saved in `trophy-cat.db` by itself. DataGrip does not have to be open. The file is in a folder of its own:

| System | Folder | How to open it |
| --- | --- | --- |
| Windows | `%LOCALAPPDATA%\Trophy Cat` | **Trophy Cat scores** in the Start menu |
| Mac | `~/Library/Application Support/Trophy Cat` | In Finder, press Shift + Command + G and paste the folder |
| Linux | `~/.local/share/trophy-cat` | Right-click Trophy Cat in the menu, or run `trophy-cat --scores` |

For a report to share, press **Open report** in Settings. To look at every score, see [the booth database](database.md).

## Good to know

- **The leaderboard on the screen starts empty.** The app keeps its own, apart from the one in your usual browser. Rounds saved in the database earlier stay there.
- The database goes one way: from the game into the file. Changing a score in DataGrip does not change the leaderboard on the screen.
- Everything stays on this computer. Two booth computers have two databases.
- If the database program stops by accident, for example in Task Manager, where it is called Node.js, the game goes on and its rounds wait. Double-click the icon again, and they are saved.
- If another program uses the address of the game, the app takes the next free one. The leaderboard on the screen then starts empty, because the browser keeps one for each address. The database goes on as before.
- If something goes wrong, `app.log` beside the scores says what the app did. It holds no names or scores.
- On a Mac or Linux computer without Chrome, Edge, Brave or Chromium, the game opens in a tab of the usual browser, such as Safari or Firefox. Close the tab to stop it.
- To use another browser, set the variable `TROPHY_CAT_BROWSER` to its full path. Chrome and Brave can do the same as Edge. On a Mac and on Linux, `default` means the usual browser.

## From the source code

With Node.js 22.18 or newer, `npm install` and `npm run app:install` put an icon for this folder on the desktop instead. Run both again after every change of the game, or when the folder moves. That copy keeps its scores in `data/trophy-cat.db` in the folder. Both icons have the same name and the same address, so use one of them.

`npm run app:setup` and `npm run app:linux` make the files for Windows and Linux on Linux, and `npm run app:mac` makes the one for Mac on a Mac. They go into `release`. GitHub does the same for every change, tries each file on its own system, and publishes all of them as a release when the version in `package.json` is new.

The icon of `npm run app:install` exists only on Windows. `npm run app` starts the same app everywhere.
