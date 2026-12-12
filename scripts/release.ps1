[CmdletBinding(DefaultParameterSetName='Check')]
param(
    [Parameter(Mandatory, ParameterSetName='Build')]
    [string]$Version,
    [Parameter(Mandatory, ParameterSetName='Publish')]
    [switch]$Push,
    [string]$SavePath
)
$ErrorActionPreference = 'Stop'
if (!$SavePath) { $SavePath = Join-Path $PSScriptRoot '..\..\..\v042\save\save-real.json' }
$save = (Resolve-Path -LiteralPath $SavePath).ProviderPath
$options = @('-B', (Join-Path $PSScriptRoot 'release.py'), '--save', $save)
if ($Version) { $options += @('--version', $Version) }
if ($Push) { $options += '--push' }
& python @options
if ($LASTEXITCODE -ne 0) { throw 'Release checks failed.' }
