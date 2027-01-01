'use strict';
// Same origin, two foreground windows. All requests are fulfilled locally.
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const before=process.env.BEFORE441==='1';
const source=file=>before?require('node:child_process').execFileSync('git',['show','a9fe770:'+file],{encoding:'utf8',maxBuffer:10<<20,windowsHide:true}):fs.readFileSync(file,'utf8');
const read=f=>source('chrome/'+f);
const files=JSON.parse(read('manifest.json')).content_scripts[0].js;
const scripts=files.map(f=>f==='game.js'?read(f).replace('function refreshOwner(){',
  'window.guard441={tabOwner,autoTake,autoFree,control20,saveReady:()=>!saveBusy&&!savePending&&saveApplied===saveSequence};function refreshOwner(){')
  .replace('function stopFarm(){','window.guard441.farmReady=()=>!!farmValue&&!farmStarting&&!farmPending&&!farmNext&&!farmFallback;function stopFarm(){'):read(f)).join('\n;\n');
const tail=scripts.slice(scripts.indexOf('/* 游戏页里的只读桥'));
assert(tail.includes('window.guard441='));
// Keep the complete published bootstrap and the shared asset offsets intact.
// Run our observable content scripts in place of the background service.
const packed=fs.readFileSync('pcplanner.user.js','utf8'),start='\nlocalCode600();\n';
assert.equal(packed.split(start).length,2);
const user=packed.replace(start,()=>'\n(function(browser,chrome,fetch,Worker){\n'+scripts.replaceAll('globalThis.browser','browser')
    .replaceAll('globalThis.chrome','chrome').replaceAll('window.browser','browser').replaceAll('window.chrome','chrome')+
    '\n})(api,api,get,localWorker403);\n');
const engine=process.env.ENGINE407||'chromium';
const url='https://owner441.invalid/';
const fixture='<!doctype html><meta charset="utf-8"><div id="screen-adventure"></div><div id="modal-root"></div><button id="native441">Action</button>'+
  '<main id="screen-casino" class="screen" data-tab="push"><div id="cs-root"><div class="cs-tabs"></div>'+
  '<div id="cs-sum"><b>120</b></div><div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button>'+
  '<button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div></div></main>';
