"""Integrate completed side branches in an isolated release checkout."""
from pathlib import Path
import subprocess as sp
import sys

root = Path(__file__).resolve().parents[1]

def git(*args):
    return sp.check_output(['git', *args], cwd=root, text=True).strip()

def pending():
    git('fetch', '--no-tags', '--prune', 'origin',
        '+refs/heads/*:refs/remotes/origin/*')
    if git('rev-parse', '--is-shallow-repository') != 'false':
        sys.exit('Full history required for release')
    refs = git('for-each-ref', '--format=%(objectname) %(refname:strip=3)',
               '--no-merged=HEAD', 'refs/remotes/origin')
    result = []
    for row in refs.splitlines():
        sha, name = row.split(' ', 1)
        if name == 'main':
            sys.exit('main advanced. Synchronize and retest before packaging')
        if name.startswith(('side/', 'side-')) or name == 'side':
            title = git('show', '-s', '--format=%s', sha)
            if title.startswith('[draft] '):
                print('Deferred draft', name, sha)
            elif title.startswith('[ready] '):
                result.append((name, sha))
            else:
                sys.exit('Unclassified side branch: ' + name + ' ' + sha)
    return sorted(result)

if __name__ == '__main__':
    if sys.argv[1:] == ['--merge']:
        if not git('branch', '--show-current').startswith('release/') or git('status', '--porcelain'):
            sys.exit('Use a clean release/* branch')
        for name, sha in pending():
            git('merge', '--no-ff', '-m', 'Integrate ' + name, sha)
            print('Integrated', name, sha)
    elif sys.argv[1:]:
        sys.exit('Usage: check-sides.py [--merge]')
    missing = pending()
    if missing:
        sys.exit('Run python src/check-sides.py --merge before packaging: ' + repr(missing))
    print('PASS side branch check')
