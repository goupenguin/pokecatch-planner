"""Read a local copy of the public game bundle as text only. No JS execution."""
import json,re,sys,collections,csv
from pathlib import Path
root=Path(__file__).resolve().parents[1]
data=root/'src/data'
def read(name):return json.loads((data/(name+'.json')).read_text())
def write(name,x):(data/(name+'.json')).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')))
s=Path(sys.argv[1]).read_text()
def literal(prefix,suffix):
    start=s.index(prefix)+len(prefix)
    a=s[start:s.index(suffix,start)]
    a=re.sub(r'([{,])(\w+):',r'\1"\2":',a).replace(':.',':0.').replace('!0','true').replace('!1','false')
    return json.loads(a)
hab=literal('a.HABITATS=',',a.STATUS=')
live=read('live');mega=read('mega');routes=read('route')['r'];w=read('wild')
stones=literal('a.MEGA_GEMS=',',a.ITEM_NAMES=')
assert {v['key']:v['mega'] for v in stones}=={v['k']:v['mega'] for v in mega['stones']}
assert literal('T=.1,B=',',Q=(_,Xe,p)')==live['drops']
assert literal('const D=.01,S=15,N=',',U=()=>')==live['spots']
raids=literal('i=()=>a.CONFIG.MEGA_CHAPTER,H=',';let A=null')
for r,o in zip(raids,live['raids'],strict=True):
    assert all(r.get(k,False if k=='shiny' else None)==v for k,v in o.items()),r
assert 'MEGA_CHAPTER:{GEM:.03,SHINY:.1,POWER:.6,HP:4,EVENT:.075}' in s
assert 'W={282:"gardevoirite",373:"salamencite",445:"garchompite"}' in s
assert 'floor:165,shiny:200},ge=115,ne=531,ue=25' in s
assert 'kl=3300' in s and 'KEYS:["aerodactylite","steelixite","sablenite"],RATE:.1' in s
sp=read('species')['sp'];evo=read('evo')['from']
def name(i):return '刺刺耳皮丘' if int(i)==17201 else sp.get(str(i),{}).get('n','#'+str(i))
def road(n):
    if n.startswith("Routes "):return n[7:]+"号道路"
    if n.startswith('Route '):return n[6:].replace(' (sud)','号道路南段').replace(' (nord)','号道路北段')+('号道路' if n[-1].isdigit() else '')
    return {'Tour Maîtrise':'精练之塔','Sommet du Mont Mémoria':'送神山山顶','Lac Colère':'愤怒之湖'}.get(n,n)
wx=dict(day='白天',night='夜晚',storm='雷暴',rain='下雨',sun='大晴天',gale='狂风',fog='起雾',snow='下雪',blizzard='暴风雪',sand='沙暴',ash='火山灰',spring='春季',summer='夏季',autumn='秋季',winter='冬季')
for v in mega['stones']:
    k=v['k'];story=v['src'][:1] if 'story' in v['cat'] else []
    d=next((r for r in live['drops'] if k in ([r['gem']] if type(r['gem'])==str else r['gem'])),None)
    p=next((r for r in live['spots'] if k==r['gem']),None)
    raid=next((r for r in raids if k==r['key']),None)
    text='通关卡洛斯联盟后，'
    shiny='两色都没有时，首次掉落有 10% 是异色。已有一种颜色时，下次获得这颗石头必定补另一色。'
    if d:
        places=list(dict.fromkeys((n['zh'] or road(n['nm'])) for r in routes[k] for n in r['nodes']))
        where='在'+'、'.join(places) if d.get('at') else '地点不限'
        text+=where+'，'+(wx[d['when']]+'时' if d.get('when') else '')+'击败野生的'+'、'.join(map(name,d['fam']))+'。每击败一只，有 '+('%g'%(d['rate']*100))+'% 的机会掉石头。'
        if d.get('tag'):text+='X 和 Y 共用这次机会，从还没集齐两色的款式中随机选一款。'
    elif p:
        n=routes[k][0]['nodes'][0]
        text+='把'+'和'.join(map(name,p['team']))+('同时' if len(p['team'])>1 else '')+'放进出战队。'+(wx[p['when']]+'时' if p.get('when') else '')+'进入'+routes[k][0]['ch']+'的'+(n['zh'] or road(n['nm']))+'。生成路线时有 1% 的机会出现金色问号，走到问号处捡石头。没出现可去别的地图打满 15 场再回来。反复进图不算战斗，不用打指定宝可梦。'
    elif raid:
        text+='等'+(v['raidCh'] or routes[k][0]['ch'])+'的超级团体战开放，去'+road(raid['at'][0])+'挑战。'
        if raid.get('shiny'):shiny=text+'首领固定为异色，获胜必得异色石。';text=''
        else:
            text+='活动开放时当地会出现'+wx[raid['when']]+'。打赢普通首领有 3% 的机会获得普通石。'
            shiny='每次挑战的首领有 10% 的机会是异色。打赢异色首领有 3% 的机会获得异色石。已获得的颜色不会自动换成另一色。'
    elif 'geode' in v['cat']:text+='在地下通道开启至尊晶洞。每个有 10% 的机会额外获得一颗进化石，从化石翼龙、大钢蛇和勾魂眼还缺的款式里随机选。'
    elif k=='alakazite':text+='在密阿雷市游戏城玩推币机。每累计 3,300 次符合条件的投币，中央就会出现石头。把它推入有效奖槽才算拿到。';shiny=text
    elif k=='metagrossite':text+='对战塔最高纪录达到 165 层可领普通石。';shiny='对战塔最高纪录达到 200 层可领异色石。'
    elif k=='kangaskhanite':text+='孵出普通袋兽，或持有从蛋里孵出的普通袋兽。';shiny=text.replace('普通','异色')
    elif k=='audinite':text+='让普通差不多娃娃留在培育屋，期间累计孵出 25 只宝可梦。普通和异色分开计数。';shiny=text.replace('让普通','让异色')
    else:
        assert k in ['gardevoirite','salamencite','garchompite']
        text+='持有一只升到 5 阶的普通'+name(v['base'])+'。低阶和进化前的形态都不算。';shiny=text.replace('普通','异色')
    v['src']=story+([text] if text else []);v['srcS']=[shiny]
