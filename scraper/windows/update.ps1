# Unpacks a new copy of the scraper and restarts it. Used by deploy.sh; ASCII only.
#   -Mode docker : the folder holds docker-compose.yml (the NAS)
#   -Mode task   : the folder is <root>\app, run by the "WSS price scraper" scheduled task
param([Parameter(Mandatory)][string]$Archive, [Parameter(Mandatory)][string]$Dir, [ValidateSet('docker', 'task')][string]$Mode = 'docker')
$ErrorActionPreference = 'Stop'
$task = 'WSS price scraper'

if ($Mode -eq 'task') {
  Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
  # only the scraper's own node process, found by its folder
  Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object { $_.CommandLine -match 'tsx src/main\.ts' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

tar -xzf $Archive -C $Dir
if ($LASTEXITCODE -ne 0) { throw 'tar failed' }
Remove-Item $Archive -Force
Set-Location $Dir

if ($Mode -eq 'task') {
  $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Split-Path -Parent $Dir) 'browsers'
  cmd /c 'npm ci --omit=dev --no-audit --no-fund < nul > nul 2>&1'
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
  Start-ScheduledTask -TaskName $task
  Start-Sleep -Seconds 8
  Write-Output ("task: " + (Get-ScheduledTask -TaskName $task).State)
  Get-Content (Join-Path (Split-Path -Parent $Dir) 'logs\scraper.log') -Tail 2
} else {
  cmd /c 'docker compose up -d --build < nul > "%TEMP%\wss-up.log" 2>&1'
  if ($LASTEXITCODE -ne 0) { Get-Content "$env:TEMP\wss-up.log" -Tail 15; throw 'docker compose failed' }
  Start-Sleep -Seconds 8
  cmd /c 'docker ps --filter name=wss-price-scraper --format "{{.Names}}  {{.Status}}"'
  cmd /c 'docker logs --tail 2 wss-price-scraper 2>&1'
}
