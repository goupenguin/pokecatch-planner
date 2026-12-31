'use strict';
// Offline multi-tab browser test for AWAY783 (Chromium & Firefox).
// Synthetic saves only, all network blocked, zero writes to gachamon-save-v1.
// Supports --report to print baseline vs fixed metrics without failing early.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const ROOT=path.resolve(__dirname,'..');
const engine=process.env.ENGINE407||'chromium';
const reportOnly=process.argv.includes('--report');
const files=require(path.join(ROOT,'chrome','manifest.json')).content_scripts[0].js;
const readChrome=f=>fs.readFileSync(path.join(ROOT,'chrome',f),'utf8');

function makeSynthZoneSave(now){
  const c=vm.createContext({Date,Math,Number,String,Array,Object,Set,Map,JSON,Intl,RegExp,Error,console,structuredClone,
    performance,setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:()=>{},
    importScripts:(...fs)=>{for(const f of fs)vm.runInContext(readChrome(f),c)},
    location:{hostname:'pokecatch-online.app'}});
  c.self=c.globalThis=c;
  const {Game:G,Adventure:B,LegendZones:L}=vm.runInContext(readChrome('giant-engine.js')+'\ngiantEngine;',c);
  const x=G.freshState();
  x.trainer={id:77,since:88};x.lastTick=now;
  G.sandbox(x,()=>{
    B.ensure();x.adv.unlocked=101;x.adv.chapter=83;
    x.mons=[248,461,430,94,609,635].map((id,k)=>({...G.makeMon(id,100),uid:'m'+k,rank:5}));
    x.team=x.mons.map(m=>m.uid);x.legTries={150:80};x.items={...x.items,coin:120};
    x.casino={n:{push:{coins:8,paid:80,won:15}}};
    const orig=L.state;try{L.state=()=>'open';B.startZone(150,0)}finally{L.state=orig}
    x.adv.speed=4;
  });
  return x;
}

const scripts=files.map(f=>f==='game.js'
  ?readChrome(f)
    .replace('function refreshOwner(){',
      'window.away783={tabOwner,autoTake,autoFree,control20,conflict103,watchTick,runReady200,offerSave,getSeq:()=>saveSequence,getApplied:()=>saveApplied,saveReady:()=>!saveBusy&&!savePending&&saveApplied===saveSequence,getBoss201:()=>!!document.querySelector("[data-pcp=boss-live]")};function refreshOwner(){')
    .replace('  let run685=null;',
      '  let run685=null;window.away783.setRun685=j=>{run685=j;return resume685(j)};window.away783.getRun685=()=>run685;')
    .replace('function stopFarm(){',
      'window.away783.farmReady=()=>!!farmValue&&!farmStarting&&!farmPending&&!farmNext&&!farmFallback;function stopFarm(){')
    .replace('function runReady200(){',
      'function runReady200(){window.__pcp783.runReady++;')
    .replace("createPCPWorker('away306.js').then(w=>{",
      "(window.__pcp783.awayPreview++,createPCPWorker('away306.js')).then(w=>{")
  :readChrome(f)).join('\n;\n');

assert(scripts.includes('window.away783='));

const url='https://away783.invalid/';
const fixture='<!doctype html><meta charset="utf-8">'+
  '<div id="screen-adventure" class="active"></div><div id="modal-root"></div>'+
  '<button id="native783">Action</button>'+
  '<div class="title-fx"><div class="ti-menu"><button class="ti-go primary">继续</button></div></div>'+
  '<main id="screen-casino" class="screen" data-tab="push"><div id="cs-root"><div class="cs-tabs"></div>'+
  '<div id="cs-sum"><b>120</b></div><div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button>'+
  '<button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div></div></main>';

