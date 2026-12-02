# Installs the price scraper on a Windows machine without Docker (needs Node 22+ and Git).
# Run from an elevated PowerShell:  powershell -ExecutionPolicy Bypass -File windows\install.ps1
# Layout:  <root>\app (this folder's parent)  <root>\repo  <root>\key  <root>\logs  <root>\browsers
$ErrorActionPreference = 'Stop'
$app  = Split-Path -Parent $PSScriptRoot
$root = Split-Path -Parent $app
$task = 'WSS price scraper'

foreach ($d in 'key', 'logs', 'browsers') { New-Item -ItemType Directory -Force -Path (Join-Path $root $d) | Out-Null }

# a deploy key made on this machine; the private half never leaves it
$key = Join-Path $root 'key\id_ed25519'
if (-not (Test-Path $key)) {
  & ssh-keygen -q -t ed25519 -N '""' -C ("wss-price-scraper@" + $env:COMPUTERNAME) -f $key
  if ($LASTEXITCODE -ne 0) { throw 'ssh-keygen failed' }
}
# ssh refuses a private key other accounts can read
& icacls $key /inheritance:r /grant:r "$($env:USERNAME):F" /grant:r 'SYSTEM:F' /grant:r 'Administrators:F' | Out-Null

Push-Location $app
try {
  $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $root 'browsers'
  & npm ci --omit=dev --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
  & npx playwright install chromium
  if ($LASTEXITCODE -ne 0) { throw 'playwright install failed' }
} finally { Pop-Location }

# runs at startup whether or not anyone is signed in, and comes back if it stops
$action    = New-ScheduledTaskAction -Execute (Join-Path $PSScriptRoot 'run.cmd') -WorkingDirectory $app
$trigger   = New-ScheduledTaskTrigger -AtStartup
# the account as Windows names it (over SSH, USERDOMAIN is not the machine name)
$me        = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $me -LogonType S4U -RunLevel Limited
$settings  = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 99 -RestartInterval (New-TimeSpan -Minutes 5) `
  -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null

Write-Output "installed: task '$task'"
Write-Output 'public key (add to the GitHub repository as a deploy key with write access):'
Get-Content ($key + '.pub')
