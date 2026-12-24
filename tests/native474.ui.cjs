// From repo root: node tests/native474.ui.cjs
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
  if(e.target.closest('.cs-ulaunch,.cs-uauto,[data-go425]')){
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:read('game440.css')});
 await page.addScriptTag({content:read('zh440.js')});
 await page.addScriptTag({content:read('game440.js').replace(',Nt()}()})();',',window.real440=a}()})();')});
 const init=await page.evaluate(()=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());

 Object.assign(S,{trainer:{id:498,since:651,name:'Demo'},team:[],mons:[],adv:{chapter:0,unlocked:101,badges:['Ma\u00eetre Kanto','Ma\u00eetre Sinnoh'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}}});
 S.casino={bonus:0,balls:0,free:0,push:{played:8,k:1,tb:a.CoinPusher.pack(a.CoinPusher.create({},474))}};
 E.addItem('coin',220);
 a.CoinPusher3D.webgl=()=>false;
 a.App.current='casino';
 a.App.refresh=()=>a.Screens.casino.render();
 E.save();
 document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
 document.querySelector('#screen-casino').classList.add('active');
 a.Screens.casino.init();a.Screens.casino.enter();a.Screens.casino.render();
 return [E.itemCount('coin'),E.regionDone('kanto')];
 });
 assert.deepEqual(init,[220,true]);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.locator('[data-cs-tab=push]').evaluate(b=>b.click());
 await page.locator('[data-push425] [data-pcp-cs-toggle]').waitFor({state:'visible'});
 await page.waitForTimeout(1500);
 await page.screenshot({path:'dist/native-push474-'+width+'.png'});
 const result=await page.evaluate(()=>{
   const controls=['[data-pct474="10"]','[data-pct474="25"]','[data-pct474="50"]','[data-aim440]','[data-all425]','[data-go425]','[data-push425] [data-pcp-cs-toggle]','.cs-uauto','.cs-ulaunch'];
   return {blocked,controls:controls.map(selector=>{
     const el=document.querySelector('#screen-casino '+selector);
     if(!el)return {selector,ok:false};
     const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
     const hits=[.12,.5,.88].flatMap(x=>[.15,.5,.85].map(y=>el.contains(document.elementFromPoint(left+x*width,top+y*height))));
     const ok=left>=0&&top>=0&&right<=innerWidth&&bottom<=innerHeight&&width>0&&height>0&&
       el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!el.matches(':disabled,[aria-disabled=true]')&&hits.every(Boolean);
     return {selector,ok,rect:[left,top,width,height].map(Math.round),hits:hits.filter(Boolean).length};
   })};
 });
 console.log(width,JSON.stringify(result),errors);
 assert.deepEqual(errors,[]);
 assert.deepEqual(result.blocked,[]);
 assert.ok(result.controls.every(c=>c.ok));
 await page.close();
}
(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
 const exe=process.env.PCP_CHROMIUM||path.join(process.env.LOCALAPPDATA||'.','ms-playwright/chromium-1255/chrome-win64/chrome.exe');

 const browser=await play.chromium.launch({executablePath:exe,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{const results=await Promise.allSettled([390,820,1280].map(width=>setup(browser,width)));for(const r of results)if(r.status==="rejected")throw r.reason}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
