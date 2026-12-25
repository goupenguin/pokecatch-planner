'use strict';
// The fixture is generated here. No private save or live service is needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||'dist/official',f),'utf8');
const width=+process.argv[2]||390,height=width===390?844:width===820?1180:800;
const q='[data-pcp="candy-green"]',boot=read('fetch440-boot.js'),start=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3;
assert(start>2);
const html=boot.slice(start,boot.indexOf(String.fromCharCode(96),start));
const game=read('game440.js').replace(/,(?:Gt|Nt|qt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();');
assert(game.includes('window.real440=a'));
(async()=>{
 const browser=await play.chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{console.warn('pageerror',e.stack?.slice(0,390));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='warning')console.log('warn',m.text().slice(0,200))});
 page.setDefaultTimeout(4300);
 try{
  await page.route('**/*',r=>{
   const p=new URL(r.request().url()).pathname;
   if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
   if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
   if(/\.(?:png|gif|webp)$/.test(p))return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')});
   return r.abort();
  });
  await page.goto('https://pokecatch-online.app/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const sub=[],store={};
   window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
   const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
   localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
   window.ONLINE=1;window.BUILD='9e78ef7b17';window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};
   window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
   localStorage.setItem('pcpHudMini','1');sessionStorage.setItem('pcp.afk','active');
  });
  await page.addStyleTag({content:read('game440.css')});
  await page.addScriptTag({content:read('zh440.js')});
  await page.addScriptTag({content:game});
  await page.evaluate(()=>{
   const a=real440,E=a.Game,s=E.load();
   Object.assign(s,{trainer:{id:103,since:123,name:'示例'},adv:{chapter:0,unlocked:101,badges:['Maître Hoenn','Maître Kalos'],nodes:[{name:'Route 1',type:'wild'}],node:0},
     team:[1,2,3],mons:[6,94,150].map((id,i)=>({...E.makeMon(id,i===1?99:100,{shiny:false}),rank:3,uid:i+1})),
     items:{'exp-candy-s':650},travelTo:['johto','hoenn','sinnoh','unova','kalos']});
   E.getMon(2).xp=E.xpForNext(99,E.getMon(2))-50000;
   s.under??={};s.under.gems={[a.Underground.rankOf(E.getMon(2)).key]:4};
   E.save(); E.load();
   document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
   document.getElementById('screen-team').classList.add('active');
   a.App.refresh=()=>a.Screens.team.render();a.Screens.team.init();a.Screens.team.enter();a.Screens.team.render();
   const orig=E.useItem;
   window.at440=[];E.useItem=(...args)=>{const result=orig(...args);if(result)at440.push([performance.now(),...args]);return result};
   window.initial440=E.getMon(2).xp;
  });
  for(const f of require('../chrome/manifest.json').content_scripts[0].js){
   if(process.env.PCP_BASELINE440&&f==='game.js'){
     const content=require('node:child_process').execFileSync('git',['show','9a48d96:chrome/game.js'],{encoding:'utf8',maxBuffer:8e6,windowsHide:true});
     await page.addScriptTag({content});
   }else await page.addScriptTag({path:'chrome/'+f});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  await page.evaluate(()=>{
   window.work440={calls:0,count:0};
   const plan=PCC.candyPlan;
   PCC.candyPlan=(snap,...args)=>{work440.calls++;work440.count+=snap.mons.length;return plan(snap,...args)};
  });
  const open=async()=>{await page.locator('#team-slots>.slot').nth(1).tap();await page.waitForSelector(q);await page.waitForTimeout(370)};
  await open();
  await page.waitForSelector(q);
  await page.waitForTimeout(500);
  const button=page.locator('.dc-candy:has(> img[src*="exp-candy-s"])');
  const shot=async label=>{if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'feed-'+width+'-'+label+'.png')})};
  await button.scrollIntoViewIfNeeded();
  await shot('start');
  const cdp=await page.context().newCDPSession(page);
  const touch=async (type,dx=0)=>{
   const b=type==='End'||type==='Cancel'?null:await button.boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:b?[{x:b.x+b.width/2+dx,y:b.y+b.height/2}]:[]});
  };
  const state=()=>page.evaluate(q=>[at440.length,real440.Game.S.items['exp-candy-s'],document.querySelector(q)?.textContent,real440.Game.getMon(2).xp,document.querySelector('.xpbar.big span')?.innerText],q);
  const line=page.locator('.dc-head h2 + '+q),action=page.locator('[data-pcp=feed514] [data-pcp=feed503]');
  if(!process.env.PCP_BASELINE440&&!process.env.FEED460){
    assert.equal(await line.textContent(),'红线 89 级');
    assert.equal(await action.textContent(),'一键喂糖');
    assert.ok(await action.isEnabled());
  }
  const count=()=>page.evaluate(()=>at440.length);
  const pause=ms=>page.waitForTimeout(ms);
  const steady=async (label,ms=490)=>{
    const n=await count();await pause(ms);assert.equal(await count(),n,'continued after '+label);
  };
  const before=await button.boundingBox();
  const measure=async()=>{
   const now=await button.boundingBox();
   assert(Math.abs(before.x-now.x)<1&&Math.abs(before.y-now.y)<1,'button moved '+JSON.stringify([before,now]));
  };
  await touch('Start');await pause(1170);await measure();await touch('End');
  const first=await count();console.log('held',await state());assert(first>=3);
  await touch('Start');await pause(130);assert.equal(await count(),first+1,'double initial dose');
  await pause(770);await measure();await touch('End');
  console.log('again',await state(),await page.evaluate(()=>work440));
  const second=await count();
  if(process.env.PCP_BASELINE440)return;
  assert(second>=first+3,'second hold interrupted');
  await steady('release');
  assert.equal((await state())[1],650-second);
  assert.equal(await page.evaluate(()=>real440.Game.getMon(2).xp-initial440),second*600);
  assert.equal(await line.textContent(),'红线 89 级');
  assert.deepEqual(await page.evaluate(()=>work440),{calls:0,count:0});
  await shot('again');
  const interrupted=async(label,act)=>{
    const was=await count();await touch('Start');await pause(80);assert.equal(await count(),was+1,label);
    await act();await steady(label);await touch('End');
  };
  await interrupted('touch drag',()=>touch('Move',85));
  await interrupted('pointerleave',()=>button.dispatchEvent('pointerleave'));
  await interrupted('hidden',()=>page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
  }));
  await interrupted('rank',()=>page.evaluate(()=>document.querySelector('.dc-hero .rk-n').textContent='IV'));
  await page.evaluate(()=>document.querySelector('.dc-hero .rk-n').textContent='III');
  await interrupted('other account',()=>page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'}))));
  await interrupted('target',()=>page.evaluate(()=>document.querySelector('.mon-card').dataset.uid='3'));
  await page.evaluate(()=>delete document.querySelector('.mon-card').dataset.uid);
  const b=await button.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  await page.mouse.down();await pause(120);await page.mouse.move(b.x+b.width+70,b.y+b.height/2);
  await steady('mouse drag');await page.mouse.up();
  await touch('Start');await pause(90);await touch('Cancel');await steady('cancel');
  await interrupted('close',()=>page.evaluate(()=>document.querySelector('.mon-card .dc-x').click()));
  assert.equal(await page.locator(q).count(),0);
  await open();await button.scrollIntoViewIfNeeded();await touch('Start');
  await page.waitForFunction(()=>real440.Game.getMon(2).level===100,null,{timeout:17500});
  await measure();
  await touch('End');await steady('max');assert.equal(await count(),84);
  assert.equal((await state())[1],566);assert.equal((await state())[3],0);
  assert.doesNotMatch((await state())[2],/S×|还需/);await shot('max');
  assert.equal(await line.textContent(),'红线 89 级');
  await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent==='升阶');
  assert.deepEqual(await page.evaluate(()=>work440),{calls:0,count:0});
  await page.locator('[data-pcp=feed503]').tap();
  await page.waitForSelector('.rk-modal');
  assert.equal(await page.evaluate(()=>real440.Game.getMon(2).rank),3);
  await page.evaluate(()=>document.querySelector('.rk-modal').parentElement.click());
  await page.waitForSelector('.rk-modal',{state:'detached'});
  assert.equal(await page.evaluate(()=>real440.Game.getMon(2).rank),3);
  assert.equal(await count(),84);
  await page.locator('.mon-card .dc-x').tap();await pause(350);
  assert.equal(await page.locator(q).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS native hold',width,first,second-first,'84 doses, max, cancel, drag, hidden, rank, account, target and close');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,850));process.exitCode=1});
