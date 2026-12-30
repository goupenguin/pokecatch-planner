"""Check the project push rule without touching a live ref or recording a real release."""
import importlib.util
from pathlib import Path
import tempfile
from unittest.mock import patch
import io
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