write('mega',mega)
print(len(stones),len(hab))
# Compile the actual typed day/night/weather variants. Never evaluate JS.
safari=next(v for k,v in hab.items() if k.startswith('Safari des Amis|'))
r=next(r for c in w['ch'] for r in c['routes'] if r.get('dims',{}).get('safari'))
babies={int(i) for i in re.findall(r'\{id:(\d+),name:"[^"]*",key:"[^"]*",types:\[[^\]]*\],stats:\{[^}]+\},[^{}]*?baby:!0',s)}
def band(i):
    low=94
    while evo.get(str(i)):
        i=evo[str(i)][0]['from']
        if i in babies:break
        low+=2
    return low
old=r['pools'][0];r['pools']=[]
types=dict(zip(w['safari']['types'],'草 火 水 虫 电 岩石 妖精 地面 幽灵 飞行 冰 格斗 超能力 毒 龙 一般 钢 恶'.split()))
for ty in types:
    cb=r['cbs']['t:'+ty]
    for key in cb:
        phase,sky=key.split('|')
        weights=dict(safari['base'])
        for cond in ['day' if phase=='morning' else phase,sky]:
            for i,v in safari.get(cond,{}).items():
                base=safari['base'].get(i,0)
                weights[i]=weights[i]*v/base if base else v
        pool=[]
        for i in sorted(weights,key=int):
            if weights[i]<=0 or ty.capitalize() not in sp[i]['t'] or int(i) in babies or sp[i]['L']:continue
            low=band(int(i));pool.append([int(i),round(weights[i],8),low,low+1])
        if pool not in r['pools']:r['pools'].append(pool)
        cb[key]=r['pools'].index(pool)
r['cb']=r['cbs']['t:grass']
print('Safari',len(r['pools']),len(babies))
write('wild',w)
groups={}
def add(kind,where,ids,ci=None):
    if ids:groups.setdefault(kind,[]).append([where,sorted(set(map(int,ids))),ci])
add('甜甜蜜','神奥每天轮换一个蜜点。刺尾虫在有些地点夜间不会出现。',[446,415,420,265,190,214])
add('甜甜蜜','草木蓑衣 · 除下列三处以外的蜜点',[412])
add('甜甜蜜','砂土蓑衣 · 206 号道路或 211 号道路',[41201])
add('甜甜蜜','垃圾蓑衣 · 互动广场',[41202],50)
add('每日地点','丰缘 114、117、118、119、120 号道路每天选一处。神奥天冠山固定。',[349],50)
add('后院','神奥 · 自豪的后院额外加入的 10 种，吉利蛋权重只有其他每种的一半',[25,35,39,52,77,183,113,352,311,312],52)
for ty,zh in types.items():
    cb=r['cbs']['t:'+ty]
    ids=lambda key:{x[0] for x in r['pools'][cb[key]]}
    plain=set.union(*(ids(k) for k in cb if 'storm' not in k))
    storm=(ids('day|storm')|ids('night|storm'))-plain
    add('好友狩猎区',zh+'系日 · 仅雷暴时出现',storm,101)
    add('好友狩猎区',zh+'系日 · 全天候选，另受昼夜和天气影响',plain,101)