const errors=[];
async function boot(context,noLocks=false){
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.goto(url);
  const initSave=makeSynthZoneSave(Date.now());
  await page.evaluate(({noLocks,initSave})=>{
    if(noLocks)Object.defineProperty(navigator,'locks',{value:undefined});
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>!!window.hidden783});
    document.hasFocus=()=>true;
    const listeners=[],store={};
    window.browser={runtime:{id:'offline-extension',getURL:f=>location.origin+'/'+f,getManifest:()=>({version:'6.5.83'}),
      sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener(f){listeners.push(f)}},local:{
        get:async keys=>Object.fromEntries([].concat(keys).map(k=>[k,store[k]])),
        set:async values=>{Object.assign(store,values);for(const f of listeners)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},
        remove:async()=>{}
      }}};
    window.__pcp783={writes:0,rawReads:0,runReady:0,awayPreview:0,fires:0,coins:0,titleClicks:0};
    const origSet=Storage.prototype.setItem,origGet=Storage.prototype.getItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1'&&!window.__allowTestSave783){
        window.__pcp783.writes++;
        throw Error('planner must never write gachamon-save-v1');
      }
      return origSet.call(this,k,v);
    };
    Storage.prototype.getItem=function(k){
      if(k==='gachamon-save-v1')window.__pcp783.rawReads++;
      return origGet.call(this,k);
    };
    document.querySelector('#native783').onclick=()=>window.__pcp783.fires++;
    document.querySelector('.cs-ulaunch').onclick=()=>window.__pcp783.coins++;
    document.querySelector('.ti-go').onclick=()=>{document.body.classList.remove('titled');window.__pcp783.titleClicks++};
    const state=initSave;
    if(!origGet.call(localStorage,'gachamon-save-v1')){
      window.__allowTestSave783=true;
      origSet.call(localStorage,'gachamon-save-v1',JSON.stringify(state));
      window.__allowTestSave783=false;
    }
    window.writeSynthSave783=patch=>{
      const cur=JSON.parse(origGet.call(localStorage,'gachamon-save-v1'));
      const next={...cur,...patch,stats:{...cur.stats,...(patch.stats||{})},adv:{...cur.adv,...(patch.adv||{})}};
      window.__allowTestSave783=true;
      origSet.call(localStorage,'gachamon-save-v1',JSON.stringify(next));
      window.__allowTestSave783=false;
      return next;
    };
    // Expose known official bundle script tag for known677() without any network fetch.
    const sc=document.createElement('script');
    sc.type='text/plain';
    sc.src='https://pokecatch-online.app/bundle/app.a1d85fb417.js';
    document.head.append(sc);
  },{noLocks,initSave});
  await page.addScriptTag({content:scripts});
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  await page.waitForFunction(()=>away783.saveReady()&&away783.farmReady());
  return page;
}

const hide=(p,on)=>p.evaluate(on=>{window.hidden783=on;document.dispatchEvent(new Event('visibilitychange'))},on);
const fire=p=>p.evaluate(()=>{
  const l=away783.autoTake('arcade',2000);
  if(l&&away783.control20.valid(l))document.querySelector('#native783').click();
  if(l)away783.autoFree('arcade',l);
  return window.__pcp783.fires;
});

