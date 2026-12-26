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
   js=Path('chrome/game.js').read_text().replace('const parsedSave=','window.testSave=adv=>{saveObject={adv,trainer:{id:1,since:1},mons:[]};saveRaw=JSON.stringify(saveObject);localStorage.setItem("gachamon-save-v1",saveRaw);saveSnapshot=PCP.slim(saveObject);saveApplied=saveSequence};const parsedSave=')
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='chrome/'+n)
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
   window.originalWarning=window.__pcpLoopWarning;window.originalCancel=window.__pcpCancelLoop;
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
 # Exercise the full content script. Only the game's progress screen is simulated.
 p.evaluate("""async()=>{
   window.__pcpCancelLoop=originalCancel;window.__pcpLoopWarning=originalWarning;
   window.__pcpWildLockHud=()=>null;window.__pcpWildLockNoticeHud=()=>null;window.__pcpFarm=[];
   const adv={loops:[51,52,'L:sinnoh']};testSave(adv);window.clicks=[];
   document.body.insertAdjacentHTML('beforeend','<div id="tabs"><button class="active" data-screen="adventure"></button><button data-screen="map"></button></div><div id="screen-map"></div>');
   const map=document.querySelector('#screen-map');
   const render=reg=>{
     map.innerHTML=['kanto','sinnoh'].map(r=>'<button class="rg open '+(r===reg?'active':'')+'" data-rg="'+r+'"></button>').join('');
     map.querySelectorAll('.rg').forEach(b=>b.onclick=()=>render(b.dataset.rg));
     if(reg!=='sinnoh')return;
     for(const key of [51,52,'L:sinnoh']){
       const el=document.createElement('span'),on=adv.loops.includes(key);
       el.className='pg-loop'+(on?' on':'');el.dataset.loop=key;el.setAttribute('aria-checked',String(on));
       el.onclick=()=>{clicks.push(key);adv.loops=on?adv.loops.filter(x=>x!==key):adv.loops.concat(key);testSave(adv);render(reg)};
       map.append(el);
     }
   };
   document.querySelector('[data-screen=map]').onclick=()=>{map.className='active';setTimeout(()=>render('kanto'),80)};
   document.querySelector('[data-screen=adventure]').onclick=()=>map.className='';
   await window.__pcpBarRefresh();
 }""")
 p.wait_for_timeout(200)
 p.evaluate('window.__pcpWildLockBlockManual=()=>true')
 btn.tap()
 assert '狙击' in p.locator('[data-pcp=loop-status]').inner_text() and p.evaluate('clicks')==[]
 p.evaluate('window.__pcpWildLockBlockManual=()=>false')
 btn.tap()
 p.wait_for_timeout(650)
 assert '已关闭循环' in p.locator('[data-pcp=loop-status]').inner_text(),(p.evaluate('clicks'),p.locator('[data-pcp=loop-status]').inner_text())
 assert not errors,errors
 assert p.evaluate('clicks')==[51] and not p.locator('#screen-map.active').count()
 assert not btn.count()
 p.evaluate("document.querySelector('[data-screen=map]').click()")
 p.wait_for_timeout(150)
 h.locator('[data-loop-off="L:sinnoh"]').click()
 p.wait_for_timeout(400)
 assert p.evaluate('clicks')==[51,'L:sinnoh'],(p.evaluate('clicks'),p.locator('[data-pcp=loop-status]').inner_text())
 assert p.locator('#screen-map.active .rg.active').get_attribute('data-rg')=='kanto'
 assert not errors,errors
 print('PASS real HUD handler, delayed region, chapter and league, previous screen restored')
 b.close()
