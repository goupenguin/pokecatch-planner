from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
from pathlib import Path
import json
with sync_playwright() as pw:
 b=launch216(pw,executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('chrome',n).is_file():r.fulfill(path=Path('chrome',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   js=Path('chrome/game.js').read_text().replace('const pilotKey7=',"""
   window.snapshot454=()=>pilot7&&JSON.parse(JSON.stringify(pilot7));
   window.fixture454=(count=6)=>{
     saveObject={trainer:{id:1,since:1},adv:{chapter:1,unlocked:10,badges:[]},wildN:12,
       team:Array.from({length:count},(_,i)=>i+1),mons:Array.from({length:6},(_,i)=>({uid:i+1,id:1+i,level:40,rank:0}))};
     saveRaw=JSON.stringify(saveObject);localStorage.setItem('gachamon-save-v1',saveRaw);
     saveSnapshot=PCP.slim(saveObject);saveApplied=saveSequence;
     wildData||={ch:[]};
   };
   const pilotKey7=""")
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='chrome/'+n)
 p.wait_for_timeout(1000)
 assert not errors,errors
 p.locator('.pcp-mini-time').click()
 root=p.locator('[data-night454]')
 run=root.locator('[data-run454]')
 run.wait_for()
 assert root.count()==1
 p.evaluate('fixture454(5)')
 run.click()
 p.wait_for_function('document.querySelector("[data-night454] [role=status]").textContent.includes("未满")')
 assert not p.evaluate('snapshot454()?.on')
 for w,h in [(320,730),(780,360),(390,844)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate('fixture454()')
  assert root.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  before=p.evaluate("localStorage.getItem('gachamon-save-v1')")
  run.click()
  p.wait_for_function('snapshot454()?.on')
  value=p.evaluate('snapshot454()')
  assert value['end']-value['start']==28800000 and value['cap']==0 and not value.get('slots164')
  picker=root.locator('[data-goal454]');picker.focus();picker.press('End');picker.press('ArrowUp');picker.press('Enter')
  assert p.evaluate('snapshot454().goal216')=='xp'
  run.click()
  assert p.evaluate('!snapshot454().on&&snapshot454().interrupted')
  run.click()
  assert p.evaluate('snapshot454().on&&snapshot454().end')==value['end']
  root.locator('[data-stop454]').click()
  assert p.evaluate('!snapshot454().on&&!snapshot454().interrupted')
  assert before==p.evaluate("localStorage.getItem('gachamon-save-v1')")
  assert not p.locator('iframe').count()
  assert not errors,errors
  print('PASS',w,h,'start, goal, pause, resume, stop, save unchanged')
 b.close()
