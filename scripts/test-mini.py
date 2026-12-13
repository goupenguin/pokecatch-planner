from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('src',n).is_file():r.fulfill(path=Path('src',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  p.add_script_tag(path='src/'+n)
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
 b.close()
