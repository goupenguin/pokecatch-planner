// From repo root: node tests/heat515.ui.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453',f),'utf8');
async function setup(browser,width,probe,beforeGame,beforeLoad,{oneOfflinePush=false,nativeNetwork=false,offlineCasino=oneOfflinePush}={}){
 const errors=[];
 const dir=path.resolve(process.env.CHROME515||'chrome');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block"});
 page.setDefaultTimeout(7000);
 const {selected:client,expose}=require('./client673.cjs');
 const fixture=name=>fs.readFileSync(path.join(process.env.PCP_DIST633||'dist','public-'+client.id+name),'utf8');
 const boot=(client?fixture('-boot.js'):read('fetch440-boot.js')).replaceAll('\r\n','\n');
 const a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app"')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 assert.ok(a>3&&html.includes('id="screen-team"'),'unsupported game boot fixture');
 if(beforeLoad)await beforeLoad(page);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync(dir+p))return r.fulfill({path:dir+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 if(oneOfflinePush)assert.ok(['0.6.354','0.6.40','0.6.401'].includes(client?.version),'use the verified offline fixture');
 await page.addInitScript(({day,version,build,oneOfflinePush,nativeNetwork})=>{
 // A packaged planner iframe needs its real WebExtension storage and runtime.
 if(['chrome-extension:','moz-extension:'].includes(location.protocol))return;
 localStorage.setItem('pokecatch.dayfile',day);
 // All requests are intercepted offline. Simulate the native online flag.
 if(!nativeNetwork)Object.defineProperty(navigator,'onLine',{get:()=>true});
 window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
 const sub=[],store={};
 // WebExtension get(null) returns all keys, including a snapshot saved
 // before the panel registered its storage listener.
 const readLocal=async keys=>{
   if(keys==null)return {...store};
   if(typeof keys==='string')keys=[keys];
   const list=Array.isArray(keys)?keys.filter(k=>Object.hasOwn(store,k)):Object.keys(keys);
   return Object.fromEntries(list.map(k=>[k,Object.hasOwn(store,k)?store[k]:keys[k]]));
 };
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:readLocal,set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};

 window.blocked=[];
 let launched=false;
 for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
  if(e.target.closest('.cs-ulaunch,.cs-uauto,[data-go425]')){
   // A dedicated synthetic test may send one ×1 launch in a fresh offline
   // context. Keep the default block and fail on any second paid input.
   if(oneOfflinePush&&window.real440?.Game.S.trainer?.name==='Demo'){
    if(e.target.closest('[data-go425]'))return;
    if(!launched&&type==='click'&&e.target.closest('.cs-ulaunch')&&
       document.querySelector('.cs-uqty')?.textContent.trim()==='×1'&&
       Number(document.querySelector('.cs-ucost')?.textContent)===10){
      launched=true;return;
    }
   }
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{oneOfflinePush,nativeNetwork,version:manifest.version,build:client?.build||'9e78ef7b17',day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/',{waitUntil:'domcontentloaded'});
 await page.addStyleTag({content:client?fixture('.css'):read('game440.css')});
 await page.addScriptTag({content:client&&client.id!=='06351'?fixture('-zh.js'):read('zh440.js')});
 const app=client?expose(fixture('-app.js'),'real440'):fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8')
   .replace(/,(?:Gt|Nt|qt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();')
   .replace(/,(?:Ia\(\)\.catch\(Lt\)|Ua\(\)\.catch\(Aa\)|ft\(\)\.catch\(Ga\))\}\(\)\}\)\(\);\s*$/,',window.real440=t}()})();');
 if(client)assert.ok(app.endsWith('window.real440='+client.name+'}()})();'),'checked client entry point');
 else assert.match(app.slice(-100),/window\.real440=(?:a|t)\}/,'unsupported game fixture');
 const mode=process.env.MODE515||'auto';
 const origin=process.env.REF515||(process.env.CHROME515?manifest.version:'working');
 await page.evaluate(mode=>{
   localStorage.setItem('pcp-render74',mode);
   Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});
   const st=browser.storage.local,write=st.set;
   window.writes515=0;
   st.set=async v=>{if(v.pcpSnap){writes515++;v=structuredClone(v)}return write(v)};
 },mode);
 // The offline entry point omits the game's normal boot call. Initialise
 // its save in the same turn, before its first item refresh can run.
 await page.addScriptTag({content:app+'\n;window.real440.Game.load();'});
 await page.evaluate(({box,coins})=>{
   const a=real440,E=a.Game,s=E.S;
   Object.assign(s,{trainer:{id:498,since:651,name:'Demo'},money:4567000,team:[1,2,3,4,5,6],
    adv:{chapter:0,unlocked:101,badges:['Forêt','Maître Kanto','Maître Sinnoh'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}},
    travel:{to:['johto','hoenn','sinnoh','unova','kalos']},travelTo:['johto','hoenn','sinnoh','unova','kalos']});
   // Distinct themes avoid random re-rolls on native entry. Dark uses a
   // different decorative canvas than flooded and costs much more per frame.
   s.under={best:150,extra:1,used:{},slots:[],sent:0,seq:1,next:['flooded','dark']};
   s.mons=Array.from({length:box},(_,i)=>({...E.makeMon([1,4,7,65,130,149,3,6,9][i%9],88,{shiny:i%7===0}),uid:i+1,rank:3}));
   s.casino={bonus:0,balls:0,free:0};
   // Newer builds load the pusher separately. This benchmark uses slots.
   if(a.CoinPusher)s.casino.push={played:8,k:1,tb:a.CoinPusher.pack(a.CoinPusher.create({},474))};
   E.addItem('coin',coins);a.CoinPusher3D.webgl=()=>false;
   window.visit515=id=>{
    if(window.current515&&id!==window.current515)a.Screens[window.current515].leave?.();
    window.current515=id;
    a.App.refresh=()=>a.Screens[id].render();
    document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
    document.getElementById('screen-'+id).classList.add('active');
    if(id!=='underground')a.Screens[id].init();
    a.Screens[id].enter();a.Screens[id].render();
   };
   Object.defineProperty(a.App,'current',{get:()=>window.current515});
   E.save();visit515('team');
 },{box:+process.env.BOX515||800,coins:oneOfflinePush?10:111});
 // Register before injection so even a fast startup cannot miss the worker.
 const farmReady=offlineCasino&&page.waitForEvent('worker',{
   predicate:w=>w.evaluate(()=>typeof exactHits==='function'&&!!self.PCP),timeout:12000
 });
 if(origin!=='off')for(const f of manifest.content_scripts[0].js){
   if(!process.env.CHROME515&&origin!=='working'&&f==='game.js'){
    const content=require('node:child_process').execFileSync('git',['show',origin+':chrome/game.js'],{encoding:'utf8',maxBuffer:8e6,windowsHide:true});
    await page.addScriptTag({content});
   }else{
     if(f==='game.js'&&beforeGame)await beforeGame(page);
     await page.addScriptTag({path:path.join(dir,f)});
   }
 }
 if(origin!=='off')await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 // Firefox rejects even intercepted navigation in offline mode. Boot from
 // the local routes above before also switching the context offline.
 if(offlineCasino){
   // In this fixture even extension resources use intercepted HTTP URLs.
   // Let the startup workers finish importing them before forcing offline.
   await farmReady;
   await page.context().setOffline(true);
 }
 if(probe){
  try{await probe(page);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>blocked),[])}
  finally{await page.close()}
  return;
 }
 const cdp=browser.browserType().name()==='chromium'?await page.context().newCDPSession(page):null;
 if(cdp){
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU515||4});
 }
 const metrics=async()=>cdp?Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value])):{};
 const result={};
 for(const id of (process.env.PAGES515||'team,underground,casino').split(',')){
  if(id!=='team')await page.evaluate(id=>visit515(id),id);
  if(id==='casino')await page.locator('[data-cs-tab=slots]').evaluate(b=>b.click());
  await page.waitForTimeout(1000);
  const before=await metrics();
  const info=await page.evaluate(async ms=>{
   const anim=()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations===Infinity);
   const total=anim().length,names=[...new Set(anim().map(x=>x.animationName||[x.effect.target.tagName,x.effect.target.className,x.effect.target.parentElement?.className,x.effect.target.closest('.screen')?.id].join(':')))];
   const stats=[],E=real440.Game,writes=writes515;
   let last=performance.now(),start=last,n=0;
   while(last-start<ms){
     const t=await new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
     stats.push(t-last);last=t;
     if(t-start>=n*550){n++;E.S.money++;E.S.stats.battles=(E.S.stats.battles||0)+1;E.save()}
   }
   stats.sort((a,b)=>a-b);
   return {total,names,n,writes:writes515-writes,frames:stats.length,over25:stats.filter(v=>v>25).length,p95:Math.round(stats[Math.floor(.95*stats.length)]),lite:document.documentElement.hasAttribute('data-pcp-lite')};
  },+process.env.MS515||3600);
  const after=await metrics();
  for(const k of ['TaskDuration','ScriptDuration','RecalcStyleDuration','LayoutDuration'])if(after[k]!=null)info[k]=Math.round((after[k]-before[k])*1000);
  result[id]=info;
  console.log(origin,mode,id,JSON.stringify(info));
  if(origin==='working'&&mode!=='full')assert.ok(info.lite);
  assert.deepEqual(errors,[]);
 }
 assert.deepEqual(await page.evaluate(()=>blocked),[]);
 await page.close();
 return result;
}
module.exports=setup;
if(require.main===module)(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
 const browser=await play[process.env.ENGINE407||'chromium'].launch();
 try{await setup(browser,390)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
