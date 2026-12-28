import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The build drops every comment, and the MIT licences ask for their notice to stay with the code.
const OBSCENITY = 'obscenity, Copyright (c) 2025 Joseph Liu, https://github.com/jo3-l/obscenity';
const notice = (...parts: string[]) => `/*! Includes ${parts.join('; ')}. Under the MIT licence, https://opensource.org/license/mit */`;
const GAME = notice('Phaser, Copyright (c) Phaser Studio Inc., https://phaser.io', OBSCENITY, 'uqr, Copyright (c) Project Nayuki, Copyright (c) 2023 Anthony Fu, https://github.com/unjs/uqr');

const ART = 'public/assets/sprites';
const art = createHash('sha256');
for (const file of readdirSync(ART).sort()) art.update(file).update(readFileSync(`${ART}/${file}`));

const shared = {
  define: { ART_VERSION: JSON.stringify(art.digest('hex').slice(0, 10)) },
  base: './', // relative paths, so the build works from any folder
};

// The card for phones is built after the game and on its own, so the game stays one script that fits in the offline file.
export default defineConfig(({ mode }) =>
  mode === 'card'
    ? { ...shared, publicDir: false, build: { emptyOutDir: false, assetsDir: 'card', rolldownOptions: { input: 'card/index.html', output: { postBanner: notice(OBSCENITY) } } } }
    : { ...shared, build: { chunkSizeWarningLimit: 2000, rolldownOptions: { output: { postBanner: GAME } } } },
);
