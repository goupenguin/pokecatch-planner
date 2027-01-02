"""Additional checks per candidate round. Not a replacement for archived or release QA."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CASES = ('detail', 'market72', 'mini', 'pair81', 'queue', 'seven', 'trade-layout', 'ug-batch')

def run(*args, browser='chromium'):
    env = {k:v for k,v in os.environ.items() if k not in ('PCPSAVE', 'PCP_OFFICIAL')}
    if 'tests/audit679-stress.ui.cjs' in args:
        env['PCP_CLIENT'] = '06354'
    if 'tests/vx633-priority-friends-rotom.test.cjs' in args:
        env['PCP_PUBLIC_APP'] = str(Path(os.environ['PCP_OFFICIAL']) / 'game440.js')
        env.setdefault('PCP_WEATHER633', str(Path(env.get('PCP_DIST633','dist')) / 'public-0635b-app.js'))
    if 'tests/vx576-fast-feed.ui.cjs' in args:
        env.setdefault('PCP_OFFICIAL440',os.environ.get('PCP_OFFICIAL','dist/official'))
        env.setdefault('PCP_PUBLIC_APP',str(Path(env['PCP_OFFICIAL440'])/'game440.js'))
    env['PCP_LEGACY_BROWSER'] = env['ENGINE407'] = browser
    print('RUN', *args, browser, flush=True)
    subprocess.run(args, cwd=ROOT, env=env, check=True)

if __name__ == '__main__':
    run('node', 'scripts/verify-release.cjs')
    run('node', 'scripts/combat454.cjs')
    run('node','scripts/training576.cjs')
    run('node','tests/night576.test.cjs')
    run('node','tests/arc422-split.test.cjs')
    run('node','tests/lend422.test.cjs')
    run('node','tests/ug910-table.test.cjs')
    run('node','tests/ug874-shared.test.cjs')
    run('node','tests/night874.test.cjs')
    run('node','tests/night627.test.cjs')
    run('node','tests/night630.test.cjs')
    run('node','tests/night631.test.cjs')
    run('node','tests/cycle484.test.cjs')
    # Measure before the long UI suites. Retain both browsers and the original limits.
    for browser in ('chromium', 'firefox'):
        run('node','tests/vx576-fast-feed.ui.cjs',browser=browser)
    run('node','tests/night629-depth.test.cjs')
    run('node','tests/night629-bloc.test.cjs')
    run('node','tests/vx617-joint-watchdog.test.cjs')
    run('node','tests/plan678-pension.ui.cjs')
    run('node','tests/plan666-raid.official.cjs',str(Path(os.environ['PCP_OFFICIAL'])/'game440.js'))
    for case in ('npc440','npc482','npc576'):
        run('node','tests/'+case+'.test.cjs')
    run('node', 'scripts/test-ug-window216.cjs')
    with tempfile.TemporaryDirectory() as tmp:
        fixture = Path(tmp) / 'tower.json'
        fixture.write_bytes(subprocess.check_output(['node','scripts/fixture-tower552.cjs'], cwd=ROOT))
        run('node', 'scripts/tower454.cjs', str(fixture))
        run('node', 'scripts/audit-tower222.cjs', str(fixture))
    for browser in ('chromium', 'firefox'):
        run(sys.executable, 'scripts/test-hud454.py', browser=browser)
        run(sys.executable, 'scripts/test-tower630.py', browser=browser)
        run('node', 'tests/hunt-origin552.ui.cjs', browser=browser)
    run('node','tests/vx633-priority-friends-rotom.test.cjs')
    for browser in ('chromium', 'firefox'):
        run('node','tests/audit679-stress.ui.cjs',browser=browser)
    for case in CASES:
        run(sys.executable, 'scripts/test-'+case+'.py')
    run('node', 'scripts/verify-release.cjs')
    # A manual success must not turn the archived automatic action green.
    run(sys.executable, 'tests/market72-original628.py')
    print('All 8 scripts and the original market assertion completed.')
