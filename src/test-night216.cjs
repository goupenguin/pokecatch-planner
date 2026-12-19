const assert=require('node:assert/strict'),fs=require('node:fs'),{firefox}=require('playwright');
(async()=>{
 const server=require('node:http').createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',p.endsWith('.json')?'application/json':p.endsWith('.css')?'text/css':'application/javascript');
  res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await firefox.launch();
 try{
 const page=await browser.newPage({viewport:{width:320,height:844}});
 const errors=[];page.on("pageerror",e=>console.error(e.message,e.stack.slice(0,190)));
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="screen-casino"></div><div id="screen-team"></div><div id="screen-trade"><div id="trade-root"><button class="on" data-ot-tab="1"></button></div></div><div id="screen-raid"><div id="raid-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button><div id="pay">奖励</div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto(origin+'/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'2.1.15'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:45,since:123},adv:{chapter:0,badges:["Maître Hoenn","Maître Kalos"],unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:[1,4,7,12,15,25].map(id=>({uid:id,id,level:88,rank:4})),team:[1,4,7,12,15,25],stats:{battles:9},mega:{},wildN:100,elite:{}}));
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(5000);
 const panel=page.locator('[data-pcp=night216]');
 const button=k=>panel.locator('[data-night-action='+k+']');
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 await panel.locator('summary').click();
 await page.waitForFunction(()=>!document.querySelector('[data-night-action=start]')?.disabled,{},{timeout:12000});
 await page.locator('#modal-root').evaluate(el=>{el.className='open';el.innerHTML='<div class="cl-modal cl-warn"></div>'});
 await button('start').click();
 assert.equal(await state(),null);
 await page.locator('#modal-root').evaluate(el=>{el.className='';el.replaceChildren()});
 // A cancelled or stale async preference read must never start a session.
 const delay=()=>page.evaluate(()=>{
   const api=window.browser.storage.local,get=api.get;
   window.releaseRead=null;
   api.get=k=>Array.isArray(k)&&k.some(name=>name.startsWith('pcp.schedule216.'))?new Promise(resolve=>{
     window.releaseRead=()=>{api.get=get;resolve({})}
   }):get(k);
 });
 await delay();await button('start').click();await page.waitForFunction(()=>window.releaseRead);
 await panel.locator('summary').click();await page.evaluate(()=>window.releaseRead());
 assert.equal(await state(),null);
 await panel.locator('summary').click();
 await delay();await button('start').click();await page.waitForFunction(()=>window.releaseRead);
 await page.evaluate(()=>{
   const raw=localStorage.getItem('gachamon-save-v1'),save=JSON.parse(raw);
   save.trainer.id++;localStorage.setItem('gachamon-save-v1',JSON.stringify(save));
   window.releaseRead();window.original=raw;
 });
 assert.equal(await state(),null);
 await page.evaluate(()=>localStorage.setItem('gachamon-save-v1',window.original));
 if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();
 await page.waitForFunction(()=>!document.querySelector('[data-night-action=start]')?.disabled);
 await panel.locator('[name=rotate]').check();
 await button('start').click();

 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07'))?.on);
 const p=await state();
 assert.equal(p.end-p.start,8*3600000);
 assert(p.rotate&&!p.flash&&!p.cap&&!p.slots164&&!p.cycle166);
 await button('pause').click();
 assert((await state()).interrupted&&!(await state()).on);
 for(const [name,width] of [['casino',760],['team',320],['team',760],['adventure',390],['adventure',320]]){
   await page.setViewportSize({width,height:width>500?360:740});
   await page.evaluate(n=>{
     document.querySelector('.active[id^=screen-]')?.classList.remove('active');
     const root=document.getElementById('screen-'+n);root.replaceChildren();root.classList.add('active');
   },name);
   await panel.locator('summary').waitFor();

   if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();
   assert.equal(await panel.count(),1);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   assert(await button('resume').isVisible());
   if(name==='team'){
     assert.match(await panel.locator('summary').innerText(),/换乘客/);
     const turn=panel.locator('[name=rotate]');
     await turn.uncheck();assert(!(await state()).rotate&&!(await state()).lines);
     await turn.check();assert((await state()).rotate&&(await state()).lines.length===6);
     const fill=panel.locator('[name=flash]');
     await fill.check();assert((await state()).flash);
     await fill.uncheck();assert(!(await state()).flash);
     assert((await state()).interrupted&&!(await state()).on&&(await state()).end===p.end);
   }
 }
 await button('resume').click();assert((await state()).on);
 assert.equal((await state()).end,p.end);
 await button('stop').click();assert(!(await state()).on&&!(await state()).interrupted);
 assert.equal(await page.locator('iframe').count(),0);
 // Reuse the real HUD actions, with a scrolled native host and no planner frame.
 const hud=page.locator('[data-pcp=minbar] [data-pcp=hud-night]');
 const drawer=page.locator('[data-pcp=nightHud216]');
 const cmd=k=>drawer.locator('[data-night-action='+k+']');
 const goal=drawer.locator('select[name=goal216]');
 const coord=()=>page.evaluate(()=>scrollY);
 await page.evaluate(async owner=>{
   await window.browser.storage.local.set({['pcp.schedule216.'+owner]:{tasks:['home','xp'],minutes:60,cap:3,slotIdle164:true}});
   document.body.style.minHeight='2300px';scrollTo(0,560);
 },p.owner);
 const initialY=await coord();assert(initialY>0);
 await hud.click();
 assert(await drawer.evaluate(el=>el.open));
 assert(await drawer.locator('[name=rotate]').isChecked());
 await delay();await cmd('start').click();await page.waitForFunction(()=>window.releaseRead);
 await drawer.locator('summary').click();await page.evaluate(()=>window.releaseRead());
 assert(!(await state()).on);
 await hud.click();
 const startAt=await page.evaluate(()=>Date.now());
 await cmd('start').click();
 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')).on);
 const h=await state();
 assert(h.start>=startAt&&h.end-h.start===28800000&&h.minutes===60);
 assert.deepEqual(h.tasks,['home','xp']);assert(!h.cap&&!h.slots164&&!h.cycle166);
 await cmd('pause').click();
 assert((await state()).interrupted);
 for(const [width,height] of [[320,680],[760,360],[390,844],[280,640]]){
   await page.setViewportSize({width,height});
   assert.equal(await hud.count(),1);assert.equal(await drawer.count(),1);
   assert(await drawer.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth&&el.getBoundingClientRect().bottom<=innerHeight));
   assert.equal(await coord(),initialY);
 }
 await goal.focus();await goal.press('Home');await goal.press('ArrowDown');await goal.press('ArrowDown');await goal.press('Enter');
 assert.deepEqual((await state()).tasks,['dex']);
 assert((await state()).interrupted&&!(await state()).on);
 await drawer.press('Escape');
 await page.waitForFunction(()=>!document.getElementById('pcp-night216').open);
 await hud.click();
 assert.equal(await goal.inputValue(),'dex');
 await goal.focus();await goal.press('Home');await goal.press('Enter');
 assert.deepEqual((await state()).tasks,['home','xp']);
 await cmd('resume').click();assert((await state()).on);
 assert.equal((await state()).end,h.end);
 await cmd('stop').click();assert(!(await state()).on&&!(await state()).interrupted);
 assert.equal(await coord(),initialY);
 await drawer.locator('summary').click();
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native adventure, casino, team and HUD: 8h, guards, pause, rotate, flash, goal, remount, resume, scroll, stop without planner');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
