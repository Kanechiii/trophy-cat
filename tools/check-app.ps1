# Opens the desktop icon on a real Windows computer, as staff would, and closes the window again. GitHub runs it for every pull request.
$ErrorActionPreference = 'Stop'
$database = Join-Path $PSScriptRoot '..\data\trophy-cat.db'
$icon = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Trophy Cat.lnk'

function Wait-Until($what, [scriptblock]$test) {
  foreach ($try in 1..60) { if (& $test) { return Write-Output "ok: $what" }; Start-Sleep 1 }
  throw "Not after 60 seconds: $what"
}
function Test-Booth { try { (Invoke-WebRequest 'http://localhost:4180' -UseBasicParsing -TimeoutSec 2).Content.Contains('trophy-cat-booth') } catch { $false } }
function Get-Window { Get-Process | Where-Object { $_.MainWindowTitle -like '*Trophy Cat*' -and $_.ProcessName -in 'msedge', 'chrome' } }

Invoke-Item $icon
Wait-Until 'the game answers' { Test-Booth }
Wait-Until 'its window is open' { Get-Window }
Wait-Until 'the database is there' { Test-Path $database }
Start-Sleep 8
Get-Window | ForEach-Object { Write-Output "$($_.ProcessName): $($_.MainWindowTitle)"; [void]$_.CloseMainWindow() }
Wait-Until 'closing the window stops the program' { -not (Test-Booth) }

Invoke-Item $icon
Wait-Until 'it opens a second time' { Test-Booth }
