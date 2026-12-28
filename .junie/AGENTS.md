# Working on Trophy Cat

Read [docs/design.md](../docs/design.md) before changing the game. [art/README.md](../art/README.md) explains the sprites.

## Rules that always apply

- **Original work only.** No code, art, names, sounds or layouts from other entries, Riot games or real trophies. List any third-party file and its licence before adding it.
- **No personal data.** No accounts, camera or microphone. No network calls, except from the page of the app or `npm run booth` to that program on the same computer. Players get a made-up name and may replace it with a short nickname, never asked for as a real name. Names and scores stay on the booth computer. The QR code is the one way out: a player's own card, in a link that only their phone opens, with everything behind the `#`.
- **Branding.** Cloud9 and JetBrains names may appear, but never as if they own or endorse the game. The Cloud9 logo is only ever the official file, unchanged. Never pixelate, redraw, recolour or animate it.
- **Honest claims.** Label sample scores as samples. Write down only tests, tools and playtests that really happened.
- **No secrets.** Never commit or paste codes, keys or passwords.

## Code

- Rules live in `src/game` and never import Phaser. Scenes read the rules and draw them.
- Write a failing test first, then the code. Run `npm test` and `npm run build` before every pull request.
- Game rules use seconds passed in by the caller. They never read the clock or `Math.random` themselves.
- One game pixel stays one whole block of screen pixels. Never scale or rotate a sprite in code. Use the drawn frames.
- `booth/schema.sql` is the booth database. Change it together with `src/game/records.ts`, and raise its version. Never commit `data`.

## Pull requests

- One change per pull request, opened as a draft. Follow the template and describe only the change.
- Say truthfully in [AI_SHOWCASE.md](../AI_SHOWCASE.md) which tool did what. Keep work logs out of the repository.
