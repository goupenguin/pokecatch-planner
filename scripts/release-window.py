#!/usr/bin/env python
"""PokeCatch release interval. Run directly for status, or as a repository pre-push check."""
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

INTERVAL = 3600
BEIJING = timezone(timedelta(hours=8))
PACKAGES = ('pcplanner-chrome.zip', 'pcplanner-firefox-android-nightly.xpi', 'pcplanner.user.js')
HASHES = ('sha256', 'firefoxSha256', 'userscriptSha256')


def git(*args):
    return subprocess.check_output(['git', *args], encoding='utf-8').strip()


def manifest(ref):
    return json.loads(git('show', ref + ':version.json'))


def package_change(previous, candidate):
    """Installed clients only offer updates for strictly greater version numbers."""
    old, new = manifest(previous), manifest(candidate)
    before, after = old['version'], new['version']
    if before != after:
        if (all(isinstance(v, str) and re.fullmatch(r'[0-9]{1,5}(?:\.[0-9]{1,5}){2}', v)
                for v in (before, after))
                and tuple(map(int, after.split('.'))) > tuple(map(int, before.split('.')))):
            return 'new'
        print(f'版本号须高于已发布的 {before}，当前为 {after}。', file=sys.stderr)
        return 'blocked'
    # Compare tracked blobs as well as advertised hashes. A stale manifest
    # must not turn a replaced package into a metadata-only change.
    changed = git('diff', '--no-ext-diff', '--no-renames', '--name-only',
                  previous, candidate, '--', *PACKAGES).splitlines()
    changed += [key for key in HASHES if old.get(key) != new.get(key)]
    if changed:
        print(f'{before} 已发布，以下文件或校验值已变化，请升版后重建三端包。'
              + '、'.join(changed), file=sys.stderr)
        return 'blocked'
    return 'same'


def window(ref):
    old = manifest(ref)['version']
    changed = int(git('log', '--first-parent', '-1', '--format=%ct',
                      '-G', '^[[:space:]]*"version"[[:space:]]*:', ref, '--', 'version.json'))
    stamp = Path(git('rev-parse', '--git-common-dir')) / 'planner-release-time.json'
    if stamp.is_file():
        record = json.loads(stamp.read_text(encoding='utf-8'))
        if record['version'] == old:
            changed = max(changed, record['at'])
    return old, changed + INTERVAL, stamp


def check(previous, candidate, now, urgent):
    if candidate:
        change = package_change(previous, candidate)
        if change != 'new':
            return change == 'same'
    old, earliest, stamp = window(previous)
    when = datetime.fromtimestamp(earliest, BEIJING).strftime('%Y-%m-%d %H:%M:%S')
    print(f'上版 {old}，常规发版最早在北京时间 {when}。', file=sys.stderr)
    if now < earliest and not urgent:
        print('请合并已验收的改动，间隔满 60 分钟再发布。只有紧急修复可用 PCP_URGENT_FIX 说明原因。', file=sys.stderr)
        return False
    if candidate:
        if now < earliest:
            print('本次为紧急修复。请在交接里记录原因。', file=sys.stderr)
        # Only used after the remote confirms this version. Failed pushes do not start a new hour.
        temp = stamp.with_suffix(f'.{os.getpid()}.tmp')
        temp.write_text(json.dumps({'version': manifest(candidate)['version'], 'at': now}), encoding='utf-8')
        temp.replace(stamp)
    return True


def main():
    if hasattr(sys.stderr, 'reconfigure'):
        sys.stderr.reconfigure(encoding='utf-8')
    now = int(time.time())
    if len(sys.argv) == 1:
        return check('origin/main', None, now, False)
    if sys.argv[1] == '--check-packages':
        if len(sys.argv) != 3:
            print('用法 python scripts/release-window.py --check-packages REV', file=sys.stderr)
            return False
        candidate = git('rev-parse', '--verify', '--end-of-options', sys.argv[2] + '^{commit}')
        return package_change('origin/main', candidate) != 'blocked'
    if sys.argv[1] != 'origin':
        return True
    for line in sys.stdin:
        _, new, ref, old = line.split()
        if ref == 'refs/heads/main' and new.strip('0') and old.strip('0'):
            if not check(old, new, now, os.environ.get('PCP_URGENT_FIX', '').strip()):
                return False
    return True


if __name__ == '__main__':
    sys.exit(0 if main() else 1)
