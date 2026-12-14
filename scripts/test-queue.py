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
  window.queueFixture=async()=>{
    for(const key of ['wild','species','wx','mega','capture'])D[key]=await (await fetch('data/'+key+'.json')).json();
    SNAP=PCP.slim({trainer:{id:'queue',since:123456},wildN:5,items:{},mons:[],adv:{unlocked:28,chapter:1,badges:[],nodes:[]}});
    TAB='wild';
    window.queueIds=()=>WQUEUE.items.map(x=>[x.at,x.uid]);
    render();
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)
 p.evaluate('queueFixture()')
 print(errors,p.locator('main').inner_text()[:180])
 for i in (0,2,4):
  p.locator(f'[data-wperiod="{i}"]').click()
  p.locator('[data-wq-add]').first.click()
 before=p.evaluate('queueIds()')
 print(before)
 assert len(before)==3
 p.locator('[data-wq-uid]').nth(1).locator('img').first.click()
 assert p.locator('[data-wperiod="2"]').get_attribute('aria-pressed')=='true'
 assert p.locator('#wild-region').input_value()!='all'
 p.locator('[data-wq-add]').first.click()
 after=p.evaluate('queueIds()')
 print(after,errors)
 assert after[0]==before[0] and after[2]==before[2] and before[1][0]==after[1][0] and before[1][1]!=after[1][1]
 assert not errors
 b.close()
