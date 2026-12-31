// From repo root: node tests/native474.ui.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453',f),'utf8');
async function setup(browser,width,coins=220){
 const errors=[];
 const {selected:client,expose}=require('./client673.cjs');
 const fixture=s=>fs.readFileSync(path.join(process.env.PCP_DIST633||'dist','public-'+client.id+s),'utf8');
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block",offline:browser.browserType().name()!=='firefox'});
 page.setDefaultTimeout(7000);
 const boot=(client?fixture('-boot.js'):read('fetch440-boot.js')).replaceAll('\r\n','\n'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app"')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 assert.ok(a>3&&html.includes('id="screen-casino"'),'unknown client boot');
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 await page.addInitScript(({day,version,build})=>{
 localStorage.setItem('pokecatch.dayfile',day);
 // All requests are intercepted offline. Simulate the native online flag.
 Object.defineProperty(navigator,'onLine',{get:()=>true});
 window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
 const sub=[],store={};window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};

 window.blocked=[];
 for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
  if(e.target.closest('.cs-ulaunch,.cs-uauto,[data-go425]')){
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{build:client?.build||'9e78ef7b17',version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:client?fixture('.css'):read('game440.css')});
 await page.addScriptTag({content:client&&client.id!=='06351'?fixture('-zh.js'):read('zh440.js')});
 await page.addScriptTag({content:client?expose(fixture('-app.js'),'real440'):read('game440.js').replace(',Nt()}()})();',',window.real440=a}()})();')});
 const init=await page.evaluate(coins=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 Object.assign(S,{trainer:{id:498,since:651,name:'Demo'},team:[],mons:[],adv:{chapter:0,unlocked:101,badges:['Ma\u00eetre Kanto','Ma\u00eetre Sinnoh','Ma\u00eetre Kalos'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}}});
 S.casino={bonus:0,balls:0,free:0,push:{played:8,k:1,tb:a.CoinPusher.pack(a.CoinPusher.create({},474))}};
 E.addItem('coin',coins);
 a.CoinPusher3D.webgl=()=>false;
 Object.defineProperty(a.App,'current',{get:()=>'casino'});
 a.App.refresh=()=>a.Screens.casino.render();
 E.save();
 // Native screen changes clear the compact adventure layout outside that tab.
 document.getElementById('app').classList.remove('on-adv');
 document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
 document.querySelector('#screen-casino').classList.add('active');
 a.Screens.casino.init();a.Screens.casino.enter();a.Screens.casino.render();
 return [E.itemCount('coin'),E.regionDone('kanto')];
 },coins);
 assert.deepEqual(init,[coins,true]);
 // Firefox needs the locally routed worker imports before context-wide offline mode.
 const loaded=browser.browserType().name()==='firefox'&&page.waitForEvent('worker',{
   predicate:w=>w.evaluate(()=>typeof exactHits==='function'&&!!self.PCP)
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.locator('[data-cs-tab=push]').evaluate(b=>b.click());
 await page.locator('[data-push425] [data-pcp-cs-toggle]').waitFor({state:'visible'});
 await page.locator('[data-plan-eta574]').filter({hasText:'投完 '+coins.toLocaleString('zh-CN')+' 币'}).waitFor({state:'visible'});
 await page.locator('.cs-ulaunch').waitFor({state:'visible'});
 if(loaded){await loaded;await page.context().setOffline(true)}
 await page.screenshot({path:path.join(process.env.PCP_SHOTS||'dist','native-push474-'+width+'-'+coins+'.png')});
 assert.equal(await page.locator('[data-budget474],[data-pct474],[data-all425]').count(),0);
 assert.equal(await page.locator('[data-go425]').textContent(),'一键投完所有');
 assert.equal(await page.locator('[data-count425]').inputValue(),String(Math.floor(coins/10)));
 assert.equal(await page.locator('[data-aim440]').inputValue(),'value');
 const result=await page.evaluate(()=>{
   const controls=['[data-aim440]','[data-go425]','[data-push425] [data-pcp-cs-toggle]','.cs-uauto','.cs-ulaunch','.cs-uqty'];
   const native=real440.Game;
   return {blocked,coins:native.itemCount('coin'),launches:native.S.casino.n?.push?.coins||0,controls:controls.map(selector=>{
     const el=document.querySelector('#screen-casino '+selector);
     if(!el)return {selector,ok:false};
     const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
     const hits=[.12,.5,.88].flatMap(x=>[.15,.5,.85].map(y=>el.contains(document.elementFromPoint(left+x*width,top+y*height))));
     const ok=left>=0&&top>=0&&right<=innerWidth&&bottom<=innerHeight&&width>0&&height>0&&
       el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!el.matches(':disabled,[aria-disabled=true]')&&hits.every(Boolean);
     return {selector,ok,rect:[left,top,width,height].map(Math.round),hits:hits.filter(Boolean).length};
   })};
 });
 console.log(client?.version||"legacy",width,JSON.stringify(result),errors);
 assert.deepEqual(errors,[]);
 assert.deepEqual(result.blocked,[]);
 assert.equal(result.coins,coins);assert.equal(result.launches,0);
 assert.deepEqual(result.controls.filter(c=>!c.ok),[],'covered or unavailable controls at '+width);
 await page.close();
}
(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
 const engine=process.env.ENGINE407||'chromium';
 const browser=await play[engine].launch(engine==='firefox'?{headless:true}:{executablePath:process.env.PCP_CHROMIUM,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{
   // A larger wallet wraps the return estimate. Check both layouts.
   for(const [coins,widths] of [[220,[390,820,1280]],[200000,[390,820]]]){
     const results=await Promise.allSettled(widths.map(width=>setup(browser,width,coins)));
     for(const r of results)if(r.status==='rejected')throw r.reason;
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
