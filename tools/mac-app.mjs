// Makes release/Trophy-Cat-Mac.dmg: one app for Macs with an Apple chip and with an Intel chip.
// Run it with: npm run app:mac. It works only on a Mac with Apple's command line tools.
import { chmodSync, cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { addGame, addNode, empty, run, say, version } from './app-files.mjs';

/** The oldest macOS that this Node.js runs on. */
const OLDEST = '13.5';
const work = 'release/mac';
const disk = `${work}/disk`;
const app = `${disk}/Trophy Cat.app`;
const programs = `${app}/Contents/MacOS`;
const files = `${app}/Contents/Resources`;
empty(work);
for (const folder of [programs, files]) mkdirSync(folder, { recursive: true });
for (const chip of ['arm64', 'x64']) {
  await addNode(`darwin-${chip}`, work, `${programs}/node-${chip}`);
  chmodSync(`${programs}/node-${chip}`, 0o755);
}
addGame(work, `${files}/app`, '~/Library/Application Support/Trophy Cat');
cpSync('booth/trophy-cat.icns', `${files}/trophy-cat.icns`);
// LSUIElement: the game has the window, so this part stays out of the Dock.
writeFileSync(`${app}/Contents/Info.plist`, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Trophy Cat</string>
  <key>CFBundleDisplayName</key><string>Trophy Cat</string>
  <key>CFBundleIdentifier</key><string>io.github.kanechiii.trophy-cat</string>
  <key>CFBundleExecutable</key><string>Trophy Cat</string>
  <key>CFBundleIconFile</key><string>trophy-cat</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>${version}</string>
  <key>CFBundleVersion</key><string>${version}</string>
  <key>LSMinimumSystemVersion</key><string>${OLDEST}</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.arcade-games</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
`);
run('clang', '-Os', '-Wall', '-Werror', '-arch', 'arm64', '-arch', 'x86_64', `-mmacosx-version-min=${OLDEST}`, '-o', `${programs}/Trophy Cat`, 'tools/mac-app.c');
// Without a paid certificate, but a Mac calls an app with no signature at all damaged. Node.js keeps the signature of its makers.
run('codesign', '--force', '--sign', '-', app);
run('codesign', '--verify', '--strict', '--deep', app);

symlinkSync('/Applications', `${disk}/Applications`);
writeFileSync(`${disk}/Read me first.txt`, `TROPHY CAT ${version} FOR MAC

1. Drag Trophy Cat onto the Applications folder beside it.
2. Open Trophy Cat from Applications.

The first time, your Mac says that it could not check the app, because it has no paid Apple signature.
1. Press Done.
2. Open System Settings, then Privacy & Security, and scroll down to Security.
3. Press Open Anyway beside Trophy Cat, and confirm. After that it opens normally.

It needs macOS ${OLDEST} or newer. It opens in Chrome, Edge, Brave or Chromium, or else in a tab of your usual browser, such as Safari.
Playing needs no internet. Close the game to stop it.

Your scores are in ~/Library/Application Support/Trophy Cat. A newer version keeps them.
`);
const file = 'release/Trophy-Cat-Mac.dmg';
run('hdiutil', 'create', '-quiet', '-ov', '-volname', 'Trophy Cat', '-fs', 'HFS+', '-format', 'ULMO', '-srcfolder', disk, file);
say(file);
