param(
    [Parameter(Mandatory=$true)][ValidatePattern('^\d+\.\d+\.\d+(\.\d+)?$')][string]$Version,
    [Parameter(Mandatory=$true)][string]$SavePath,
    [switch]$Push
)
$ErrorActionPreference = 'Stop'
$save = (Resolve-Path -LiteralPath $SavePath).Path
function Check-Save {
    if ((Get-FileHash -LiteralPath $save -Algorithm SHA256).Hash -ne '768a72707bdd83a8954fc588b2264fd19fa416386d3aeb3248a9056819aa942b') {
        throw 'Read-only save SHA256 mismatch'
    }
}
function Run-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "git $args failed" }
}
function Check-Remote {
    Run-Git fetch origin main
    if ((Run-Git branch --show-current) -ne 'main' -or (Run-Git rev-parse HEAD) -ne (Run-Git rev-parse origin/main)) {
        throw 'Expected main at origin/main. Reconcile changes before publishing.'
    }
}
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    Check-Remote
    Check-Save
    & node src/test-mega-dex.cjs $save
    if ($LASTEXITCODE) { throw 'Mega regression failed' }
    & python scripts/package_release.py $Version
    if ($LASTEXITCODE) { throw 'Package verification failed' }
    Check-Save
    if ($Push) {
        Run-Git add -- version.json firefox-version.json updates.json pcplanner-chrome.zip pcplanner-firefox-android-nightly.xpi
        Run-Git diff --exit-code --quiet
        Run-Git diff --cached --check
        $staged = Run-Git diff --cached --name-only
        if ($staged -match '(^|/)(save-real\.json|src-live/|\.env|.*\.pem$)' -or $staged -notcontains 'src/manifest.json' -or $staged -notcontains 'chrome/manifest.json') {
            throw 'Review staged files and stage both updated manifests before publishing'
        }
        Check-Remote
        Check-Save
        Run-Git commit -m "Release $Version"
        Run-Git push origin HEAD:main
        Run-Git fetch origin main
        if ((Run-Git rev-parse HEAD) -ne (Run-Git rev-parse origin/main)) { throw 'Remote verification failed' }
    }
} finally { Pop-Location }
