from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('src',n).is_file():r.fulfill(path=Path('src',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({pcpSnap:window.snap}),set:async()=>{},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   p.evaluate('''()=>{window.snap=PCP.slim({trainer:{id:"test",since:1},mons:[],adv:{unlocked:101,badges:["Maître","Maître Hoenn","Maître Unys","Maître Kalos"]},under:{day:PCP.ugDate(),sent:3},candy:{played:PCP.ugDate(),runs:1}});localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:'test',since:1},mons:[],adv:{unlocked:101,badges:['Maître','Maître Hoenn','Maître Unys','Maître Kalos']},under:{day:PCP.ugDate(),sent:3},candy:{played:PCP.ugDate(),runs:1}}))}''')
   js=Path('src/game.js').read_text().replace("function pilotSend7(", "window.smooth=smooth74;function pilotSend7(")
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='src/'+n)
 p.wait_for_timeout(1000)
 print('errors',errors[:6]);h=p.locator('[data-pcp=minbar]');print(h.count(),h.inner_text()[:130] if h.count() else '')
 assert not errors and h.count()==1

 assert h.locator('.pcp-mini-time').is_visible()
 assert '🍬' in p.evaluate('PCP.dailyHTML(snap,Date.now())')
 p.locator('.pcp-mini-time').click()
 p.wait_for_timeout(350)
 for w in [320,390,780]:
  p.set_viewport_size({'width':w,'height':740})
  p.wait_for_timeout(200)
  tiles=h.locator('[data-daily]')
  print(w,tiles.all_inner_texts(),errors)
  assert tiles.count()==4 and not errors
  assert '余1' in h.locator('[data-daily=candy]').inner_text()
  assert tiles.evaluate_all('(xs)=>xs.every(x=>x.getBoundingClientRect().width>40&&x.getBoundingClientRect().right<=innerWidth+1)')

 assert p.evaluate("()=>{smooth.change('lite');return smooth.info().lite}")
 assert not p.evaluate("()=>{smooth.change('full');return smooth.info().lite}")
 p.evaluate("smooth.change('auto')")
 if p.evaluate("smooth.info().timing==='长任务'"):
  p.evaluate("()=>{setTimeout(()=>{const t=performance.now();while(performance.now()-t<400){}},50)}")
  p.wait_for_timeout(700);print(p.evaluate("smooth.info()"),errors)
  p.wait_for_function("smooth.info().lite&&smooth.info().peak>=350")
  print('adaptive mode',p.evaluate('smooth.info()'))
 assert not errors
 b.close()
