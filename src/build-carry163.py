"""Build a compact set of stable lead trials from the 1.6.0 replay logs."""
import json,runpy,contextlib,io
from pathlib import Path
with contextlib.redirect_stdout(io.StringIO()):
    d=runpy.run_path('src/build-farm160.py')
rows=d['other']+d['cycle']
groups={}
for x in rows:
    k=(x['ch'],x['h'],x['day'] if x['ch']==101 else -1,x['id'])
    groups.setdefault(k,[]).append(x)
out=[]
for k,items in sorted(groups.items()):
    r=d['combine'](items)
    if r['wins']<r['trials']*.995 or r['down']>r['trials']*.005:continue
    out.append([*k,*[r[f] for f in ('name','trials','wins','down','xp','cash','sales','rare','big','xl','sec')]])
assert len({tuple(r[:3]) for r in out if r[0]==101})==36
data='const trials163='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';'
p=Path('chrome/farm150.js')
s=p.read_text()
a=s.index('const trials163=')
p.write_text(s[:a]+data+s[s.index('\n',a):])
print(len(out),len({r[3] for r in out}),sum(r[5] for r in out))
