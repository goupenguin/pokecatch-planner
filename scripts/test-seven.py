from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
from pathlib import Path
import os
from offline_assets216 import origin
with sync_playwright() as pw:
 b=launch216(pw,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(user_agent="Android Mobile",viewport={'width':360,'height':700})
 p.set_default_timeout(16000)
 errors=[];p.on("console",lambda msg:print(msg.text[:200]) if msg.type=="warning" else None)
 p.on('pageerror',lambda e: errors.append(e.stack or str(e)))
 # glue.js reads extension storage before app.js installs its schedule fixture.
 p.add_init_script('''window.chrome??={};window.chrome.storage={
   local:{get:(keys,cb)=>cb({}),set:(v,cb)=>cb?.()},onChanged:{addListener(){}}};''')
 def route(r):
  if "pokemon/" in r.request.url:return r.abort()
  path=Path('chrome',r.request.url.split('?')[0].split(origin+'/')[-1])
  if not r.request.url.startswith(origin+'/') or not path.is_file():return r.abort()
  if path.name!='app.js':return r.fulfill(path=path)
  js=path.read_text().replace('Promise.all([loadData(),window.PCP_CACHE?.ready()])','Promise.all([window.ready910=loadData(),window.PCP_CACHE?.ready()])').rsplit('})();',1)[0]+"""
  window.rules74=rules74;
  window.scheduleStore={};
  window.browser={storage:{local:{set:async values=>Object.assign(scheduleStore,values)}}};
  window.scheduleForOwner=()=>scheduleStore['pcp.schedule216.'+owner7()];
  window.scan44=async raw=>{
    await window.ready910; SNAP=PCP.slim(raw);SH=C.shinyCtx(SNAP);window.PCP_REM={};
    window.testXP=()=>{SNAP.mons[0].x++;scheduleVisible(false);render()};window.showTab=t=>{TAB=t;render()};
    window.queueSize7=()=>WQUEUE.items.length;window.seven=()=>[job7?.kind,err7,flash7?.rows.length,route7?.rows.length,duel7?.trials.length];return Object.keys(TABLABEL)
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto(origin+'/planner.html')
 p.wait_for_timeout(400)

 raw=dict(trainer={'id':1,'since':1},adv={'chapter':0,'unlocked':101,'badges':[]},team=['u'+str(i) for i in range(6)],wildN=0,
          mons=[dict(uid='u'+str(i),id=v,level=24,rank=0) for i,v in enumerate([6,9,3,25,18,12,1,7,43,69,60,54])])
 p.evaluate('raw=>scan44(raw)',raw)
 def tab(t):
  p.evaluate('t=>showTab(t)',t)
  p.wait_for_timeout(240)
  print(t,errors,flush=True)
  assert not errors
 tab('gain')
 p.locator('[data-fold=overview84] > summary').click()
 for fold in ['map8','week8','home-level']:
  if fold=='home-level':
   tab('home')
   p.locator('[data-fold=more300] > summary').click()
  detail=p.locator('[data-fold='+fold+']')
  detail.locator('summary').first.click()
  detail.locator(':scope > div').first.wait_for()
  assert not errors, errors
  detail.locator('summary').first.click()
 p.locator('[data-fold=v7-pilot] summary').first.click()
 for goal in ['xp','resources','mixed','story','flash','mega','sleep']:
  p.select_option('[data-pref7=objective]',goal)
  assert p.locator('[data-pref7=objective]').input_value()==goal
  p.wait_for_function("""g=>{const node=document.querySelector("[data-fold=v7-pilot]");return node?.dataset.config163&&JSON.parse(node.dataset.config163).objective===g&&node.querySelector("[data-pref7=rotate]")}""",arg=goal)
  assert p.locator('[data-pref7=rotate]').is_checked()==(goal in ['xp','mixed','sleep'])
  assert p.locator('[data-pref7=mega]').is_checked()==(goal in ['mega','mixed'])
  assert not errors, errors
 p.locator('[data-fold=v7-pilot] summary').first.click()
 tab('rem')
 p.locator('.prefs [data-pref7=skin]').wait_for(state='visible')
 p.select_option('[data-pref7=skin]','neon')
 assert p.evaluate("document.documentElement.dataset.skin")== 'neon'
 for t in ['mega','breed','gain','lv','wild']:tab(t)
 def calc(kind,n):
  p.locator('[data-seven='+kind+']').first.evaluate('b=>b.click()')
  p.wait_for_function('!seven()[0]',timeout=31000)
  info=p.evaluate('seven()')
  print(kind,info,errors,flush=True)
  assert not errors and not info[1] and info[n]
 p.locator('[data-guide105]').first.click()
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
 # Verify the actual embedded panel sends the approved preset and waits for confirmation.
 p.goto('about:blank')
 p.set_content(f'<iframe style="width:340px;height:650px" src="{origin}/planner.html"></iframe>')
 p.evaluate("""() => {window.received=[];
 window.addEventListener('message',e=>{
   const m=e.data;if(m.pcp!=='pilot7')return;
   received.push(m);
   const state=m.action==='start'?{...m,on:true,end:Date.now()+8*3600000,planned:0,used:0}:null;
   e.source.postMessage({pcp:'pilot-state',tk:m.tk,owner:m.owner,state,health:{online:true,synced:true,mode:m.mode||'auto',count:1,peak:370,screen:'screen-trade',timing:'长任务'},reply:m.action},'*');
 })}""")
 frame=p.frames[1]
 frame.wait_for_function('typeof scan44==="function"')
 frame.evaluate('async raw=>{window.PCP_TK="test";await scan44(raw);showTab("rem")}',raw)
 frame.locator('[data-fold=health74] summary').click()
 frame.locator('[data-s570-render=lite]').click()
 frame.locator('[data-s570-render=lite].on').wait_for(state='attached')
 assert frame.evaluate("localStorage.getItem('pcp-render74')")=='lite'
 assert p.evaluate("received.some(x=>x.action==='display'&&x.mode==='lite')")
 assert frame.evaluate("rules74([{version:'0.6.243',date:'2026-12-15',lines:['🛡 规则变化 <img>']}]).includes('&lt;img&gt;')")
 frame.evaluate('showTab("home")')
 frame.locator('[data-pilot7=night]').click()
 frame.locator('[data-pilot7=stop]').wait_for()
 calls=p.evaluate("received.filter(m=>m.action==='start')")
 assert len(calls)==1
 m=calls[0]
 assert m['hours']==8 and m['cap']==3 and m['rotate'] and m['back'] and m['flash'] and not m['mega']
 assert len(m['lines'])==6 and all(0<x<=100 for x in m['lines'])
 frame.locator('[data-pilot7=stop]').click()
 frame.locator('[data-pilot7=night]').wait_for()
 assert p.evaluate("received.filter(m=>m.action==='stop').length")==1
 frame.locator('[data-pilot7=auto]').click()
 frame.locator('[data-pilot7=stop]').wait_for()
 auto=p.evaluate("received.filter(m=>m.action==='start').at(-1)")
 assert auto['objective']=='auto' and auto['hours']==24 and auto['cap']==0
 assert auto['tasks']==['mega','dex','xp','resources'] and auto['minutes']==30
 frame.locator('[data-pilot7=stop]').click()
 frame.locator('[data-pilot7=auto]').wait_for()
 detail=frame.locator('[data-fold=v7-pilot]').first
 if not detail.evaluate('el=>el.open'):detail.locator('summary').click()
 detail.locator('[data-pref7=objective]').select_option('auto')
 detail.locator('[data-pref7=task0]').select_option('home')
 detail.locator('[data-pref7=task1]').select_option('')
 detail.locator('[data-pref7=minutes]').select_option('15')
 detail.locator('[data-pilot7=start]').click()
 frame.locator('[data-pilot7=stop]').wait_for()
 custom=p.evaluate("received.filter(m=>m.action==='start').at(-1)")
 assert custom['tasks']==['home','xp','resources'] and custom['minutes']==15
 assert frame.evaluate('scheduleForOwner()')=={'tasks':['home','xp','resources'],'minutes':15}
 print('24h and custom rotation OK')
 print('8h preset OK' ,m['lines'],errors)
 assert not errors
 p.unroute_all(behavior="wait")
 b.close()
