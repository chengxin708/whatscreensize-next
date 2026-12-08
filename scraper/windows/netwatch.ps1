# Network watchdog for the office PC, which reaches the internet only over Wi-Fi. ASCII only.
# On 2026-12-07 its Intel Wi-Fi driver failed ("internal error and has failed"): the PC stayed on
# but offline for 16 hours, so the price scraper could not push. This brings the adapter back.
#
# Run every 5 minutes as SYSTEM by the "WSS network watchdog" task (install-netwatch.ps1).
#   router not answering for 10 min           -> restart the Wi-Fi adapter (once per outage)
#   still not answering 30 min after that     -> restart the PC, at most once every 6 hours
# When the router answers but the internet does not, the fault is not on this PC: nothing is done.
#
# Testing without touching anything:
#   netwatch.ps1 -DryRun -Simulate local -At 2026-12-08T10:00:00 -StateFile C:\Temp\nw.json -LogFile C:\Temp\nw.log
param(
  [string]$Adapter = 'Wi-Fi',
  [string]$StateFile = 'C:\wss-scraper\netwatch-state.json',
  [string]$LogFile = 'C:\wss-scraper\logs\netwatch.log',
  [int]$RestartAfterMin = 10,
  [int]$RebootAfterMin = 30,
  [int]$RebootEveryHours = 6,
  [switch]$DryRun,
  [ValidateSet('', 'ok', 'internet', 'local')][string]$Simulate = '',
  # pretend it is this time (testing); a separate name from $now, since PowerShell names ignore case
  [string]$At = ''
)
$ErrorActionPreference = 'Continue'
$now = if ($At) { [datetime]::Parse($At) } else { Get-Date }

function Log([string]$msg) {
  $dir = Split-Path -Parent $LogFile
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  Add-Content -Path $LogFile -Value ('[' + $now.ToString('yyyy-MM-dd HH:mm:ss') + '] ' + $msg)
  if ((Get-Item $LogFile).Length -gt 1MB) {
    $keep = Get-Content $LogFile -Tail 2000
    Set-Content -Path $LogFile -Value $keep
  }
}

function TcpOk([string]$hostName, [int]$port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $task = $client.ConnectAsync($hostName, $port)
    return ($task.Wait(5000) -and $client.Connected)
  } catch { return $false } finally { $client.Close() }
}

function ToDate($s) { if ($s) { [datetime]::Parse($s, $null, [Globalization.DateTimeStyles]::RoundtripKind) } else { $null } }

# --- state kept between runs ---
$state = @{ localDownSince = $null; adapterRestartedAt = $null; lastRebootAt = $null; internetDownSince = $null }
if (Test-Path $StateFile) {
  try {
    $saved = Get-Content $StateFile -Raw | ConvertFrom-Json
    foreach ($k in @($state.Keys)) { if ($saved.$k) { $state[$k] = ToDate $saved.$k } }
  } catch { Log "state file unreadable, starting fresh: $_" }
}
function Save {
  $out = @{}
  foreach ($k in $state.Keys) { $out[$k] = if ($state[$k]) { $state[$k].ToString('o') } else { $null } }
  Set-Content -Path $StateFile -Value ($out | ConvertTo-Json)
}

# --- what is wrong, if anything ---
if ($Simulate) {
  $condition = $Simulate
} elseif ((TcpOk 'github.com' 443) -or (TcpOk '1.1.1.1' 443)) {
  $condition = 'ok'
} else {
  $route = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -InterfaceAlias $Adapter -ErrorAction SilentlyContinue | Select-Object -First 1
  $gatewayOk = $route -and $route.NextHop -ne '0.0.0.0' -and (Test-Connection $route.NextHop -Count 2 -Quiet)
  $condition = if ($gatewayOk) { 'internet' } else { 'local' }
}

if ($condition -eq 'ok') {
  if ($state.localDownSince) { Log ("back online; this PC's network was down since " + $state.localDownSince.ToString('yyyy-MM-dd HH:mm')) }
  elseif ($state.internetDownSince) { Log ("back online; the internet was down since " + $state.internetDownSince.ToString('yyyy-MM-dd HH:mm')) }
  $state.localDownSince = $null; $state.adapterRestartedAt = $null; $state.internetDownSince = $null
  Save
  exit 0
}

if ($condition -eq 'internet') {
  # the router answers, so the adapter works: an outage upstream, nothing here would fix it
  if (-not $state.internetDownSince) { $state.internetDownSince = $now; Log 'internet unreachable but the router answers: not this PC, leaving it alone' }
  $state.localDownSince = $null; $state.adapterRestartedAt = $null
  Save
  exit 0
}

# condition 'local': the router does not answer over the Wi-Fi adapter
$state.internetDownSince = $null
if (-not $state.localDownSince) {
  $state.localDownSince = $now
  Log "router not answering over $Adapter; watching"
  Save
  exit 0
}
$downMin = ($now - $state.localDownSince).TotalMinutes

if (-not $state.adapterRestartedAt) {
  if ($downMin -ge $RestartAfterMin) {
    Log ("down {0:N0} min: restarting the $Adapter adapter" -f $downMin)
    $state.adapterRestartedAt = $now
    Save
    if (-not $DryRun) {
      $job = Start-Job -ScriptBlock { param($a) Restart-NetAdapter -Name $a -Confirm:$false -ErrorAction Stop } -ArgumentList $Adapter
      if (Wait-Job $job -Timeout 90) {
        try { Receive-Job $job -ErrorAction Stop | Out-Null; Log 'adapter restarted' } catch { Log "adapter restart failed: $_" }
      } else {
        Log 'adapter restart did not finish within 90 s'
      }
      Remove-Job $job -Force -ErrorAction SilentlyContinue
    }
  }
  exit 0
}

$sinceRestartMin = ($now - $state.adapterRestartedAt).TotalMinutes
if ($sinceRestartMin -lt $RebootAfterMin) { exit 0 }

if ($state.lastRebootAt -and ($now - $state.lastRebootAt).TotalHours -lt $RebootEveryHours) {
  # log once per hour at most, so a long outage does not fill the log
  if ([int]$sinceRestartMin % 60 -lt 5) { Log ('still down; already restarted the PC at ' + $state.lastRebootAt.ToString('yyyy-MM-dd HH:mm') + ', waiting') }
  exit 0
}

Log ("still down {0:N0} min after the adapter restart: restarting the PC" -f $sinceRestartMin)
$state.lastRebootAt = $now
$state.localDownSince = $null
$state.adapterRestartedAt = $null
Save
if (-not $DryRun) {
  shutdown.exe /r /t 60 /d p:4:5 /c 'WSS network watchdog: Wi-Fi down, restarting'
}
exit 0
