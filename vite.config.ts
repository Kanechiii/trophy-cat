import { defineConfig } from 'vite';

// The build drops every comment, and both MIT licences ask for their notice to stay with the code.
const LICENCES = '/*! Includes Phaser, Copyright (c) Phaser Studio Inc., https://phaser.io, and obscenity, Copyright (c) 2025 Joseph Liu, https://github.com/jo3-l/obscenity. Both under the MIT licence, https://opensource.org/license/mit */';

export default defineConfig({
  base: './', // relative paths, so the build works from any folder
  build: { chunkSizeWarningLimit: 2000, rolldownOptions: { output: { postBanner: LICENCES } } },
});
