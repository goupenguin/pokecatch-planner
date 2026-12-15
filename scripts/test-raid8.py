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
 p.evaluate("""()=>{
 const day=PCP.ugDate(),bosses={kanto:41,johto:177,hoenn:276,sinnoh:425,unova:561,kalos:661};
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,raids:{days:{[day]:bosses},drawFrom:day,seed:'abc'}}));
 window.raidFixture=(again=false)=>{
 const s=PCP.slim({trainer:{id:'x',since:1},adv:{unlocked:101,chapter:1},mons:[],dex:{41:{caught:1,shiny:true}},dayDraw:{day,reg:again?'johto':'kanto',regs:['kanto','johto'],rerolled:again?'kanto':null}});
 testMeter(s);window.dispatchEvent(new Event('pcp-save-ready'))};
 document.body.insertAdjacentHTML('afterbegin','<section id="screen-raid" class="active"><div id="raid-root"><div class="rh-hbw"><button data-raid-page="chroma">今日</button><button data-raid-reroll onclick="window.called=true">抽</button></div></div></section>');
 }""")
 p.wait_for_timeout(2200)
 p.evaluate('raidFixture()')
 h=p.locator('[data-pcp=raid8]')
 p.wait_for_timeout(850)
 print(errors,h.count())
 print(h.inner_text())
 assert h.locator('img').count()==6 and '家族 1/3' in h.inner_text() and '建议重抽' in h.inner_text()
 assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
 p.evaluate('raidFixture(true)')
 p.wait_for_timeout(400)
 assert '已重抽' in h.inner_text() and not p.evaluate('window.called') and not errors,errors
 print('PASS 350px and reroll')
