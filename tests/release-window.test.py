"""Check the project push rule without touching a live ref or recording a real release."""
import importlib.util
from pathlib import Path
import tempfile
from unittest.mock import patch
import io
import json
import os
import subprocess
import sys

spec = importlib.util.spec_from_file_location('window', Path(__file__).resolve().parents[1] / 'scripts/release-window.py')
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)


with tempfile.TemporaryDirectory() as folder, patch.object(w, 'git') as run:
    def fake(*args):
        if args[0] == 'show':
            return '{"version":"6.5.65"}' if args[1].startswith('old') else '{"version":"6.5.66"}'
        if args[0] == 'log':
            return '1000'
        if args[0] == 'diff':
            return ''
        assert args == ('rev-parse', '--git-common-dir')
        return folder
    run.side_effect = fake
    with patch.object(sys, 'stderr', io.StringIO()):
        assert w.check('old', 'oldPinned', 1001, '')
        assert not w.check('old', 'new', 4599, '')
        assert w.check('old', 'new', 4600, '')
        assert w.window('new')[:2] == ('6.5.66', 8200)
        assert w.window('old')[:2] == ('6.5.65', 4600)
        assert w.check('old', 'new', 1100, 'urgent fix')
        with patch.object(sys, 'argv', ['pre-push', 'origin']), patch.object(sys, 'stdin', io.StringIO(
            'refs/heads/a new refs/heads/side/a old\n')):
            run.reset_mock()
            assert w.main() and not run.called
print('PASS release window: metadata, 59:59, 60:00, later push, failed push, emergency, side')


def packages():
    """Use real Git blobs in an isolated repository. Never publish a test ref."""
    names = ('pcplanner-chrome.zip', 'pcplanner-firefox-android-nightly.xpi', 'pcplanner.user.js')
    fields = ('sha256', 'firefoxSha256', 'userscriptSha256')

    def commit(number='6.5.98', replaced=None, changed_hash=None, pin=None):
        info = dict.fromkeys(fields, 'a' * 64)
        info['version'] = number
        if pin:
            info.update(revision=pin, summary='metadata only', zip='pinned/' + pin)
        if changed_hash:
            info[changed_hash] = 'b' * 64
        Path('version.json').write_text(json.dumps(info, indent=2), encoding='utf-8')
        for name in names:
            Path(name).write_bytes(b'changed' if name == replaced else b'original')
        w.git('add', '.')
        w.git('-c', 'user.name=Planner Project', '-c', 'user.email=project@planner.invalid',
              '-c', 'commit.gpgsign=false', 'commit', '-qm', number)
        return w.git('rev-parse', 'HEAD')

    def allowed(revision):
        with patch.object(sys, 'argv', ['release-window.py', '--check-packages', revision]):
            return w.main()

    w.git('init', '-q')
    assert Path(w.git('rev-parse', '--show-toplevel')).resolve() == Path.cwd().resolve()
    w.git('config', 'core.autocrlf', 'false')
    before = commit()
    w.git('update-ref', 'refs/remotes/origin/main', before)
    Path('README.md').write_text('docs', encoding='utf-8')
    docs = commit()
    pinned = commit(pin=before)
    with patch.object(sys, 'stderr', io.StringIO()):
        assert allowed(before) and allowed(docs) and allowed(pinned)
        assert w.check(before, pinned, 1, '')
        for name, field in zip(names, fields):
            changed = commit(replaced=name)
            assert not w.check(before, changed, 1, 'urgent'), name
            assert not allowed(changed), name
            assert not allowed(commit(replaced=name, changed_hash=field)), field
            assert not allowed(commit(changed_hash=field)), field
        for number in ['6.5.97', '6.5.098', '6.5.98.0', 'invalid']:
            assert not allowed(commit(number)), number
        for number in ['6.5.99', '6.5.100', '6.6.0', '7.0.0']:
            assert allowed(commit(number, replaced=names[0])), number
    assert not Path('.git/planner-release-time.json').exists()


with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ):
    for key in list(os.environ):
        if key.startswith('GIT_'):
            del os.environ[key]
    here = Path.cwd()
    try:
        os.chdir(folder)
        packages()
    finally:
        os.chdir(here)
print('PASS release packages: same bytes, docs, pin, each file, stale manifest, version ordering, no clock writes')
