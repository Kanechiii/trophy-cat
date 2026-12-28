import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The build drops every comment, and both MIT licences ask for their notice to stay with the code.
const LICENCES = '/*! Includes Phaser, Copyright (c) Phaser Studio Inc., https://phaser.io, and obscenity, Copyright (c) 2025 Joseph Liu, https://github.com/jo3-l/obscenity. Both under the MIT licence, https://opensource.org/license/mit */';

const ART = 'public/assets/sprites';
const art = createHash('sha256');
for (const file of readdirSync(ART).sort()) art.update(file).update(readFileSync(`${ART}/${file}`));

export default defineConfig({
  define: { ART_VERSION: JSON.stringify(art.digest('hex').slice(0, 10)) },
  base: './', // relative paths, so the build works from any folder
  build: { chunkSizeWarningLimit: 2000, rolldownOptions: { output: { postBanner: LICENCES } } },
});