async function runMultiTabAndRecompute(context){
  const a=await boot(context,false);
  await a.waitForFunction(()=>away783.tabOwner.tick());
  const b=await boot(context,true);
  // Wait for initial settle on both tabs
  await b.waitForTimeout(200);
  // Reset counters on Tab B (non-owner)
  const beforeB=await b.evaluate(()=>{
    window.__pcp783.rawReads=0;window.__pcp783.runReady=0;window.__pcp783.awayPreview=0;
    return {seq:away783.getSeq(),blocked:away783.tabOwner.blocked};
  });
  assert.equal(beforeB.blocked,true,'Tab B should be blocked while Tab A owns');
  // Tab A writes 8 sequential battle updates while Tab B ticks 8 times
  for(let i=1;i<=8;i++){
    await a.evaluate(i=>{
      writeSynthSave783({lastTick:Date.now()+i*1000,stats:{battles:9+i},wildN:100+i});
    },i);
    await b.evaluate(()=>away783.watchTick());
    await b.waitForTimeout(30);
  }
  await b.waitForTimeout(150);
  const nonOwnerB=await b.evaluate(base=>({
    saveParses:away783.getSeq()-base.seq,
    rawReads:window.__pcp783.rawReads,
    runReady:window.__pcp783.runReady,
    awayPreview:window.__pcp783.awayPreview,
    fires:window.__pcp783.fires,
    writes:window.__pcp783.writes
  }),beforeB);

  // Start push425 on Tab A, then trigger ownership theft via cross-tab storage event on pcp.actions.1
  await a.evaluate(()=>document.querySelector('#screen-casino').classList.add('active'));
  await a.waitForSelector('[data-go425]',{state:'attached'});
  await a.evaluate(()=>{
    const aim=document.querySelector('[data-aim440]');
    if(aim){aim.value='direct';aim.dispatchEvent(new Event('change'))}
    document.querySelector('[data-all425]')?.click();
    document.querySelector('[data-go425]').click();
  });
  await a.waitForTimeout(60);
  // Tab B overwrites pcp.actions.1 (fires real storage event in Tab A!)
  await b.evaluate(()=>{
    localStorage.setItem('pcp.actions.1',JSON.stringify({id:'peer-steal',end:Date.now()+12000}));
  });
  await a.waitForTimeout(150);
  const pushAfterSteal=await a.evaluate(()=>({
    blocked:away783.tabOwner.blocked,
    coins:window.__pcp783.coins,
    note:document.querySelector('[data-note425]')?.textContent||'',
    lastStop:away783.control20.state().lastStop
  }));
  // Stop casino helper & leave casino screen before testing AWAY692 resume685
  await a.evaluate(()=>{
    document.querySelector('[data-stop425]')?.click();
    document.querySelector('#screen-casino')?.classList.remove('active');
  });
  await a.waitForTimeout(80);
  // Restore clean lease via hide/show handoff
  await hide(b,true);
  await b.evaluate(()=>localStorage.removeItem('pcp.actions.1'));
  await a.waitForFunction(()=>away783.tabOwner.tick());
  await hide(b,false);

  // Cross-device conflict modal while Tab A is active -> watchTick & bossLive201 must do 0 wasted parses/previews
  await a.evaluate(()=>{
    const root=document.querySelector('#modal-root');
    root.innerHTML='<div class="modal dexcard-modal cl-modal"><div class="cl-saves"></div><button>Keep</button></div>';
    root.classList.add('open');
  });
  await a.waitForFunction(()=>away783.conflict103());
  const beforeConflictA=await a.evaluate(()=>{
    window.__pcp783.rawReads=0;window.__pcp783.awayPreview=0;
    return {seq:away783.getSeq()};
  });
  for(let i=1;i<=5;i++){
    await a.evaluate(i=>{
      writeSynthSave783({lastTick:Date.now()+20000+i*1000,stats:{battles:20+i}});
      away783.watchTick();
    },i);
  }
  await a.waitForTimeout(100);
  const conflictA=await a.evaluate(base=>({
    saveParses:away783.getSeq()-base.seq,
    rawReads:window.__pcp783.rawReads,
    awayPreview:window.__pcp783.awayPreview,
    bossMounted:away783.getBoss201(),
    fireAttempt:(()=>{const l=away783.autoTake('arcade',2000);return !!l})(),
    writes:window.__pcp783.writes
  }),beforeConflictA);
  // Close conflict modal -> Tab A recovers cleanly
  await a.evaluate(()=>{
    const root=document.querySelector('#modal-root');
    root.classList.remove('open');root.replaceChildren();
  });
  await a.waitForFunction(()=>!away783.conflict103()&&away783.saveReady());

  // Background offline -> reconnect with Tab B handoff
  await hide(a,true);
  await context.setOffline(true);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>!navigator.onLine)));
  await b.waitForFunction(()=>away783.tabOwner.tick());
  const offlineClicks=await Promise.all([fire(a),fire(b)]);
  await context.setOffline(false);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>navigator.onLine&&away783.saveReady())));
  await hide(a,false);
  const reconnectClicks=await Promise.all([fire(a),fire(b)]);

  // Verify AWAY692 resume685 in real browser DOM under cross-device conflict & same-tab cloud save & multi-tab steal
  await hide(b,true);
  await a.waitForFunction(()=>away783.tabOwner.tick());
  async function runResumeCase(kind){
    await a.evaluate(()=>{
      document.body.classList.add('titled');
      window.__pcp783.titleClicks=0;
      const root=document.querySelector('#modal-root');
      root.classList.remove('open');root.replaceChildren();
    });
    const baseTick=await a.evaluate(()=>{
      const now=Date.now();
      writeSynthSave783({lastTick:now});
      return now;
    });
    const started=await a.evaluate(tick=>{
      const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
      const owner=PCP.inputHash(JSON.stringify([s.trainer?.id,s.trainer?.since,s.link?.side]));
      const team=PCP.inputHash(JSON.stringify([s.team,s.road,s.eventTeams?.['zone:'+s.adv.zone.id],s.autoSwitch,s.adv.speed]));
      const job={owner,team,zone:150,id:150,shiny:false,name:'超梦',mode:'5',once:true,previous:0,
        at:tick+100,min:tick,until:tick+600000,round:1,rows:[]};
      window.__resumePromise783=away783.setRun685(job);
      return true;
    },baseTick);
    assert(started);
    await a.waitForSelector('[data-pcp=away-auto]');
    await a.waitForFunction(()=>/秒后返回|已停止|未找到/.test(document.querySelector('[data-pcp=away-auto]')?.innerText||''));
    const beforeTrigger=await a.evaluate(()=>document.querySelector('[data-pcp=away-auto]')?.innerText||'');
    if(!/秒后返回/.test(beforeTrigger))throw Error('resume685 did not enter countdown: '+beforeTrigger);
    if(kind==='conflict'){
      await a.evaluate(()=>{
        const root=document.querySelector('#modal-root');
        root.innerHTML='<div class="modal dexcard-modal cl-modal"><div class="cl-saves"></div></div>';
        root.classList.add('open');
      });
    }else if(kind==='sameTabSave'){
      await a.evaluate(tick=>{
        writeSynthSave783({lastTick:tick+5000,stats:{battles:99}});
        window.dispatchEvent(new CustomEvent('pcp-save-ready'));
      },baseTick);
    }else if(kind==='ownerSteal'){
      await b.evaluate(()=>localStorage.setItem('pcp.actions.1',JSON.stringify({id:'tab-b-steal',end:Date.now()+12000})));
    }
    await a.waitForTimeout(250);
    const out=await a.evaluate(()=>({
      stillRunning:!!away783.getRun685(),
      titleClicks:window.__pcp783.titleClicks,
      text:document.querySelector('[data-pcp=away-auto]')?.innerText||'',
      button:document.querySelector('[data-pcp=away-toggle]')?.textContent||''
    }));
    // Clean up
    await b.evaluate(()=>localStorage.removeItem('pcp.actions.1'));
    await a.evaluate(()=>{
      const root=document.querySelector('#modal-root');root.classList.remove('open');root.replaceChildren();
      document.querySelector('[data-pcp=away-end]')?.click();
      document.querySelector('[data-pcp=away-auto]')?.remove();
      document.body.classList.remove('titled');
    });
    await a.waitForFunction(()=>away783.tabOwner.tick());
    return out;
  }
  const resumeUi={
    conflict:await runResumeCase('conflict'),
    sameTabSave:await runResumeCase('sameTabSave'),
    ownerSteal:await runResumeCase('ownerSteal')
  };

  const writesTotal=await Promise.all([a,b].map(p=>p.evaluate(()=>window.__pcp783.writes)));
  await Promise.all([a,b].map(p=>p.goto('about:blank')));
  await Promise.all([a,b].map(p=>p.close()));
  return {nonOwnerB,pushAfterSteal,conflictA,offlineClicks,reconnectClicks,resumeUi,writesTotal};
}

