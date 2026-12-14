from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(user_agent="Android Mobile",viewport={'width':360,'height':700})
 p.set_default_timeout(16000)
 errors=[];p.on("console",lambda msg:print(msg.text[:200]) if msg.type=="warning" else None)
 p.on('pageerror',lambda e: errors.append(str(e)))
 def route(r):
  if "pokemon/" in r.request.url:return r.abort()
  path=Path('src',r.request.url.split('?')[0].split('invalid/')[-1])
  if not r.request.url.startswith('https://test.invalid/') or not path.is_file():return r.abort()
  if path.name!='app.js':return r.fulfill(path=path)
  js=path.read_text().rsplit('})();',1)[0]+"""
  window.scan44=async raw=>{
    await loadData(); SNAP=PCP.slim(raw);SH=C.shinyCtx(SNAP);window.PCP_REM={};
    window.testXP=()=>{SNAP.mons[0].x++;scheduleVisible(false);render()};window.showTab=t=>{TAB=t;render()};
    window.queueSize7=()=>WQUEUE.items.length;window.seven=()=>[job7?.kind,err7,flash7?.rows.length,route7?.rows.length,duel7?.trials.length];return Object.keys(TABLABEL)
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)

 raw=dict(trainer={'id':1,'since':1},adv={'chapter':0,'unlocked':101,'badges':[]},team=['u'+str(i) for i in range(6)],wildN=0,
          mons=[dict(uid='u'+str(i),id=v,level=24,rank=0) for i,v in enumerate([6,9,3,25,18,12,1,7,43,69,60,54])])
 p.evaluate('raw=>scan44(raw)',raw)
 def tab(t):
  p.evaluate('t=>showTab(t)',t)
  p.wait_for_timeout(240)
  print(t,errors,flush=True)
  assert not errors
 tab('home')
 p.locator('[data-fold=v7-style] summary').first.click()
 p.select_option('[data-pref7=skin]','neon')
 assert p.evaluate("document.documentElement.dataset.skin")== 'neon'
 for t in ['mega','breed','gain','lv','wild']:tab(t)
 def calc(kind,n):
  p.locator('[data-seven='+kind+']').first.evaluate('b=>b.click()')
  p.wait_for_function('!seven()[0]',timeout=31000)
  info=p.evaluate('seven()')
  print(kind,info,errors,flush=True)
  assert not errors and not info[1] and info[n]
 calc('flash',2)
 p.locator('[data-seven=apply]').first.evaluate('b=>b.click()')
 assert p.evaluate('seven()[2]===undefined')
 assert p.evaluate('window.queueSize7()')>0
 tab('story')
 p.locator('[data-gate7="0.95"]').first.click()
 p.locator('[data-seven=duel]').first.wait_for(state='attached')
 calc('duel',4)
 calc('route',3)
 assert not errors
 p.unroute_all(behavior="wait")
 b.close()