const errors=[];
async function boot(context,noLocks=false,content=scripts,current=null){
  const page=current||await context.newPage();
  if(!current)page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  if(current)await page.reload();else await page.goto(url);
  await page.evaluate(noLocks=>{
    if(noLocks)Object.defineProperty(navigator,'locks',{value:undefined});
    Object.defineProperty(document,'hidden',{get:()=>!!window.hidden441});
    // The ownership guard must hold even when both windows report focus.
    document.hasFocus=()=>true;
    const listeners=[],store={};
    window.browser={runtime:{id:'offline-extension',getURL:f=>location.origin+'/'+f,getManifest:()=>({version:'1'}),
      sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener(f){listeners.push(f)}},local:{
        get:async keys=>Object.fromEntries([].concat(keys).map(k=>[k,store[k]])),
        set:async values=>{Object.assign(store,values);for(const f of listeners)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},
        remove:async()=>{}
      }}};
    window.listeners441=listeners;
    window.fires=0;
    document.querySelector('#native441').onclick=()=>fires++;
    window.coins441=0;
    document.querySelector('.cs-ulaunch').onclick=()=>coins441++;
    const state={trainer:{id:12,since:45},adv:{chapter:0,unlocked:12,badges:{},nodes:[{name:'Route 1',type:'wild'}],node:0},
      items:{coin:120},casino:{n:{push:{coins:8,paid:80,won:15}}},
      team:[1,2,3],mons:[6,94,150].map((id,i)=>({id,uid:i+1,level:90,rank:1})),stats:{battles:9},wildN:100,mega:{},elite:{}};
    const get=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){return k==='gachamon-save-v1'?JSON.stringify(state):get.call(this,k)};
    window.save441=state;
  },noLocks);
  await page.addScriptTag({content});
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  return page;
}
// The save reply and the lease can both precede importScripts in the route
// worker. Firefox aborts that import if the test navigates away mid-load.
const settled=page=>page.waitForFunction(()=>guard441.saveReady()&&guard441.farmReady());
const probe=page=>page.evaluate(()=>guard441.tabOwner.tick());
const fire=page=>page.evaluate(()=>{
  const lease=guard441.autoTake('arcade',2000);
  if(lease&&guard441.control20.valid(lease))document.querySelector('#native441').click();
  if(lease)guard441.autoFree('arcade',lease);
  return fires;
});
const pause=page=>page.evaluate(()=>document.querySelector('[data-pcp=pause]').click());
async function launch(page){
  await page.evaluate(()=>document.querySelector('#screen-casino').classList.add('active'));
  await page.waitForSelector('[data-go425]',{state:'attached'});
  return page.evaluate(()=>{
    // The ownership fixture has no rendered aiming indicator.
    const aim=document.querySelector('[data-aim440]');
    if(aim){aim.value='direct';aim.dispatchEvent(new Event('change'))}
    document.querySelector('[data-all425]')?.click();
    document.querySelector('[data-go425]').click();
  });
}
const hide=(page,on)=>page.evaluate(on=>{window.hidden441=on;document.dispatchEvent(new Event('visibilitychange'))},on);
async function rapidReturn(context){
  // No game, intervals or polling. The second notification must come from
  // the browser lock release itself, even when the page returns immediately.
  const p=await context.newPage();
  try{
    await p.goto(url);
    await p.evaluate(()=>{window.PCP={}});
    await p.addScriptTag({content:read('game-control.js')});
    const events=await p.evaluate(async()=>{
      const log=[];
      let finish;
      const ready=new Promise(resolve=>{finish=resolve});
      const owner=PCP.gameControl.createOwner({id:'return',locks:navigator.locks,store:()=>localStorage,
        now:()=>Date.now(),hidden:()=>false,paused:()=>false,dead:()=>false,busy:()=>false,
        defer:fn=>setTimeout(fn,0),notify:held=>{
          log.push(held);
          if(log.length===1){owner.leave();owner.enter()}
          else if(held)finish();
        }});
      let limit;
      try{
        owner.tick();
        await Promise.race([ready,new Promise((_,reject)=>{
          limit=setTimeout(()=>reject(Error('no lock wake after return: '+JSON.stringify(log))),3000);
        })]);
        return log.slice();
      }finally{clearTimeout(limit);owner.leave()}
    });
    assert.deepEqual(events,[true,false,true]);
    // qa-ui443 expects exactly one terminal PASS per engine.
    console.log('CHECK',engine,'return during native Web Lock release, no polling',events);
  }finally{await p.close()}
}
async function reconnect723(context){
  const a=await boot(context);
  await a.waitForFunction(()=>guard441.tabOwner.tick());
  const b=await boot(context,true,user);
  await Promise.all([settled(a),settled(b)]);
  const start=await a.evaluate(()=>{
    window.stale723=guard441.autoTake('reset',30000);
    window.wait723=guard441.control20.wait(15000);
    return !!stale723&&guard441.control20.valid(stale723);
  });
  assert(start);assert.equal(await fire(b),0);
  await context.setOffline(true);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>!navigator.onLine&&guard441.control20.state().lastStop==='已断网')));
  assert.equal(await a.evaluate(()=>wait723),false,'offline must cancel old waiters');
  assert.deepEqual(await Promise.all([a,b].map(fire)),[0,0]);
  await hide(a,true);
  await b.waitForFunction(()=>guard441.tabOwner.tick());
  assert.equal(await fire(b),0,'offline storage owner attempted a click');
  await context.setOffline(false);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>navigator.onLine&&guard441.saveReady())));
  await hide(a,false);
  assert.equal(await a.evaluate(()=>guard441.control20.valid(stale723)),false);
  assert.deepEqual(await Promise.all([a,b].map(fire)),[0,1]);
  const old=await b.evaluate(()=>document.documentElement.dataset.pcpInst);
  await boot(context,true,user,b);
  assert.notEqual(await b.evaluate(()=>document.documentElement.dataset.pcpInst),old);
  // Whichever page won the reload race, exactly one may act.
  await Promise.all([settled(a),settled(b)]);
  const deadline=Date.now()+5000;
  while(!(await Promise.all([probe(a),probe(b)])).some(Boolean)){
    assert(Date.now()<deadline,'neither page recovered after reload');
    await a.waitForTimeout(60);
  }
  const after=await Promise.all([a,b].map(fire));
  assert.equal(after[0]+after[1],1,'reload allowed duplicate or missing click');
  assert.equal(await a.evaluate(()=>guard441.control20.valid(stale723)),false);
  await Promise.all([a,b].map(p=>p.goto('about:blank')));
  await Promise.all([a,b].map(p=>p.close()));
  assert.deepEqual(errors,[]);
  console.log('CHECK',engine,'offline, foreground handoff, reconnect and userscript reload',after);
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const context=await browser.newContext({serviceWorkers:'block'});
    await context.route('**/*',r=>{
      const u=r.request().url(),f=u.slice(url.length);
      if(u===url)return r.fulfill({contentType:'text/html',body:fixture});
      if(u.startsWith(url)&&/^(?:data\/)?[\w.-]+\.(js|css|json)$/.test(f)&&fs.existsSync('chrome/'+f))return r.fulfill({path:'chrome/'+f});
      return r.abort();
    });
    if(!before)await rapidReturn(context);
    if(process.env.NETWORK723==='1')await reconnect723(context);
    const a=await boot(context);
    assert(await a.evaluate(()=>!!navigator.locks));
    await a.waitForFunction(()=>guard441.tabOwner.tick());
    const b=await boot(context,true);
    const clicks=await Promise.all([fire(a),fire(b)]);
    await Promise.all([launch(a),launch(b)]);
    await a.waitForTimeout(760);
    const counts=await Promise.all([a,b].map(p=>p.evaluate(()=>[coins441,document.querySelector('[data-note425]')?.textContent])));
    console.log(engine,'push',counts);
    if(!before)assert.deepEqual(counts.map(row=>row[0]),[1,0]);
    await pause(b);
    await a.waitForTimeout(160);
    const stopped=await a.evaluate(()=>__pcpPaused());
    if(!before){
      await a.evaluate(()=>{document.querySelector('#cs-sum b').textContent='110'});
      await a.waitForTimeout(1100);
      assert.equal(await a.evaluate(()=>coins441),1,'no repeat on a late native debit after stop');
      assert.deepEqual(clicks,[1,0],'one native action across Web Locks and storage fallback');
      assert(stopped,'the other window can always pause the driver');
      assert.equal(await fire(a),1);
      assert.equal(await fire(b),0);
    }
    await pause(b);
    if(!before){
      // A resume is local. Make the second page take the lease before the
      // first wakes up, then exercise a real, graceful pagehide. Firefox's
      // forced page.close() can skip it and leave a valid 12.5 s lease.
      await b.waitForFunction(()=>guard441.tabOwner.tick());
      assert(await a.evaluate(()=>__pcpPaused()));
    }
    if(stopped)await pause(a);
    if(!before){
      assert.equal(await probe(a),false);
      await Promise.all([settled(a),settled(b)]);
      await b.goto('about:blank');
    }
    await b.close();
    await a.waitForFunction(()=>guard441.tabOwner.tick());
    const first=await a.evaluate(()=>{
      window.first441={guard:guard441,bar:document.querySelector('[data-pcp=minbar]'),wake:document.querySelector('[data-pcp=wake-status]')};
      return listeners441.length;
    });
    await a.addScriptTag({content:tail});
    const observed=await a.evaluate(()=>({
      kept:guard441===first441.guard&&first441.bar.isConnected&&first441.wake.isConnected,
      waiting:document.documentElement.hasAttribute('data-pcp-waiting'),
      listeners:listeners441.length,rows:['minbar','perfline','health220','wake-status'].map(k=>document.querySelectorAll('[data-pcp='+k+']').length)
    }));
    console.log(engine,{clicks,stopped,first,observed,errors});
    if(before)return;
    assert.deepEqual(observed,{kept:true,waiting:false,listeners:first,rows:[1,1,1,1]});
    await a.addScriptTag({content:user});
    assert(await a.evaluate(()=>!window.__PCP_USERSCRIPT_3015_STABLE__&&guard441===first441.guard),'extension first');
    const c=await boot(context);
    assert.equal(await fire(c),0);
    await hide(a,true);
    await c.waitForFunction(()=>guard441.tabOwner.tick());
    assert.equal(await fire(c),1);
    await c.evaluate(()=>{
      window.oldAction441=guard441.autoTake('reset',10000);
      save441.trainer.id++;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await c.waitForFunction(()=>__pcpDiagnostics20().session.lastStop==='训练家已切换');
    assert(await c.evaluate(()=>!!oldAction441&&!guard441.control20.valid(oldAction441)),'trainer change revoked the lease');
    await settled(c);
    assert(await c.evaluate(()=>{
      const lease=guard441.autoTake('reset',10000);
      document.querySelector('[data-pcp=afk]').click();
      return !!lease&&__pcpAFK()&&!guard441.control20.valid(lease);
    }),'lock-only mode cancelled the operation');
    assert.equal(await probe(a),false);
    await hide(a,false);
    assert.equal(await probe(a),false);
    await c.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await a.waitForFunction(()=>guard441.tabOwner.tick());
    assert.equal(await probe(c),false);
    await c.waitForFunction(()=>guard441.saveReady());
    await c.close();
    await settled(a);
    await a.evaluate(()=>browser.runtime.id='');
    await a.addScriptTag({content:user});
    await a.waitForFunction(()=>guard441!==first441.guard&&guard441.tabOwner.tick());
    assert(await a.evaluate(()=>!first441.bar.isConnected),'stale extension can be replaced');
    await a.evaluate(()=>{
      window.user441=guard441;
      // Simulate a second extension world that cannot see the userscript globals.
      browser.runtime.id='fresh-extension';
      delete window.__pcpDiagnostics20;
      window.pings441=[];
      browser.runtime.onMessage.addListener=f=>pings441.push(f);
    });
    for(let i=0;i<2;i++)await a.addScriptTag({content:tail});
    const checked=await a.evaluate(()=>{
      let replies=0;
      for(const handler of pings441)handler({pcp:'ping'},null,r=>{if(r.v==='1'&&r.inst===document.documentElement.dataset.pcpInst)replies++});
      return [guard441===user441,pings441.length,replies,document.querySelectorAll('[data-pcp=minbar]').length];
    });
    assert.deepEqual(checked,[true,1,1,1],'script first / extension checks do not reinject');
    await settled(a);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'both load orders, stale instance, pause, debit, hide, handoff, pagehide, trainer and AFK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack,errors.slice(0,2));process.exitCode=1});
