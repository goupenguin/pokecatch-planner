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
 p.evaluate("""async()=>{window.__pcpWildLockHud=()=>({wlActive:true,portrait:132,wlStatus:'free',icon:'✨',txt:'已锁定 百变怪 · 还差 47 只 · 约7分50秒（08:24:50）',sub:'08:23:40 接管 · 约6分40秒 ｜ 城都第3章「平原徽章」第 2 段野生区 · 再打 40 只后自动接管 · 队列还剩 7 期',following:{id:390,label:'下一只 小火焰猴 · 还差 59 只 · 约9分50秒（08:26:50）'}});await window.__pcpBarRefresh()}""")
 for w in [280,320,360,430,720,1280]:
  p.set_viewport_size({'width':w,'height':660});p.wait_for_timeout(300)
  n=h.locator('.pcp-wild-next')
  assert n.count()==1 and '小火焰猴' in n.inner_text(),h.inner_text()
  assert h.locator('img[src$="/132.png"]').count() and n.locator('img[src$="/390.png"]').count()
  print(w,n.bounding_box(),h.bounding_box())
  assert n.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
 assert not errors,errors
 p.evaluate('''async()=>{window.__pcpFarm=[{stoneKey:'mawilite',short:'大嘴娃石',txt:'大嘴娃石 · 12/40',progress:30,icon:'💎',left:28}];window.__pcpWildLockNoticeHud=()=>({wlNotice:true,txt:'上期战报',icon:'⚠️'});await window.__pcpBarRefresh()}''')
 stone=h.locator('[data-stone-pin]')
 assert stone.is_visible() and stone.get_attribute('data-pcp-jump')=='mega:mawilite'
 assert stone.locator('span[style*="width:30%"]').count()==1
 assert h.locator('[data-pcp-jump="wild:results"]').count()==1
 print('PASS pinned Mega progress under lock + notice')
 p.evaluate("""async()=>{
   window.__pcpStoneTarget=()=>({key:'galladite'});
   window.__pcpFarm=[{stoneKey:'other',here:true,txt:'另一个',icon:'💎'},{stoneKey:'galladite',txt:'艾路雷朵石 · 再判定 5 次预计出普通 · 再打 12 场可重判',sub:'预计约 8 分钟',progress:80,icon:'💎'}];
   window.__pcpLoopWarning=()=>({txt:'两个循环',warn:true,loops:[{key:'51',name:'铺石徽章'},{key:'reset',name:'自动重置'}]});
   window.__pcpCancelLoop=k=>window.cancelled=k;
   await window.__pcpBarRefresh()
 }""")
 for w in [320,360,430]:
  p.set_viewport_size({'width':w,'height':720});p.wait_for_timeout(250)
  assert stone.is_visible() and stone.get_attribute('data-pcp-jump')=='mega:galladite'
  assert stone.locator('span[style*="width:80%"]').is_visible() and '8 分钟' in stone.inner_text()
  assert stone.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
 btn=h.locator('[data-loop-off="51"]')
 if not btn.is_visible():h.locator('[data-pcp=hud-count]').click()
 btn.click()
 assert p.evaluate('window.cancelled')=='51'
 assert not errors,errors
 print('PASS Galladite priority, ETA and individual loop selection')
 b.close()
