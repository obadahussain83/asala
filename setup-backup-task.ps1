$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$node = (Get-Command node.exe).Source
$action = New-ScheduledTaskAction -Execute $node -Argument ('"' + (Join-Path $root 'backup-local.mjs') + '"') -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Daily -At 8pm
$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
Register-ScheduledTask -TaskName 'EnasNails-EncryptedBackup' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Get-ScheduledTask -TaskName 'EnasNails-EncryptedBackup' | Select-Object TaskName,State
Get-ScheduledTaskInfo -TaskName 'EnasNails-EncryptedBackup' | Select-Object NextRunTime
