from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':700})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def route(r):
  if "pokemon/" in r.request.url:return r.fulfill(path="src/icon-48.png",content_type="image/png",headers={"Access-Control-Allow-Origin":"*"})
  path=Path('src',r.request.url.split('?')[0].split('invalid/')[-1])
  if not r.request.url.startswith('https://test.invalid/') or not path.is_file():return r.abort()
  if path.name!='app.js':return r.fulfill(path=path)
  js=path.read_text().rsplit('})();',1)[0]+"""
  window.scan44=async raw=>{
    await loadData(); SNAP=PCP.slim(raw);SH=C.shinyCtx(SNAP);window.PCP_REM={};
    window.showTab=t=>{TAB=t;render()};
    return Object.keys(TABLABEL)
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)
 import json
 raw={'trainer':{'id':1,'since':1},'adv':{'chapter':83,'unlocked':100,'badges':{'Maître Kalos':True}},'mons':[dict(uid=i,id=i,level=97,rank=5,shiny=True) for i in range(1,61)]}
 raw.update(team=[1,2,3,4,5,6],wildN=5,pension={'eggs':[{'id':25,'hatchAt':1900000000000}]})
 tabs=p.evaluate('raw=>scan44(raw)',raw)
 problems=[]
 for tab in tabs:
  p.evaluate('t=>showTab(t)',tab)
  p.wait_for_timeout(160)
  p.evaluate("""()=>{for(const d of document.querySelectorAll('main details[data-fold]'))if(!d.closest('details details'))d.open=true}""")
  for width,zoom in [(320,1.2),(360,1),(490,1),(820,1),(1280,1)]:
   p.set_viewport_size({'width':width,'height':630})
   data=p.evaluate("""z=>{
    document.body.style.zoom=z;
    const root=document.documentElement,w=root.clientWidth,bad=new Set,clips=new Set;
    const tag=n=>n.tagName+'.'+n.className;
    const els=[...document.querySelectorAll('main *,header *,#tabs *')];
    for(const x of els){
     if(!x.offsetWidth||!x.clientWidth)continue;
     const box=x.getBoundingClientRect(),cs=getComputedStyle(x);
     if(box.right>w+3||box.left<-3){
       let a=x.parentElement;
       while(a&&a!==document.body&&getComputedStyle(a).overflowX==='visible')a=a.parentElement;
       if(a===document.body&&bad.size<5)bad.add(tag(x))
     }
     if(x.scrollWidth>x.clientWidth+3&&['hidden','clip'].includes(cs.overflowX)&&cs.textOverflow!=='ellipsis'&&clips.size<5)clips.add(tag(x));
    }
    return [root.scrollWidth-w,[...bad],[...clips],document.querySelector('main').innerText.includes('出错了')]
   }""",zoom)
   if data!=[0,[],[],False]:print(tab,width,data,flush=True);problems.append([tab,width,data])
  print('done',tab,flush=True)
 print(errors)
 assert not errors and not problems,problems[:2]
 b.close()
