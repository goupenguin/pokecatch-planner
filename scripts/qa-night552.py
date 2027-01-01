"""Two offline rounds. No publishing. Use a new log directory after any failure."""
import hashlib
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PIN65100 = 'd3c6e9c10a3976b819b77e1094833cfdcc7839cba434460670fa959235161d10'
PACKAGES = ('pcplanner-chrome.zip','pcplanner-firefox-android-nightly.xpi','pcplanner.user.js','version.json')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fingerprint():
    paths = [ROOT / name for name in PACKAGES]
    for folder in ('chrome', 'scripts', 'tests', 'manifests'):
        paths.extend(p for p in (ROOT / folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
    paths.extend([Path(os.environ['PCPSAVE']), *Path(os.environ['PCP_OFFICIAL']).glob('*')])
    fixtures = Path(os.environ.get('PCP_DIST633', ROOT / 'dist'))
    paths.extend(fixtures / ('public-06354' + suffix) for suffix in ('-app.js', '-boot.js', '.css'))
    paths.append(Path(os.environ.get('PCP_WEATHER633', fixtures / 'public-0635b-app.js')))
    for name in ('PCP_OFFICIAL440','PCP_PUBLIC_APP'):
        if name in os.environ:
            item = Path(os.environ[name])
            paths.extend(item.glob('*') if item.is_dir() else [item])
    if os.environ.get('PCP_HISTORY630'):
        paths.extend(Path(os.environ['PCP_HISTORY630']).glob('*/chrome/*.js'))
    return {p: digest(p) for p in paths if p.is_file()}


def main():
    if len(sys.argv) != 3:
        raise SystemExit('usage: python scripts/qa-night552.py OLD_6.5.100_ZIP NEW_LOG_DIRECTORY')
    old, out = (Path(arg).resolve() for arg in sys.argv[1:])
    if digest(old) != PIN65100:
        raise SystemExit('Expected the immutable Chrome 6.5.100 baseline')
    if out.is_relative_to(ROOT):
        raise SystemExit('Keep logs outside the checkout')
    out.mkdir(mode=0o700, exist_ok=False)
    frozen = fingerprint()

    def run(label, *cmd):
        if fingerprint() != frozen:
            raise SystemExit('Inputs changed before ' + label)
        print('Running', label, flush=True)
        with (out/(label+'.log')).open('xb') as log:
            result = subprocess.run(cmd,cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,
                                    env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
        if result.returncode or fingerprint() != frozen:
            raise SystemExit(label+' failed or inputs changed. Preserve logs and restart at round 1.')

    with tempfile.TemporaryDirectory() as temp:
        with zipfile.ZipFile(old) as z:
            z.extractall(temp)
        for i in (1,2):
            run(f'extra-{i}',sys.executable,'scripts/qa-extra454.py')
            run(f'all-{i}','node','scripts/qa-release443.cjs','--all','3')
            run(f'expanded-{i}','node','scripts/phone454.cjs')
            run(f'phone-{i}',sys.executable,'scripts/compare454.py',temp,str(out/f'comparison-{i}'))
            run(f'packages-{i}','node','scripts/verify-release.cjs')
    print('Offline rounds complete. Check real-device, full-load CPU and manual exceptions independently.')


if __name__ == '__main__':
    main()
