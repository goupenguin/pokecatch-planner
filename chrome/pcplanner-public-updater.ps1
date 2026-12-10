# PC规划器 公开仓库自动更新（不用令牌，朋友也能用）
# 读 goupenguin/pokecatch-planner 根目录的 version.json + pcplanner-chrome.zip
# 扩展目录：脚本所在文件夹（安装时复制进扩展目录），或同目录 .pcplanner-ext-path 里写的路径
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$pathFile = Join-Path $here '.pcplanner-ext-path'
$ext = if (Test-Path $pathFile) { (Get-Content $pathFile -Raw).Trim() } else { $here }
# 如果脚本在用户目录的副本，而路径文件指向扩展
if (-not (Test-Path (Join-Path $ext 'manifest.json'))) {
  $cand = Join-Path $here 'manifest.json'
  if (Test-Path $cand) { $ext = $here }
}
$repoRaw = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main'
$log = Join-Path $env:USERPROFILE '.pcplanner-public-updater.log'
function Log($m){ "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Add-Content -Path $log -Encoding UTF8 }
try {
  if (-not (Test-Path (Join-Path $ext 'manifest.json'))) { Log "找不到扩展文件夹：$ext"; exit 1 }
  $remote = Invoke-RestMethod -Uri "$repoRaw/version.json" -Headers @{ 'User-Agent' = 'pcplanner-public-updater' }
  $local = '0'
  $mf = Join-Path $ext 'manifest.json'
  $local = (Get-Content $mf -Raw -Encoding UTF8 | ConvertFrom-Json).version
  if ([version]$remote.version -le [version]$local) { exit 0 }
  Log "发现新版本 $($remote.version)（本地 $local），开始下载"
  $zip = Join-Path $env:TEMP 'pcplanner-chrome-public.zip'
  Invoke-WebRequest -Uri "$repoRaw/pcplanner-chrome.zip" -Headers @{ 'User-Agent' = 'pcplanner-public-updater' } -OutFile $zip
  $tmp = Join-Path $env:TEMP 'pcplanner-public-new'
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  # zip 根可能直接是文件，也可能套了一层文件夹
  $src = $tmp
  $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
  if ($inner -and -not (Test-Path (Join-Path $tmp 'manifest.json')) -and (Test-Path (Join-Path $inner.FullName 'manifest.json'))) { $src = $inner.FullName }
  Get-ChildItem $src -Recurse -File | Where-Object { $_.Name -ne 'manifest.json' } | ForEach-Object {
    $rel = $_.FullName.Substring($src.Length).TrimStart('\')
    $dst = Join-Path $ext $rel; New-Item -ItemType Directory -Path (Split-Path $dst) -Force | Out-Null
    Copy-Item $_.FullName $dst -Force }
  Copy-Item (Join-Path $src 'manifest.json') $mf -Force
  Remove-Item $tmp -Recurse -Force; Remove-Item $zip -Force
  Log "已更新到 $($remote.version)"
} catch { Log "出错：$($_.Exception.Message)" }
