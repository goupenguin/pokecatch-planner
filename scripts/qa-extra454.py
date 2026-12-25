"""Additional checks per candidate round. Not a replacement for archived or release QA."""
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CASES = ('detail', 'market72', 'mini', 'pair81', 'queue', 'seven', 'trade-layout', 'ug-batch')

def run(*args, browser='chromium'):
    env = {k:v for k,v in os.environ.items() if k not in ('PCPSAVE', 'PCP_OFFICIAL')}
    env['PCP_LEGACY_BROWSER'] = browser
    print('RUN', *args, browser, flush=True)
    subprocess.run(args, cwd=ROOT, env=env, check=True)

if __name__ == '__main__':
    run('node', 'scripts/verify-release.cjs')
    run('node', 'scripts/combat454.cjs')
    run('node', 'scripts/test-ug-window216.cjs')
    for browser in ('chromium', 'firefox'):
        run(sys.executable, 'scripts/test-hud454.py', browser=browser)
    for case in CASES:
        run(sys.executable, 'scripts/test-'+case+'.py')
    run('node', 'scripts/verify-release.cjs')
    print('PASS extra checks, 8/8 legacy scenarios')
