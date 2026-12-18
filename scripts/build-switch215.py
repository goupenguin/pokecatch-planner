import json,sys,csv,re
from pathlib import Path
p=Path('src/farm150.js')
s=p.read_text()
def table(k):return json.loads(s.split('const '+k+'=')[1].split(';')[0])
types=dict(re.findall("(\\w+):'([^']+)'",s.split('const types=')[1].split(';')[0]))
pool={x[3]:x[4] for x in table('trials163')}
logs=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
data=[]
for m in table('fixed')+table('daily'):
 ch,h,d=m['ch'],m['h'],m.get('day',-1)
 label=m['map']+(' '+types[m['type']]+'系' if d>=0 else '')+(' 夜' if h==22 else ' 昼')
 rows=[]
 for r in logs:
  if (r['ch'],r['h'],r['day'])!=(ch,h,max(d,0)):continue
  assert r['trials']==32 and r['old']==m['id']
  rows.append([r['name'],int(r['sw']),round(r['xp']+202500*r['xl']+810000*r['big']),r['cash']+r['sales'],r['wins'],r['down']])
 if len(rows)!=26 and 'partial' in sys.argv[0]:continue
 assert len(rows)==26 and len(set((x[0],x[1]) for x in rows))==26
 data.append([label,ch,h,d,m['name'],rows])
out=open('switch215.csv','w',encoding='utf-8-sig',newline='')
w=csv.writer(out)
w.writerow(['地图','原表推荐','目标','关榜首','开榜首','择优首选','开关','择优每小时','较关闭首位提升','前十新进','排名变化','关闭前十','开启前十','择优前十','未入榜组合与胜场/倒下'])
for label,ch,h,d,old,rows in data:
 for k in [2,3]:
  stable=sorted([r for r in rows if r[4]==32 and not r[5]],key=lambda r:(-r[k],r[1],r[0]))
  off,on=([r for r in stable if r[1]==i][:10] for i in [0,1])
  best=list({r[0]:r for r in reversed(stable)}.values())
  best=sorted(best,key=lambda r:(-r[k],r[1],r[0]))[:10]
  names=lambda a:[r[0] for r in a]
  first=lambda a:a[0][0] if a else '无'
  w.writerow([label,old,'经验' if k==2 else '现金与卖款',first(off),first(on),first(best),('关开'[best[0][1]] if best else '-'),best[0][k] if best else '',format(best[0][k]/off[0][k]-1,'.2%') if off and off[0][k] else '',len(set(names(best))-set(names(off))),int(names(best)!=names(off)),*['、'.join(r[0]+'关开'[r[1]] for r in group) for group in (off,on,best)],'、'.join(r[0]+'关开'[r[1]]+str(r[4])+'/'+str(r[5]) for r in rows if r not in stable)])
out.close()
if len(data)!=56:quit()
assert len(logs)==1456
ui=Path('scripts/switch215-ui.txt').read_text().replace('DATA215',json.dumps(data,ensure_ascii=False,separators=(',',':')))
assert "let switchCache215" not in s
s=s.replace('function update(root){',ui+'\nfunction update(root){').replace("    '<details data-form164>", """    '<details data-switch215><summary>战斗自动换人 · 各地图车头前十</summary><div data-switchbody215></div></details>'+
    '<details data-form164>""").replace('    const node=e.target;',"""    const node=e.target;
    if(node.open&&node.isConnected&&node.matches?.('[data-switch215]'))return switchView215(node.querySelector('[data-switchbody215]'));""").replace("  document.addEventListener('input',e=>{","""  document.addEventListener('change',e=>{
    const box=e.target.closest?.('[data-switchbody215]');
    if(box)switchView215(box);
  });
  document.addEventListener('input',e=>{""")
assert s.count('return switchView215(')==1
p.write_text(s)
Path('chrome/farm150.js').write_text(s)
