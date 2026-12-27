# Opens the desktop icon on a real Windows computer, as staff would, and closes the window again. GitHub runs it for every pull request.
param($App = (Join-Path $PSScriptRoot '..'), $Database = (Join-Path $PSScriptRoot '..\data\trophy-cat.db'))
$ErrorActionPreference = 'Stop'
$icon = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Trophy Cat.lnk'

function Wait-Until($what, [scriptblock]$test) {
  foreach ($try in 1..60) { if (& $test) { return Write-Output "ok: $what" }; Start-Sleep 1 }
  throw "Not after 60 seconds: $what"
}
# Not localhost: Windows tries its other address first and can lose two seconds, which looked like a program that had stopped.
function Test-Booth { try { (Invoke-WebRequest 'http://127.0.0.1:4180' -UseBasicParsing -TimeoutSec 2).Content.Contains('trophy-cat-booth') } catch { $false } }
function Get-Window { Get-Process | Where-Object { $_.MainWindowTitle -like '*Trophy Cat*' -and $_.ProcessName -in 'msedge', 'chrome' } }
function Get-Console { Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.ProcessName -in 'node', 'conhost', 'OpenConsole', 'WindowsTerminal' } }

# The computer that runs this check may have a console of its own.
$before = @(Get-Console)
$before | ForEach-Object { Write-Output "already open: $($_.ProcessName) '$($_.MainWindowTitle)'" }
Invoke-Item $icon
Wait-Until 'the game answers' { Test-Booth }
Wait-Until 'its window is open' { Get-Window }
Wait-Until 'the database is there' { Test-Path $Database }
Start-Sleep 8
$consoles = Get-Console | Where-Object { $_.Id -notin $before.Id }
if ($consoles) { throw "A console is on the screen: $($consoles | ForEach-Object { "$($_.ProcessName) '$($_.MainWindowTitle)'" })" }
Write-Output 'ok: no console window'

Stop-Process -Id (Get-NetTCPConnection -LocalPort 4180 -State Listen).OwningProcess -Force
Wait-Until 'the program was stopped by accident' { -not (Test-Booth) }
if (-not (Get-Window)) { throw 'The game closed with the program.' }
Invoke-Item $icon
Wait-Until 'the icon brings it back while the game is open' { Test-Booth }
Start-Sleep 5
if (-not (Test-Booth)) { throw 'It stopped although the game is open.' }

Wait-Until 'closing the windows stops the program' { Get-Window | ForEach-Object { [void]$_.CloseMainWindow() }; -not (Test-Booth) }

Move-Item (Join-Path $App 'dist') (Join-Path $App 'dist-away')
Invoke-Item $icon
Wait-Until 'a problem shows a message' { Get-Process powershell -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'Trophy Cat' } }
