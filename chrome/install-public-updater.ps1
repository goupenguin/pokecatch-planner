# 朋友双击「安装自动更新.bat」一次：记下当前扩展文件夹，并注册每 10 分钟的定时任务（不用令牌）
$ErrorActionPreference = 'Stop'
$ext = (Resolve-Path $PSScriptRoot).Path
if (-not (Test-Path (Join-Path $ext 'manifest.json'))) {
  Write-Host "请把本脚本放在解压后的扩展文件夹里再运行（同目录要有 manifest.json）。"
  exit 1
}
$dstDir = Join-Path $env:USERPROFILE 'pcplanner-public-updater'
New-Item -ItemType Directory -Path $dstDir -Force | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'pcplanner-public-updater.ps1') (Join-Path $dstDir 'pcplanner-public-updater.ps1') -Force
Set-Content -Path (Join-Path $dstDir '.pcplanner-ext-path') -Value $ext -Encoding UTF8
# 扩展目录里也留一份路径，方便就地跑
Set-Content -Path (Join-Path $ext '.pcplanner-ext-path') -Value $ext -Encoding UTF8
$ps1 = Join-Path $dstDir 'pcplanner-public-updater.ps1'
$act = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$ps1`""
$t1 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 10) -RepetitionDuration ([TimeSpan]::MaxValue)
$t2 = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -TaskName 'PC规划器公开自动更新' -Action $act -Trigger $t1,$t2 -Force | Out-Null
# 立刻跑一次
powershell -NoProfile -ExecutionPolicy Bypass -File $ps1
Write-Host ""
Write-Host "已安装。扩展文件夹：$ext"
Write-Host "以后大约每 10 分钟会自动检查公开仓库有没有新版本。"
Write-Host "不需要令牌。你原来的私有仓库更新（如果有）不受影响。"
