"""Run all eight original offline scenarios. Any failure blocks release."""
from pathlib import Path
import os, subprocess, sys
root=Path(__file__).resolve().parents[1]
failures=[]
for case in ('detail','market72','mini','pair81','queue','seven','trade-layout','ug-batch'):
    env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1')
    print('BEGIN',case,env.get('PCP_LEGACY_BROWSER','chromium'),flush=True)
    result=subprocess.run([sys.executable,'-u',str(root/'scripts'/f'test-{case}.py')],cwd=root,env=env)
    if result.returncode:
        failures.append(case)
    print('FAIL' if result.returncode else 'PASS',case,flush=True)
if failures:
    raise SystemExit('Failed scenarios: '+', '.join(failures))
