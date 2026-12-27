# Opens the desktop icon on a real Windows computer, as staff would, and closes the window again. GitHub runs it for every pull request.
$ErrorActionPreference = 'Stop'
$database = Join-Path $PSScriptRoot '..\data\trophy-cat.db'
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
Wait-Until 'the database is there' { Test-Path $database }
Start-Sleep 8
$consoles = Get-Console | Where-Object { $_.Id -notin $before.Id }
if ($consoles) { throw "A console is on the screen: $($consoles | ForEach-Object { "$($_.ProcessName) '$($_.MainWindowTitle)'" })" }
Write-Output 'ok: no console window'

Stop-Process -Id (Get-NetTCPConnection -LocalPort 4180 -State Listen).OwningProcess -Force
function Show-State($when) {
  Write-Output "--- $when"
  $env:P = (Resolve-Path (Join-Path $PSScriptRoot '..\data\window')).Path
  node -e "const f=require('fs'),p=process.env.P;console.log(f.readdirSync(p).join(' '));for(const n of ['lockfile','SingletonLock'])try{console.log(n,!!f.lstatSync(p+'/'+n,{throwIfNoEntry:false}))}catch(e){console.log(n,e.code,e.message)}"
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe' or Name='node.exe' or Name='powershell.exe'" | Where-Object { $_.CommandLine -notlike '*--type=*' } | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }
  Get-Process | Where-Object { $_.MainWindowTitle } | ForEach-Object { "$($_.Id) $($_.ProcessName) '$($_.MainWindowTitle)'" }
}
Show-State 'after kill'
Wait-Until 'the program was stopped by accident' { -not (Test-Booth) }
if (-not (Get-Window)) { throw 'The game closed with the program.' }
Invoke-Item $icon
Wait-Until 'the icon brings it back while the game is open' { Test-Booth }
foreach ($n in 1..4) { Start-Sleep 1; Show-State "$n s after"; Test-Booth }
if (-not (Test-Booth)) { throw 'It stopped although the game is open.' }

Wait-Until 'closing the windows stops the program' { Get-Window | ForEach-Object { [void]$_.CloseMainWindow() }; -not (Test-Booth) }

Move-Item (Join-Path $PSScriptRoot '..\dist') (Join-Path $PSScriptRoot '..\dist-away')
Invoke-Item $icon
Wait-Until 'a problem shows a message' { Get-Process powershell -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'Trophy Cat' } }
