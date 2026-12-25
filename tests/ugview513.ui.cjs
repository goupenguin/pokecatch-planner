// From repo root: node tests/ugview513.ui.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453',f),'utf8');
async function setup(browser,width){
 const errors=[];
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block",offline:true});
 page.setDefaultTimeout(7000);
 const boot=read('fetch440-boot.js'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 await page.addInitScript(({day,version})=>{
 localStorage.setItem('pokecatch.dayfile',day);
 // All requests are intercepted offline. Simulate the native online flag.
 Object.defineProperty(navigator,'onLine',{get:()=>true});
 window.ONLINE=1;window.BUILD='9e78ef7b17';window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
 const sub=[],store={};window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};

 window.blocked=[];
 for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
  if(e.target.closest('#evt-go,[data-ug-go],[data-batch8],[data-go425]')){
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:read('game440.css')});
 await page.addScriptTag({content:read('zh440.js')});
 await page.addScriptTag({content:fs.readFileSync('dist/public509-app.js','utf8').replace(',qt()}()})();',',window.real440=a}()})();')});
 const init=await page.evaluate(()=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());

 Object.assign(S,{trainer:{id:498,since:651,name:'Demo'},team:[],mons:[],adv:{chapter:0,unlocked:101,badges:['Forêt','Ma\u00eetre Kanto','Ma\u00eetre Sinnoh'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}}});
 S.under={best:150,extra:1,used:{},slots:[],sent:0,seq:1,next:['flooded','flooded']};
 S.mons=[1,4,7,65,130,149,3,6,9].map((id,i)=>({uid:i+1,id,level:100,rank:5,shiny:false}));
 Object.defineProperty(a.App,'current',{get:()=>'underground'});
 a.App.refresh=()=>a.Screens.underground.render();
 document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
 document.querySelector('#screen-underground').classList.add('active');
 a.Screens.underground.enter();a.Screens.underground.render();E.save();
 return a.Underground.unlocked();
 });
 assert.equal(init,true);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.locator('[data-pcp-ug-toggle]').waitFor({state:'visible'});
 const q=s=>page.locator(s).first(), toggle=q('[data-pcp-ug-toggle]'),route=q('[data-pcp-ug-route]'),floor=q('[data-ug-from]'),slot=q('[data-ug-slot]');
 const mode=q('[data-ug-mode]'),goal=q('[data-pcp-maximize] select');
 const problems=[];
 const expect=(ok,msg)=>{if(!ok)problems.push(msg)};
 async function inspect(stage){
 const data=await page.evaluate(()=>{
 const one=s=>document.querySelector(s);
 const overflow=Array.from(document.querySelectorAll('#ug-root,[data-pcp-ug-route],[data-pcp-maximize],.ug-bay,[data-ug-teams],[data-ug-itinerary]')).filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>[x.className||x.tagName,x.scrollWidth-x.clientWidth]);
 return {overflow,expanded:one('[data-pcp-ug-toggle]').ariaExpanded,details:!one('[data-ug-details]').hidden,plans:document.querySelectorAll('[data-pcp-ug-plan]').length,route:one('[data-ug-summary]').textContent,floors:[...document.querySelectorAll('[data-ug-from]')].map(x=>x.value),mode:one('[data-ug-mode]').innerText,goal:one('[data-pcp-maximize] select').value};
 });
 console.log(width,stage,JSON.stringify(data));
 expect(!data.overflow.length,stage+' overflow');
 return data;
 }
 const done=()=>page.waitForFunction(()=>/路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText),null,{timeout:15000});
 const initial=await inspect('initial');
 expect(initial.plans===0&&!initial.details,"initial");await mode.tap();await page.waitForTimeout(250);
 expect(await mode.innerText()!==initial.mode,'mode');
 await goal.selectOption('money');
 await floor.selectOption('50');
 await toggle.tap();await done();
 await toggle.tap();await q('[data-ug-details]').waitFor({state:'visible'});
 const open=await inspect('open');
 expect(open.expanded==='true'&&open.plans>0&&open.route.includes('金币'),'open');
 await page.evaluate(()=>{real440.Game.save();real440.Screens.underground.render()});
 await page.waitForTimeout(1400);
 const saved=await inspect('save');
 expect(saved.floors.join()==='50,1'&&saved.goal==='money'&&saved.mode===open.mode,'save preferences');
 expect(saved.details&&saved.expanded==='true','save details');
 if(saved.details){await toggle.tap();await q('[data-ug-details]').waitFor({state:'hidden'})}
 await floor.selectOption('75');
 await page.waitForTimeout(1200);
 const changed=await inspect('floor');
 expect(changed.floors.join()==='75,1','floor change');
 await page.evaluate(()=>{real440.Game.S.mons[0].level--;real440.Game.save();real440.Screens.underground.render()});
 await page.waitForTimeout(1400);
 const invalid=await inspect('level-change');
 if(!invalid.plans)await done()
 expect((await inspect('recovery')).plans>0,'recompute');
 await slot.tap();
 await q('#evt-pick.open').waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelector('[data-pcp=picker-marks]')?.innerText.includes('75 层起'),null,{timeout:12500});
  const picker=await page.evaluate(()=>{
 const el=document.querySelector('#evt-pick'),marks=document.querySelector('[data-pcp=picker-marks]');
 const hit=b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).concat(b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))};
 return {overflow:el.scrollWidth-el.clientWidth,marks:marks?.innerText.slice(0,100),buttons:[...document.querySelectorAll('#evt-opt,[data-pcp=picker-marks] button')].filter(b=>b.offsetWidth).map(b=>[b.innerText.slice(0,12),hit(b)])}
 });
 console.log(width,'picker',JSON.stringify(picker),errors,problems);
 expect(picker.overflow===0&&picker.marks?.includes('75 层起'),'picker floor/width');
 const change=q('[data-pcp=picker-marks] [data-pcp-resume]');
 await change.scrollIntoViewIfNeeded();
 const after=await change.evaluate(b=>{
 const r=b.getBoundingClientRect(),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
 return [b.contains(target),target?.tagName,target?.className,b.disabled,b.outerHTML.slice(0,125),r.y];
 });
 expect(after[0]&&!after[3],'resume after scroll');console.log(width,'after scroll',after[0]);
 assert.deepEqual(await page.evaluate(()=>[blocked,real440.Game.S.under.sent,real440.Game.S.under.slots.length]),[[],0,0]);
 assert.deepEqual([...errors,...problems],[]);
 await page.close();
}
(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
 const exe=process.env.PCP_CHROMIUM||path.join(process.env.LOCALAPPDATA||'.','ms-playwright/chromium-1255/chrome-win64/chrome.exe');

 const browser=await play.chromium.launch({executablePath:exe,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{const results=await Promise.allSettled([320,360,390,820].map(width=>setup(browser,width)));for(const r of results)if(r.status==="rejected")throw r.reason}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
