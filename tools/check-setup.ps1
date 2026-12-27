# Installs the setup file on a real Windows computer, plays with it as staff would, updates it and removes it. GitHub runs it for every pull request.
param([Parameter(Mandatory)] $Setup)
$ErrorActionPreference = 'Stop'
$app = Join-Path $env:LOCALAPPDATA 'Programs\Trophy Cat'
$node = Join-Path $app 'node.exe'
$database = Join-Path $env:LOCALAPPDATA 'Trophy Cat\trophy-cat.db'
$icon = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Trophy Cat.lnk'
$address = 'http://localhost:4180'

function Install { (Start-Process $Setup '/S' -Wait -PassThru).ExitCode }
function Assert($what, $true_) { if (-not $true_) { throw "Not true: $what" }; Write-Output "ok: $what" }
function Test-Booth { try { (Invoke-WebRequest 'http://127.0.0.1:4180' -UseBasicParsing -TimeoutSec 2).Content.Contains('trophy-cat-booth') } catch { $false } }
function Wait-Until($what, [scriptblock]$test) {
  foreach ($try in 1..60) { if (& $test) { return Write-Output "ok: $what" }; Start-Sleep 1 }
  throw "Not after 60 seconds: $what"
}

# A page that could not load has the title of its address, so this title means that the game is really there.
function Get-Game { Get-Process | Where-Object { $_.MainWindowTitle -like '*Trophy Cat*' -and $_.ProcessName -in 'msedge', 'chrome' } }
function Show-Windows { Get-Process | Where-Object MainWindowTitle | ForEach-Object { Write-Output "window: $($_.ProcessName) '$($_.MainWindowTitle)'" }; Get-Content (Join-Path $env:LOCALAPPDATA 'Trophy Cat\app.log') -ErrorAction SilentlyContinue }
function Assert-Playing($when) {
  foreach ($try in 1..60) { if (Get-Game) { break }; Start-Sleep 1 }
  Start-Sleep 15
  if (-not ((Get-Game) -and (Test-Booth))) { Show-Windows; throw "The game is not there $when" }
  Write-Output "ok: the game is there $when"
}

# With a double-click, as people do it. The game must open by itself.
[void](Start-Process $Setup -PassThru)
Assert-Playing 'after a double-click on the setup file'
foreach ($pause in 0, 500, 1500) {
  Get-Game | ForEach-Object { [void]$_.CloseMainWindow() }
  Start-Sleep -Milliseconds $pause
  Invoke-Item $icon
  Assert-Playing "after closing it and opening it again $pause ms later"
}
Get-Game | ForEach-Object { [void]$_.CloseMainWindow() }
Wait-Until 'closing the window stops the program' { -not (Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $node }) }
Assert 'it installs without a question' ((Install) -eq 0)
Assert 'the icon is on the desktop' (Test-Path $icon)
Assert 'Node.js is the signed file of its makers' ((Get-AuthenticodeSignature $node).Status -eq 'Valid')

# The same things the icon of a copy from the repository must do.
& (Join-Path $PSScriptRoot 'check-app.ps1') -App $app -Database $database
Get-Process powershell -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'Trophy Cat' } | Stop-Process -Force
Wait-Until 'the program has stopped' { -not (Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $node }) }
# That check hid the game on purpose. Setup removes only what it installed, so this folder would stay behind.
Remove-Item (Join-Path $app 'dist-away') -Recurse

Assert 'installing again repairs it' ((Install) -eq 0)
Invoke-Item $icon
Wait-Until 'the repaired game answers' { Test-Booth }
$program = Get-Process -Id (Get-NetTCPConnection -LocalPort 4180 -State Listen).OwningProcess
Assert 'it runs on its own Node.js' ($program.Path -eq $node)

$round = @{
  round_id = 'check'; day = '2026-01-02'; started_at = '2026-01-02 10:00:00'; ended_at = '2026-01-02 10:02:00'; player_name = 'Sample Check'; made_up_name = 'Sample Check'
  score = 100; paws = 1; trophy = 'trophy_star'; award = 'Check'; skill_title = 'Check'; trophies_saved = 1; trophies_dropped = 0; best_combo = 1; early_clicks = 0; bluffs_seen = 0; bluffs_spotted = 0
  tries = 1; hits = 1; fastest_ms = 400; typical_ms = 400; seconds_played = 120; seconds_won = 0; controls = 'mouse'; place = 'room'
}
$answer = Invoke-WebRequest "$address/records" -Method Post -UseBasicParsing -ContentType 'application/json' -Headers @{ Origin = $address } -Body (@{ kind = 'round'; round = $round } | ConvertTo-Json)
Assert 'a round is saved' ($answer.StatusCode -eq 204)
Assert 'it does not install over a game that is open' ((Install) -ne 0)
Assert 'the open game goes on' (Test-Booth)
Wait-Until 'closing the window stops the program' {
  Get-Process | Where-Object { $_.MainWindowTitle -like '*Trophy Cat*' -and $_.ProcessName -in 'msedge', 'chrome' } | ForEach-Object { [void]$_.CloseMainWindow() }
  -not (Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $node })
}

function Get-Rounds { & $node --disable-warning=ExperimentalWarning -e "const { DatabaseSync } = require('node:sqlite'); console.log(new DatabaseSync(process.argv[1]).prepare('SELECT count(*) AS n FROM rounds').get().n)" $database }
Assert 'an update installs' ((Install) -eq 0)
Assert 'the scores are still there after an update' ((Get-Rounds) -eq '1')

# Uninstall.exe copies itself elsewhere and is done at once, so its work is waited for.
Start-Process (Join-Path $app 'Uninstall.exe') '/S' -Wait
Wait-Until 'it is removed' { -not (Test-Path $app) -and -not (Test-Path $icon) }
Assert 'removing it keeps the scores' (Test-Path $database)
