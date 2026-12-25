// From repo root: node tests/labels512.ui.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453',f),'utf8');
async function setup(browser,width){
 const errors=[];
 // Firefox worker imports can bypass Playwright's page route.
 const fixtureURL=browser.browserType().name()==='firefox'?(await require('./static454.cjs')())+'/':'https://pokecatch-online.app/';
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block"});
 page.setDefaultTimeout(7000);
 const boot=read('fetch440-boot.js'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()===fixtureURL)return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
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
  if(e.target.closest('.cs-ulaunch,.cs-uauto,[data-go425]')){
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto(fixtureURL,{waitUntil:'domcontentloaded'});
 await page.addStyleTag({content:read('game440.css')});
 await page.addScriptTag({content:read('zh440.js')});
 await page.addScriptTag({content:fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8').replace(',qt()}()})();',',window.real440=a}()})();')});
 const init=await page.evaluate(()=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());

 Object.assign(S,{trainer:{id:498,since:651,name:'Demo'},money:4567000,team:[],mons:[],adv:{chapter:0,unlocked:101,badges:['Ma\u00eetre Kanto','Ma\u00eetre Sinnoh'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}}});
 S.casino={bonus:0,balls:0,free:0,push:{played:8,k:1,tb:a.CoinPusher.pack(a.CoinPusher.create({},474))}};
 E.addItem('coin',111);
 a.CoinPusher3D.webgl=()=>false;
 a.App.current='casino';
 a.App.refresh=()=>a.Screens.casino.render();
 E.save();
 document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
 document.querySelector('#screen-casino').classList.add('active');
 a.Screens.casino.init();a.Screens.casino.enter();a.Screens.casino.render();
 return [E.itemCount('coin'),E.regionDone('kanto')];
 });
 assert.deepEqual(init,[111,true]);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.locator('[data-cs-tab=slots]').evaluate(b=>b.click());
 const fast=page.locator('[data-fast166]'),pct=page.locator('[data-pct166]'),lobby=page.locator('[data-lobby440=auto]');
 await fast.waitFor({state:'visible'});
 const values=async()=>Promise.all([fast,pct,lobby].map(x=>x.innerText()));
 const first=await values();
 assert.match(first[0],/一键摇老虎机/);assert.match(first[1],/预算 100%/);assert.match(first[2],/10%.*1 枚/);
 await page.evaluate(()=>{window.initial=PCP;window.plugins=['push425','pushBudget502','pichu','pensionEstimates','tradeDialog428'].map(k=>PCP[k])});
 await page.addScriptTag({path:'chrome/core.js'});
 assert.ok(await page.evaluate(()=>window.initial===PCP&&[PCP.push425,PCP.pushBudget502,PCP.pichu,PCP.pensionEstimates,PCP.tradeDialog428].every((v,i)=>v&&v===plugins[i])),'partial reinjection must retain attached modules');
 await pct.tap();assert.match((await values())[1],/预算 10%/);
 for(const broken of ['missing','throws','invalid','normal']){
  await page.evaluate(k=>{
   PCP.pushBudget502=k==='missing'?undefined:k==='throws'?()=>{throw Error('offline fixture')}:k==='invalid'?()=>({pct:10,count:1000}):window.plugins[1];
   document.querySelector('[data-strip166]').remove();
   window.dispatchEvent(new Event('pcp-save-ready'));
  },broken);
  await fast.waitFor();
  const text=await values();assert.match(text[0],/一键摇老虎机/);assert.match(text[1],/预算 10%/);
  if(broken==='normal'){assert.match(text[2],/10%.*1 枚/);assert.ok(await lobby.isEnabled())}
  else assert.ok(await lobby.isDisabled());
 }
 await page.evaluate(()=>{document.querySelector('[data-pct166]').textContent='';window.dispatchEvent(new Event('pcp-save-ready'))});
 assert.match((await values())[1],/预算 10%/);
 await page.locator('[data-cs-tab=push]').tap();
 await page.locator('[data-push425]').waitFor();
 await page.locator('[data-pct474="25"]').tap();
 await page.locator('[data-cs-tab=slots]').tap();
 await fast.waitFor();assert.match((await values())[2],/25%.*2 枚/);
 assert.deepEqual(await page.evaluate(()=>window.blocked),[]);
 assert.deepEqual(errors,[]);await page.close();console.log('PASS labels, remount, recovery and tabs',width,browser.browserType().name());
}
(async()=>{const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
 for(const engine of ['chromium','firefox']){
  const browser=await play[engine].launch();
  try{await Promise.all([320,390,820].map(w=>setup(browser,w)))}finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
