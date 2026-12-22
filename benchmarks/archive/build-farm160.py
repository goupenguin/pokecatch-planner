"""Read benchmark-farm150.cjs JSONL logs in the repo root and produce farm160 data."""
import json,glob
from pathlib import Path
from collections import defaultdict
story=json.loads(Path('chrome/data/story.json').read_text())['chapters']
def read(pattern):
    return [json.loads(line) for f in sorted(glob.glob(pattern)) for line in open(f)]
def combine(a):
    first=a[0].copy()
    assert all((r['ch'],r['h'],r['id'])==(first['ch'],first['h'],first['id']) for r in a)
    for k in ['wins','trials','down','rare']:first[k]=sum(r[k] for r in a)
    for k in ['xp','cash','sales','sec','xl','big']:
        first[k]=round(sum(r[k]*r['trials']*r['sec'] for r in a)/sum(r['trials']*r['sec'] for r in a),3 if k in ['xl','big'] else None)
    return first
def reward(r):
    return r['xp']+r['xl']*202500+r['big']*810000
def label(r):
    c=story[r['ch']]
    r['map']=f"{c['regZh']}第{c['chNo']}章「{c['nameZh']}」"
    return r
other=read('newcy[5-9].log')+read('ex[0-2].log')+read('rt[6-7].log')
groups=defaultdict(list)
for a in other:groups[a['ch'],a['h'],a['id']].append(a)
options=defaultdict(list)
for (ch,h,i),a in groups.items():
    b=combine(a)
    if b["down"]<=0.005*b["trials"] and b["wins"]>=0.995*b["trials"]:options[ch,h].append(b)
# Keep day/night distinct for chapters with encounter tables.
fixed=[]
for key in sorted(options):
    r=label(max(options[key],key=lambda b:(b["trials"]>=400,reward(b))))
    del r['type'],r['day']
    fixed.append(r)
cycle=read('newcy[0-4].log')+read('rt[0-5].log')
assert len(cycle)==360
daily=[]
for h in [12,22]:
    for d in range(18):
        subset=[r for r in cycle if r['day']==d and r['h']==h]
        tested=[combine([r for r in subset if r['id']==i]) for i in [64602,484,382]]
        # Prioritize reliable leaders. Include failure time if all had a KO.
        opt=max(tested,key=lambda r:(not r['down'] and r['wins']==r['trials'],reward(r)))
        daily.append(label(opt))
assert len(fixed)>=18
data={'fixed':fixed,'daily':daily}
print(json.dumps(data,ensure_ascii=False,separators=(',',':')))
