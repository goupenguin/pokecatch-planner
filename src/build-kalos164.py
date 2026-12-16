"""Refresh four leading maps from benchmark-farm150 replay logs, using the same stability test."""
import json,glob
from pathlib import Path
from collections import defaultdict
path=Path('chrome/farm150.js')
js=path.read_text()
def table(name):
    return json.loads(js.split('const '+name+'=',1)[1].split(';',1)[0])
def put(name,rows):
    global js
    a=js.index('const '+name+'=')+len('const '+name+'=')
    js=js[:a]+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+js[js.index(';',a):]
groups=defaultdict(list)
for f in sorted(glob.glob('fresh[0-7].log')+glob.glob('more[0-8].log')):
    for line in open(f):
        r=json.loads(line)
        assert r['day']==0 and r['type']=='poison'
        groups[r['ch'],r['h'],r['id']].append(r)
def combine(rows):
    result=rows[0].copy()
    for key in ('trials','wins','down','rare'):
        result[key]=sum(r[key] for r in rows)
    elapsed=sum(r['trials']*r['sec'] for r in rows)
    for key in ('xp','cash','sales','xl','big'):
        result[key]=round(sum(r[key]*r['trials']*r['sec'] for r in rows)/elapsed,3 if key in ('xl','big') else None)
    result['sec']=round(elapsed/result['trials'])
    return result
cases=[combine(rows) for rows in groups.values()]
stable=[x for x in cases if x['wins']>=x['trials']*.995 and x['down']<=x['trials']*.005]
if __name__=='__main__':
    print(len(cases),len(stable),sum(x['trials']for x in cases),sum(x['rare']for x in cases))
    pick={}
    for ch in (93,95,101,83):
        for h in (12,22):
            eligible=[x for x in stable if x['ch']==ch and x['h']==h]
            if not eligible:continue
            eligible.sort(key=lambda x:x['cash']+x['sales'],reverse=True)
            print(ch,h,[(x['name'],round((x['cash']+x['sales'])*2.310625/2500,1),x['trials'],x['down'])for x in eligible])
            pick[ch,h]=max(eligible,key=lambda x:(x['trials']>=600,x['xp']+x['xl']*202500+x['big']*810000))
    if len(cases)!=48 or sum(x['trials']for x in cases)!=21600:raise SystemExit('incomplete')
    def keep(row):
        return row[0] not in (93,95,83) and not (row[0]==101 and row[2]==0)
    trials=list(filter(keep,table('trials163')))
    for x in stable:
        trials.append([x['ch'],x['h'],0 if x['ch']==101 else -1,x['id']]+[x[k]for k in ('name','trials','wins','down','xp','cash','sales','rare','big','xl','sec')])
    put('trials163',trials)
    for key in ('fixed','daily'):
        tabledata=table(key)
        if key=='fixed' and not any(x['ch']==95 and x['h']==22 for x in tabledata):
            tabledata.append({**next(x for x in tabledata if x['ch']==95),'h':22})
        for x in tabledata:
            if x.get('day',0)!=0:continue
            r=pick.get((x['ch'],x['h']))
            if r:x.update({k:v for k,v in r.items()if k in x})
        put(key,tabledata)
    path.write_text(js.replace('[30,65,83,93].includes(x.ch)','[30,65,83,93,95].includes(x.ch)'))