for label,ids in [('草丛',[531,587]),('扬尘',[529,530]),('黑影',[580,581]),('水纹',[594])]:
    add('合众现象','合众 · '+label+'额外候选，另有当地种类及进化形态',ids)
add('群体与潮汐','卡洛斯 · 小碎钻受群体遭遇限制',[703])
add('群体与潮汐','丰缘 · 冰之间只在退潮开放，每 3 小时切换',[41,361,363],39)
for region,ids in [('城都',[243,244,245]),('丰缘',[380,381]),('神奥',[481]),('合众',[641,642])]:
    add('游走','通过'+region+'联盟后，在'+region+'追踪游走目标',ids)
for reg,ids in [('关都',[138,140,142]),('丰缘',[345,347]),('神奥',[408,410]),('合众',[564,566]),('卡洛斯',[696,698])]:
    add('化石',reg+' · 化石复活',ids)
add('特殊事件','集齐 108 个灵魂并登记指定的 16 种幽灵，再完成灵魂之塔事件',[442],51)
add('特殊事件','先找森之洋馆的电视，再完成各电器事件',[479,47901,47902,47903,47904,47905],49)
add('特殊事件','收集 10 个断牙并完成牙牙巢穴事件',[610,611],72)
add('特殊事件','成为合众冠军，在大晴天拿到燃烧虫蛋',[636],69)
add('特殊事件','同时持有哲尔尼亚斯和伊裴尔塔尔，在卡洛斯打普通野生战，每场有 5% 机会获得细胞，需 100 个',[718])
add('特殊事件','培育屋特殊蛋 · 查看培育屋页面的刺刺耳皮丘进度',[17201])
add('特殊事件','未知图腾标点形态 · 阿露福遗迹雷暴，或随意遗迹夜间雷暴',[20126,20127])
add('特殊事件','16 号道路夜间的不同尺寸',[71001,71002,71003],92)
# Include every conditional habitat entry, separating weight changes from additions.
byname=collections.defaultdict(list)
for c in w['ch']:
    for route in c['routes']:byname[route['nm']].append((c,route))
for k,v in hab.items():
    nm=k.split('|')[0].removeprefix('k2:')
    if nm=='Safari des Amis':continue
    for cond,values in v.items():
        if cond not in wx:continue
        entries=byname[nm]
        if not entries:continue
        for c,route in entries:
            if k.startswith('k2:') and c['i']!=30:continue
            if not k.startswith('k2:') and c['i']==30 and 'k2:'+k.split('|')[0] in hab:continue
            if len(entries)>1 and '|' in k:
                prefix=k.split('|')[1].split(':')[0]
                reg={'dppt':'sinnoh','bw':'unova','rse':'hoenn','gsc':'johto','xy':'kalos'}.get(prefix,'kanto')
                if reg!=c['reg'] and not (nm=='Route Victoire' and reg=='johto' and c['reg']=='kanto'):continue
            label=c['label']+' '+(route.get('zh') or road(nm))+' · '+wx[cond]
            cat='季节' if cond in ['spring','summer','autumn','winter'] else '昼夜' if cond in ['day','night'] else '天气'
            for mode,check in [('新增',lambda i,x:x>0 and not v['base'].get(i)),('移除',lambda i,x:x==0),('权重变化',lambda i,x:x>0 and v['base'].get(i))]:
                add(cat,label+' · '+mode,[i for i,x in values.items() if check(i,x)],c['i'])
write('special',groups)
print({k:len(v) for k,v in groups.items()})
with (root/'special-conditions.csv').open('w',encoding='utf-8-sig',newline='') as out:
    f=csv.writer(out,lineterminator='\n');f.writerow(['分类','地点与条件','编号','宝可梦'])
    for k,rows in groups.items():
        for where,ids,ci in rows:
            for i in ids:f.writerow([k,where,i,name(i)])
