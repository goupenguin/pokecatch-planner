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
  if "pokemon/" in r.request.url:return r.fulfill(path="src/icon-48.png",content_type="image/png",headers={"Access-Control-Allow-Origin":"*"})
  path=Path('src',r.request.url.split('?')[0].split('invalid/')[-1])
  if not r.request.url.startswith('https://test.invalid/') or not path.is_file():return r.abort()
  if path.name!='app.js':return r.fulfill(path=path)
  js=path.read_text().rsplit('})();',1)[0]+"""
  window.scan44=async raw=>{
    await loadData(); SNAP=PCP.slim(raw);SH=C.shinyCtx(SNAP);window.PCP_REM={};
    window.testXP=()=>{SNAP.mons[0].x++;scheduleVisible(false);render()};window.showTab=t=>{TAB=t;render()};
    return Object.keys(TABLABEL)
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)

 raw=dict(trainer={'id':1,'since':1},adv={'chapter':0,'unlocked':0,'badges':[]},team=['u0','u1','u2'],
          mons=[dict(uid='u'+str(i),id=1+i*47%721,level=7,rank=0) for i in range(12)])
 p.evaluate('raw=>scan44(raw)',raw)
 p.evaluate("window.previews=0;window.addEventListener('pcp-story-preview',()=>previews++);showTab('story')")
 def wait():
  try:p.locator('.story-rec-card').first.wait_for()
  except Exception:
   print(errors,p.locator('#main').inner_text()[:620],p.evaluate('PCP_CACHE.progress()'))
   raise
  print(p.locator('.story-rec-card').inner_text()[:280],errors)
 wait()
 assert p.evaluate('previews')>=1
 generation=p.evaluate('PCP_CACHE.gen')
 p.evaluate("testXP()")
 p.wait_for_timeout(600)
 assert p.evaluate('PCP_CACHE.gen')==generation
 assert p.locator('.story-rec-card').count()==1
 assert p.locator('#pcp-story-setteam').count()==1
 p.locator('[data-story-training=solo]').click()
 p.locator('[data-story-training=solo][aria-pressed=true]').wait_for()
 wait()
 assert p.locator('[data-story-training=solo]').get_attribute('aria-pressed')=='true'
 p.locator('[data-story-training=joint]').click()
 p.locator('[data-story-training=joint][aria-pressed=true]').wait_for()
 wait()
 assert p.locator('[data-story-training=joint]').get_attribute('aria-pressed')=='true'
 p.locator('#tools summary').click()
 for width in (280,320,360,390,520,820):
  p.set_viewport_size(dict(width=width,height=620))
  for mode in ('large','small','auto'):
   p.locator('button[data-fit='+mode+']').click()
   p.locator('button[data-fit='+mode+'][aria-pressed=true]').wait_for()
   metrics=p.evaluate('''()=>[document.documentElement.scrollWidth,document.querySelector('#main').scrollWidth,document.querySelector('#main').clientWidth,document.querySelector('#zoom-value').textContent]''')
   print(width,mode,metrics)
   assert metrics[0]<=width+1 and metrics[1]<=metrics[2]+2
   assert metrics[3]==('115%' if mode=='large' else '86%' if mode=='small' else '92%' if width<=340 else '94%' if width<=430 else '97%' if width<=560 else '100%')
 p.locator('button[data-zoom="1"]').click()
 assert p.locator('#zoom-value').inner_text()=='110%'
 p.locator('button[data-fit=auto]').click()
 p.set_viewport_size(dict(width=360,height=720))
 p.wait_for_function("document.querySelector('#zoom-value').textContent==='94%'")
 p.locator('button[data-zoom="1"]').click()
 assert p.locator('#zoom-value').inner_text()=='99%'
 p.locator('button[data-fit=small]').click()
 p.locator('#tools summary').click()
 p.reload()
 p.wait_for_function("document.querySelector('#zoom-value').textContent==='86%'")
 assert not errors,errors
 raw['mons']=[dict(uid='u'+str(i),id=id,level=24 if i<6 else 12,rank=0) for i,id in enumerate([6,9,3,25,18,12,1,7,43,69,60,54])]
 raw['team']=['u'+str(i) for i in range(6)]
 raw['adv']['unlocked']=6
 raw['adv']['nodes']=[{'type':'gym','gym':{'leader':'Pierre'}}]
 p.evaluate('raw=>scan44(raw)',raw)
 p.evaluate("showTab('story')")
 p.locator('#story-tgt').select_option('0:Pierre')
 wait()
 button=p.locator('[data-story-ready]')
 button.wait_for()
 first=p.locator('.story-rec-card').inner_text()
 assert '查看低均级方案' in first and '现在可挑战' in first and '省去 6 级训练' in first,first
 button.click()
 p.locator('[data-story-ready]',has_text='查看免练队').wait_for()
 assert '24.0' in p.locator('.story-rec-card').inner_text()
 button.click()
 p.locator('[data-story-ready]',has_text='查看低均级方案').wait_for()
 assert not errors,errors
 print('PASS ready vs potential')
 print('PASS mobile worker, replay, stable XP, separate on demand')
 b.close()
