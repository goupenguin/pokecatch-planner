from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  if 'pokemon/' in r.request.url:return r.fulfill(path='src/icon-48.png',content_type='image/png')
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('src',n).is_file():r.fulfill(path=Path('src',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#0e1c30"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({}),set:async o=>{if(o.pcpUgGoal)window.lastGoal=o.pcpUgGoal},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   js=Path('src/game.js').read_text().replace('const parsedSave=','window.testMeter=s=>{saveSnapshot=s};const parsedSave=')
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='src/'+n)
 p.wait_for_timeout(1000)
 print('errors',errors[:6]);h=p.locator('[data-pcp=minbar]');print(h.count(),h.inner_text()[:130] if h.count() else '')
 assert not errors and h.count()==1
 import re
 assert re.match(r'^\d{2}:\d{2}$',p.locator('.pcp-mini-time').inner_text())
 assert not p.locator('.pcp-mini-note').inner_text()
 p.evaluate("""async()=>{window.__pcpWildLockHud=()=>({wlActive:true,wlStatus:'takeover',icon:'⚡',txt:'接管'});await window.__pcpBarRefresh()}""")
 assert '闪光接管' in p.locator('.pcp-mini-note').inner_text()
 for w in [280,320,360,430,720,1280]:
  p.set_viewport_size({'width':w,'height':660})
  r=h.bounding_box();assert 0<=r['x'] and r['x']+r['width']<=w and r['height']>=40,r
  assert p.locator('.pcp-mini-note').evaluate('(el)=>el.scrollWidth<=el.clientWidth')
 p.locator('[data-pcp=minbar] [data-pcp=pause]').click()
 assert '暂停' in h.inner_text()
 p.locator('[data-pcp=minbar] [data-pcp=pause]').click()
 assert not errors,errors
 p.locator('.pcp-mini-time').click();p.wait_for_timeout(300)
 assert 'mini' not in h.get_attribute('class').split()
 h.locator('[data-pcp=hud-tl]').first.click()
 assert 'mini' in h.get_attribute('class').split()
 p.locator('.pcp-mini-ic').press('Enter')
 assert 'mini' not in h.get_attribute('class').split()
 assert not errors,errors
 print('PASS 6 widths, clock, takeover, pause/resume, click, collapse and keyboard')
 p.evaluate("""async()=>{window.__pcpWildLockHud=()=>({wlActive:true,portrait:132,wlStatus:'free',icon:'✨',txt:'已锁定 百变怪 · 还差 47 只 · 约7分50秒（08:24:50）',sub:'08:23:40 接管 · 约6分40秒 ｜ 城都第3章「平原徽章」第 2 段野生区 · 再打 40 只后自动接管 · 队列还剩 7 期',following:{id:390,label:'下一只 小火焰猴 · 还差 59 只 · 约9分50秒（08:26:50）'}});await window.__pcpBarRefresh()}""")

 p.evaluate('''async()=>{
    const s=PCP.slim({trainer:{id:1,since:3},adv:{chapter:1,unlocked:101,badges:['Maître Kalos']},mons:[],items:{},wildN:53,under:{day:PCP.ugDate(),sent:10,slots:[],used:{}}});
    s.wildPace={n:53,at:Date.now(),owner:PCP.ugOwner(s),trend:[355,305,360,450,390,350,300,405],ms:10000,count:8};
    window.__pcpWildLockHud=()=>null;window.testMeter(s);window.__pcpInstrumentLock=()=>({at:99,startN:0});
    await window.__pcpBarRefresh();
 }''')
 g=p.locator('[data-pcp-gauge]')
 g.wait_for()
 assert '53%' in g.inner_text() and '360' in g.inner_text(),g.inner_text()
 for w in [280,320,360,430,720]:
    p.set_viewport_size({'width':w,'height':800});p.wait_for_timeout(200)
    assert g.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1'),w
 p.set_viewport_size({'width':410,'height':820})
 p.wait_for_timeout(350)
 if __import__('os').getenv('SHOW_HUD'):h.screenshot(path='/tmp/hud64.png')
 p.evaluate('''()=>{
    document.body.insertAdjacentHTML('afterbegin','<section class="active" id="screen-underground"><div id="ug-root"><div data-ug-bays><div class="ug-bay" data-bay="0"></div></div></div></section>');
    dispatchEvent(new Event('pcp-save-ready'));
 }''')
 picker=p.locator('[data-pcp-maximize] select')
 picker.wait_for()
 assert picker.input_value()=='legend'
 assert picker.locator('option').count()==16
 for key in ['direct','money','shards','legend']:
    picker.select_option(key);p.wait_for_timeout(120)
    assert picker.input_value()==key and p.evaluate('window.lastGoal')==key
 assert not errors,errors
 print('PASS HUD progress, speed and native underground goal persistence')
 b.close()
