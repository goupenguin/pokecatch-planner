from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
from pathlib import Path
import json
with sync_playwright() as pw:
 b=launch216(pw,executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  if 'pokemon/' in r.request.url:return r.fulfill(path='chrome/icon-48.png',content_type='image/png')
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('chrome',n).is_file():r.fulfill(path=Path('chrome',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#0e1c30"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({pcpSnap:window.snap}),set:async o=>{if(o.pcpUgGoal)window.lastGoal=o.pcpUgGoal},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   js=Path('chrome/game.js').read_text().replace('const parsedSave=','window.testMeter=s=>{saveSnapshot=s;saveObject=window.raw;saveRaw=localStorage.getItem("gachamon-save-v1");saveApplied=saveSequence};const parsedSave=')
   js=js.replace('function readFullSaveForTeam(){','function readFullSaveForTeam(){return window.raw;').replace('function offerSave(', 'function originalOffer(')
   if 'function originalOffer(' in js:js='function offerSave(){};'+js
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='chrome/'+n)

 p.evaluate('''()=>{
 window.raw={trainer:{id:'test',since:1},adv:{unlocked:101,chapter:99},mons:[6,9,25,130,145,144,146,248].map((id,i)=>({uid:String(i+1),id,level:100,rank:4})),eventTeams:{'raid:kanto':['','']}};
 localStorage.setItem("gachamon-save-v1",JSON.stringify(raw));window.snap=PCP.slim(raw);testMeter(snap);
 document.body.insertAdjacentHTML('afterbegin','<style>.slot,.pc-cell{display:inline-block;width:40px;height:52px;background:#abc}#evt-pc{padding:20px}#evt-pick{display:none;margin-top:155px}#evt-pick.open{display:block}</style><button id="op" data-raid-edit="kanto">raid</button><section id="evt-pick"><div id="evt-pick-head"><h2>团体战</h2><span class="evt-leg"><img data-id="41"></span></div><div id="evt-team"></div><input id="evt-search"><div id="evt-pc"></div></section>');
 const team=raw.eventTeams['raid:kanto'],slots=document.querySelector('#evt-team'),grid=document.querySelector('#evt-pc'),mons=raw.mons;
 let drag=null;
 op.onclick=()=>{document.querySelector('#evt-pick').classList.add('open');draw()};

 function draw(){
   slots.innerHTML=team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');
   grid.innerHTML=mons.filter(m=>!team.includes(m.uid)).map(m=>'<span class="pc-cell" data-uid="'+m.uid+'">'+m.id+'</span>').join('');
 }
 document.addEventListener('pointerdown',e=>{drag=e.target;});
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag)return;
   const el=document.elementFromPoint(e.clientX,e.clientY),idx=[...slots.children].indexOf(el);
   const uid=drag.dataset.uid,from=team.indexOf(uid);
   if(idx>=0){if(from>=0)team[from]=team[idx];team[idx]=uid}
   else if(grid.contains(el)&&from>=0)team[from]='';
   // Publish the same slot order to both sides of the synthetic save bridge.
   localStorage.setItem("gachamon-save-v1",JSON.stringify(raw));
   window.snap=PCP.slim(raw);testMeter(snap);
   drag=null;draw();
 });

 }''')
 p.wait_for_timeout(600)
 p.evaluate('testMeter(snap)')
 p.click('#op')
 p.wait_for_timeout(2900)
 print(errors,p.evaluate('raw.eventTeams'),p.locator('.pm-chip').inner_text()[:260])
 assert not errors and '自选 2 只' in p.locator('.pm-chip').inner_text()
 assert p.evaluate("raw.eventTeams['raid:kanto'].filter(Boolean).length===2")