(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const context=await browser.newContext({serviceWorkers:'block'});
    await context.route('**/*',r=>{
      const u=r.request().url(),f=u.slice(url.length);
      if(u===url)return r.fulfill({contentType:'text/html',body:fixture});
      if(u.startsWith(url)&&/^(?:data\/)?[\w.-]+\.(js|css|json)$/.test(f)&&fs.existsSync(path.join(ROOT,'chrome',f)))
        return r.fulfill({path:path.join(ROOT,'chrome',f)});
      return r.abort();
    });
    const result=await runMultiTabAndRecompute(context);
    console.log('AWAY783_UI',engine,JSON.stringify(result));
    if(reportOnly)return;
    assert.deepEqual(errors,[],'page errors: '+errors.join('; '));
    assert.deepEqual(result.writesTotal,[0,0],'planner wrote gachamon-save-v1');
    assert.equal(result.nonOwnerB.saveParses,0,'non-owner tab ran wasted save-worker parses');
    assert.equal(result.nonOwnerB.rawReads,0,'non-owner tab read rawSave');
    assert.equal(result.nonOwnerB.runReady,0,'non-owner tab ran runReady200');
    assert.equal(result.nonOwnerB.awayPreview,0,'non-owner tab spawned away306.js preview');
    assert.equal(result.nonOwnerB.fires,0,'non-owner tab clicked native button');
    assert.equal(result.pushAfterSteal.blocked,true,'Tab A did not lose ownership on storage steal');
    assert.equal(result.pushAfterSteal.coins,0,'push425 launched coin after ownership steal');
    assert.equal(result.conflictA.saveParses,0,'conflict tab ran wasted save-worker parses');
    assert.equal(result.conflictA.rawReads,0,'conflict tab read rawSave');
    assert.equal(result.conflictA.awayPreview,0,'conflict tab spawned away306.js preview');
    assert.equal(result.conflictA.bossMounted,false,'boss-live mounted during conflict');
    assert.equal(result.conflictA.fireAttempt,false,'autoTake succeeded during conflict');
    assert.deepEqual(result.offlineClicks,[0,0],'offline click occurred');
    assert.deepEqual(result.reconnectClicks,[0,1],'reconnect allowed duplicate or missing click');
    for(const [k,r] of Object.entries(result.resumeUi)){
      assert.equal(r.stillRunning,false,'resume685 stayed running on '+k+': '+JSON.stringify(r));
      assert.equal(r.titleClicks,0,'resume685 clicked Continue on '+k);
      assert.equal(r.button,'关闭','resume685 stayed resumable on '+k);
    }
    console.log('PASS AWAY783 UI',engine);
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e,errors.slice(0,3));process.exitCode=1});
