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
    window.goal214=()=>PCP.ugGoal(SNAP);return Object.keys(TABLABEL)
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)
 import json
 raw={'trainer':{'id':1,'since':1},'adv':{'chapter':83,'unlocked':100,'badges':{'Maître Kalos':True}},'mons':[dict(uid=i,id=i,level=97,rank=5,shiny=True) for i in range(1,61)]}
 raw['mons'][0].update(uid=123,rank=2,level=100,ban=['tackle'])
 raw.update(trainer={'id':22,'since':11},items={'mystery-candy':4},under={'gems':{'grass:2':2,'poison:2':1}})
 raw.update(team=[1,2,3,4,5,6],wildN=5,pension={'eggs':[{'id':25,'hatchAt':1900000000000}]})
 tabs=p.evaluate('raw=>scan44(raw)',raw)

 p.evaluate("showTab('box')")
 p.locator('#q').fill('妙蛙种子')
 c=p.locator('[data-box-care="123"]')
 c.locator('summary').click()
 p.wait_for_timeout(150)
 print(c.inner_text(),errors)
 assert '还需升 3 次' in c.inner_text() and '还缺 9 颗' in c.inner_text()
 c.get_by_text('🌈 口味').click()
 c.locator('select').first.select_option('atk')
 assert '彩虹 × 4' in c.inner_text() and '彩虹 × 12' in c.inner_text(),c.inner_text()
 c.get_by_text('🚫 禁招').click()
 assert '撞击' in c.inner_text(),c.inner_text()
 p.evaluate("showTab('dex')")
 p.locator('.check-grid [data-collection=spark]').evaluate("el=>{for(let x=el;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true}")
 p.locator('.check-grid [data-collection=spark]').click()
 p.locator('.check-grid [data-collection=spark][aria-pressed=true]').wait_for()
 assert p.locator('#dexf').input_value()=='spark'
 p.locator('[data-fold=collection-advanced]>summary').click()
 p.locator('[data-fold=form-dex]>summary').click()
 f=p.locator('[data-form-how]').first
 f.evaluate('el=>el.closest("details").open=true')
 f.click()
 p.locator('.form-help .dex-row').first.wait_for()
 p.evaluate("showTab('ug')")
 p.locator('#ug-resource').evaluate("el=>{for(let x=el;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true}")
 p.locator('#ug-resource').select_option('direct')
 p.wait_for_timeout(180)
 assert p.locator('#ug-resource').input_value()=='direct' and p.evaluate('goal214()')=='direct'
 assert not errors,errors
 print('PASS individual care, collection checklist, form guide and resource selection')
 b.close()
