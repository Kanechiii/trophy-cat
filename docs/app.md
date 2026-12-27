# Trophy Cat as an app

An icon on the desktop opens the game in its own window and starts the database with it. Playing needs no internet. Setting it up needs the internet once.

## Set it up

You need Windows, [Node.js](https://nodejs.org/) 22.18 or newer and Edge, which comes with Windows. In a terminal in this folder:

```
npm install
npm run app:install
```

**Trophy Cat** is now on the desktop and in the Start menu. After every update of the game, run the same two commands again. Do it too if you move this folder.

## Use it

1. Double-click **Trophy Cat**. The game opens in its own window. The database starts with it, out of sight.
2. Press F for full screen, and play.
3. Close the game's window to stop. The database closes with it.

Every finished round is saved in `data/trophy-cat.db` by itself. DataGrip does not have to be open. To look at the scores, see [the booth database](database.md).

## Good to know

- **The leaderboard on the screen starts empty.** The app keeps its own, apart from the one in your usual browser. Rounds saved in the database earlier stay there.
- The database goes one way: from the game into the file. Changing a score in DataGrip does not change the leaderboard on the screen.
- Everything stays on this computer. Two booth computers have two databases.
- If the database program stops by accident, for example in Task Manager, where it is called Node.js, the game goes on and its rounds wait. Double-click the icon again, and they are saved.
- If the icon says that port 4180 is taken, another program uses the address of the game. Close that one, or restart the computer.
- To use another browser, set the Windows variable `TROPHY_CAT_BROWSER` to its full path. Chrome and Brave can do the same as Edge.
