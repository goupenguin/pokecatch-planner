# Archived one-click assertion. Change only the asset root. Offline test.invalid only.
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':350,'height':720});p.set_default_timeout(14000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.endswith(".js") and Path("chrome",n).is_file():return r.fulfill(path=Path("chrome",n),content_type="application/javascript")
  if n.startswith('data/') and Path('chrome',n).is_file():r.fulfill(path=Path('chrome',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}}}""")
 p.evaluate("""()=>{
 const s={trainer:{id:'offline',since:1},adv:{chapter:0,unlocked:100,badges:[]},worldDay:null,team:[],
 dex:Object.fromEntries(Array.from({length:721},(_,j)=>[j+1,{n:1,caught:1}])),
 travel:{to:['johto','hoenn','sinnoh','unova','kalos']},tradeWish:[{id:4,shiny:false}],mons:[{uid:'u1',id:25,level:8,rank:0,shiny:true},{uid:'u2',id:25,level:10,rank:0,shiny:true}]};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));window.changed=[];
 document.body.innerHTML='<main><div id="screen-trade" class="active"><div id="trade-root"><button class="on" data-ot-tab="1">Shiny</button><button data-wish>心愿</button></div></div></main>';
 document.querySelector('[data-wish]').onclick=()=>{
   let d=document.createElement('div');d.className='ot-wishdlg';
   d.innerHTML='<button class="dc-x"></button>';document.body.append(d);
   d.querySelector('button').onclick=()=>d.remove();
   for(let i=1;i<=721;i++){
    const cell=document.createElement('button');cell.className='ot-cell';
    cell.innerHTML='<div class="ot-box get"><img src="/pokemon/shiny/'+i+'.png"><i class="shiny-ico"></i></div>';
    cell.onclick=()=>{changed.push(i);cell.classList.add('wish')};d.append(cell);
   }
 };
 }""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  p.add_script_tag(path='chrome/'+n)
 try:
  p.locator('[data-pcp=market72] summary').click()
  p.get_by_text('一键补空位',exact=True).wait_for()
  p.get_by_text('一键补空位',exact=True).click()
  p.wait_for_function('changed.length===4')
  assert p.evaluate("new Set(changed).size===4")
  print(p.evaluate('changed'),errors)
  assert not errors
 except:
  print(errors[:3],p.locator('body').inner_text()[:320]);raise
 p.unroute_all(behavior="wait")
 b.close()
