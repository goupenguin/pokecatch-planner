
def lake_save(node=0, enemy=214, chapter=20):
    s=json.loads(SAVE)
    def N(name,typ,lv=(30,32)): return {'name':name,'bg':'mountain','ch':chapter,'lv':list(lv),'type':typ,'areas':['gsc:johto-route-42-area']}
    nodes=[N('Route 42','wild'),N('Route 42','trainer'),N('Route 42','wild'),N('Route 42','trainer'),N('Route 42','wild'),N('Mont Creuset','heal'),N('Mont Creuset','wild'),N('Route 43','wild'),N('Lac Colère','heal'),N('Lac Colère','wild')]
    a=s['adv']; a['chapter']=chapter; a['nodes']=nodes; a['node']=node; a['zone']=None; a['event']=None; a['tower']=None; a['league']=None
    if a.get('battle') and a['battle'].get('enemies'): a['battle']['enemies'][0]['id']=enemy
    now=int(time.time()*1000)
    for k in ('lastTick','updatedAt'): s[k]=now
    return json.dumps(s,ensure_ascii=False)
HUDJS='''()=>{const b=document.querySelector('[data-pcp=minbar]');return {rows:[...b.querySelectorAll('.pcp-ml')].map(x=>x.textContent.replace(/\\s+/g,' ').slice(0,140)),btns:[...b.querySelectorAll('button')].map(x=>x.textContent)}}'''
SJ='()=>{const s=JSON.parse(localStorage.getItem("gachamon-save-v1"));return [s.adv.chapter,s.adv.node,s.adv.runs,s.adv.nodes.map(n=>n&&n.name[0]+n.type[0]).join("")]}'
TT='()=>{const b=document.querySelector("button.pcp-rst");return [b.textContent,b.title]}'
async def enter(page):
    await page.evaluate('()=>{const b=document.querySelector(".ti-go");b&&b.click()}')
    for i in range(30):
        await page.wait_for_timeout(1000)
        if await page.evaluate('()=>!document.querySelector(".title-fx")&&!/正在结算/.test(document.body.innerText)'): break
    await page.wait_for_timeout(1500)
