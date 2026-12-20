"""Run consecutive offline gates on one candidate. Never package or publish.

Run after fetching origin/main. Capture stdout locally, including failures.
Hardware, service rules, real-save reconciliation and signatures need separate checks.
"""
import hashlib
import io
import json
import os
import runpy
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(['git', *args], cwd=root)


def frozen():
    # Include untracked source/test files, exclude local inputs outside these paths.
    if git('status', '--porcelain', '--untracked-files=all', '--', '.', ':(exclude)save/**'):
        raise SystemExit('Candidate or harness has uncommitted changes')
    return git('rev-parse', 'HEAD', 'origin/main').decode().split()


def baseline(folder, main):
    def read(path):
        return git('show', main + ':' + path)
    for file in ('version.json', 'REQUESTS.md'):
        (folder/file).write_bytes(read(file))
    meta = json.loads((folder/'version.json').read_bytes())
    raw = read('pcplanner-chrome.zip')
    if hashlib.sha256(raw).hexdigest() != meta['sha256']:
        raise SystemExit('Previous Chrome digest mismatch')
    old = folder/'chrome'
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        if len(set(z.namelist())) != len(z.namelist()) or z.testzip() is not None:
            raise SystemExit('Previous Chrome archive corrupted')
        for item in z.namelist():
            dst = (old/item).resolve()
            if old not in dst.parents or dst.is_dir() or item.endswith('/'):
                raise SystemExit('Invalid previous Chrome file')
            dst.parent.mkdir(exist_ok=True, parents=True)
            dst.write_bytes(z.read(item))
    if json.loads((old/'manifest.json').read_bytes())['version'] != meta['version']:
        raise SystemExit('Previous Chrome version mismatch')
    print('Baseline', meta['version'], meta['sha256'], flush=True)
    return old


def main():
    pinned = frozen()
    print('Candidate and baseline', *pinned, flush=True)
    with tempfile.TemporaryDirectory(prefix='night222-') as tmp:
        old = baseline(Path(tmp), pinned[1])
        def check_pinned():
            if frozen() != pinned:
                raise SystemExit('Candidate or main changed. Restart at round 1')

        def full(rnd):
            check_pinned()
            print('BEGIN full regression', rnd, flush=True)
            cmd = [sys.executable, 'src/verify-release.py', '--tests', '--baseline', old]
            rc = subprocess.run(cmd, cwd=root).returncode
            if rc:
                raise SystemExit(f'FAIL round {rnd} exit {rc}. Restart at round 1')
            check_pinned()

        # Check the actual package before timing an ineligible candidate.
        subprocess.run([sys.executable, 'src/verify-release.py'], cwd=root, check=True)
        check_pinned()
        os.environ['TZ'] = 'Asia/Shanghai'
        bench = runpy.run_path(str(root/'scripts/bench-work216.py'))
        rc = bench['compare']([old, root/'chrome'], before_round=full)
        check_pinned()
        if rc:
            raise SystemExit('Invalid work or missed CPU target. Restart at round 1')
        print('Two offline rounds complete. No release was performed.', flush=True)


if __name__ == '__main__':
    main()
