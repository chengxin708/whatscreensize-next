# Registers the "WSS network watchdog" task: netwatch.ps1 every 5 minutes, as SYSTEM. ASCII only.
# Run once on the office PC from an elevated shell (an ssh session as an admin user is elevated):
#   powershell -NoProfile -ExecutionPolicy Bypass -File C:\wss-scraper\app\windows\install-netwatch.ps1
$ErrorActionPreference = 'Stop'
$task = 'WSS network watchdog'
$script = Join-Path $PSScriptRoot 'netwatch.ps1'

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$script`""
$every5 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$boot = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Minutes 4) -MultipleInstances IgnoreNew -StartWhenAvailable `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $task -Action $action -Trigger @($every5, $boot) -Principal $principal -Settings $settings -Force | Out-Null

$t = Get-ScheduledTask -TaskName $task
Write-Output ("task: " + $t.State + ", repeats every " + $t.Triggers[0].Repetition.Interval + " for " + $(if ($t.Triggers[0].Repetition.Duration) { $t.Triggers[0].Repetition.Duration } else { 'ever' }))
