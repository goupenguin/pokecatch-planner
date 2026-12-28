"""Alternating OS-warmed comparisons, isolated workers. A failure invalidates a pair."""
import json, pathlib, re, subprocess, sys, os
root=pathlib.Path(__file__).resolve().parents[1]
old=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=False)
dirs={'old':old,'new':root/'chrome'}
fingerprint=None
def trial(k,name):
    global fingerprint
    p=subprocess.run(['node','scripts/phone454.cjs',str(dirs[k]),'--historical-125'],cwd=root,env={**os.environ,'TZ':'Asia/Shanghai'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    (out/(name+'.log')).write_text(p.stdout)
    sig=re.search(r'Phone inputs ([a-f0-9]+)',p.stdout)[1]
    fingerprint=fingerprint or sig
    assert fingerprint==sig
    wall,cpu=re.search(r'wall ms ([\d.]+) CPU us (\d+)',p.stdout).groups()
    scored=re.search(r'Bloc tiers (\d+)',p.stdout)[1]
    row=dict(run=name,wall=float(wall),cpu=int(cpu),valid=p.returncode==0,bloc=int(scored),input=sig)
    print(json.dumps(row),flush=True)
    return row
warm=[trial(k,'warm-'+k) for k in dirs]
passed=warmed=all(r['valid'] for r in warm)
for n in [1,2]:
    rows={k:[] for k in dirs}
    for i,k in enumerate(['old','new','new','old'] if n==1 else ['new','old','old','new']):
        rows[k].append(trial(k,f'{n}-{i}-{k}'))
    valid=warmed and all(v['valid'] for runs in rows.values() for v in runs)
    a,b=[sum(r['cpu'] for r in runs)/len(runs) for runs in rows.values()]
    print('batch',n,'CPU us',a,b,'reduction',100*(1-b/a) if valid else 'invalid workload',flush=True)
    passed &= valid and b<=.8*a
sys.exit(0 if passed else 1)
