// Puts Trophy Cat on the desktop and in the Start menu. Run it with: npm run app:install
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

if (process.platform !== 'win32') {
  console.log('The desktop icon is for Windows. Start the app here with: npm run app');
  process.exit();
}
// The paths go in as variables, so no folder name can break the command.
const script = `
$ErrorActionPreference = 'Stop'
$shell = New-Object -ComObject WScript.Shell
foreach ($place in 'Desktop', 'Programs') {
  $file = Join-Path ([Environment]::GetFolderPath($place)) 'Trophy Cat.lnk'
  $link = $shell.CreateShortcut($file)
  $link.TargetPath = $env:TROPHY_CAT_NODE
  $link.Arguments = '"' + $env:TROPHY_CAT_APP + '"'
  $link.WorkingDirectory = $env:TROPHY_CAT_ROOT
  $link.IconLocation = $env:TROPHY_CAT_ICON
  $link.Description = 'Save the trophies, don''t trust the cat.'
  # Node.js itself always gets a console. Minimised, it is gone before anybody sees it.
  $link.WindowStyle = 7
  $link.Save()
  Write-Output "  $file"
}`;
const here = import.meta.dirname;
const { status, error } = spawnSync('powershell.exe', ['-NoProfile', '-Command', script], {
  stdio: 'inherit',
  env: { ...process.env, TROPHY_CAT_NODE: process.execPath, TROPHY_CAT_APP: resolve(here, 'icon.ts'), TROPHY_CAT_ROOT: resolve(here, '..'), TROPHY_CAT_ICON: resolve(here, 'trophy-cat.ico') },
});
if (status !== 0) {
  console.error('The icon could not be made. The app still starts with: npm run app', error?.message ?? '');
  process.exit(1);
}
console.log('\n  Double-click Trophy Cat on the desktop. It needs no internet.\n');
