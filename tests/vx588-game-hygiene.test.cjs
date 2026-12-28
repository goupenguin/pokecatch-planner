'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../chrome');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const game=read('game.js'),hud=read('hud-health.js');
function chromium(){
  const runtime=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
  const pw=require(process.env.PCP_PLAYWRIGHT||require.resolve('playwright',{paths:[__dirname,runtime]}));
  const options={headless:true};
  if(!fs.existsSync(pw.chromium.executablePath())&&process.platform==='win32'){
    const cache=path.join(process.env.LOCALAPPDATA,'ms-playwright');
    const exe=fs.readdirSync(cache).filter(dir=>/^chromium-\d+$/.test(dir)).sort().reverse()
      .map(dir=>path.join(cache,dir,'chrome-win64/chrome.exe')).find(f=>fs.existsSync(f));
    if(exe)options.executablePath=exe;
  }
  return pw.chromium.launch(options);
}
async function main(){
  for(const f of ['game.js','hud-health.js'])execFileSync(process.execPath,['--check',path.join(root,f)]);
  const tags=game.match(/catch\(err\)\{swallow588\('/g).length;
  assert.ok(tags>=40);
  console.log('PASS syntax game.js + hud-health.js, '+tags+' instrumented catches');
  const browser=await chromium();
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><main id="app"></main>'}));
    await page.goto('https://pokecatch-online.app/');
    const scripts=JSON.parse(read('manifest.json')).content_scripts[0].js;
    await page.evaluate(()=>{
      const event=()=>{const fns=new Set();return {addListener:fn=>fns.add(fn),removeListener:fn=>fns.delete(fn),count:()=>fns.size,
        emit:(...args)=>{for(const fn of fns)fn(...args)}}};
      window.browser={
        runtime:{id:'offline-test',getURL:f=>'https://offline.invalid/'+f,getManifest:()=>({version:'5.7.1'}),
          onMessage:event(),onConnect:event(),sendMessage:async()=>({})},
        storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:event()}
      };
    });
    for(const file of scripts.slice(0,scripts.indexOf('game.js')))await page.addScriptTag({content:read(file)});
    // CDP counts the browser's actual listeners, including captures, after the
    // registry claims to be empty. Exclude scripts owned by other modules.
    const cdp=await page.context().newCDPSession(page),ids=new Set();
    cdp.on('Debugger.scriptParsed',e=>{if(/\/vx588-(game|hud)\.js$/.test(e.url))ids.add(e.scriptId)});
    await cdp.send('Debugger.enable');
    async function countListeners(){
      let n=0;
      for(const expression of ['window','document','visualViewport','screen.orientation']){
        const {result}=await cdp.send('Runtime.evaluate',{expression});
        const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
        n+=listeners.filter(row=>ids.has(row.scriptId)).length;
        await cdp.send('Runtime.releaseObject',{objectId:result.objectId});
      }
      return n;
    }
    const instrumented=game.replace('// VX588 end of isolated helpers.',`
      window.test588={swallow588,rawTimer588,rawFrame588,observe588,createPCPWorker,
        sizes:()=>[listeners588,cleanups588,rawTimers588,rawFrames588,timers,frames,observers].map(s=>s.size)};`);
    const wired=instrumented.replace('const pcpFromPanel=',"window.test588.panel=f=>{fr=f;return PCP_TK};const pcpFromPanel=");
    const inject=async()=>{
      await page.addScriptTag({content:wired+'\n//# sourceURL=https://offline.invalid/vx588-game.js'});
      await page.addScriptTag({content:hud+'\n//# sourceURL=https://offline.invalid/vx588-hud.js'});
    };
    await inject();
    assert.deepEqual(errors,[]);
    const goalChanges=()=>page.evaluate(async()=>{
      const snap={seed:{since:123,id:91}},owner=PCP.ugOwner(snap);
      const tower='pcpTowerGoal635-'+owner,proof='pcpQueueProof642_'+owner+'_';
      let updates=0,refreshes=0;
      const goal=()=>updates++;
      const selected=()=>PCInvestView.selected635(snap,44);
      const changes={[tower]:{newValue:{week:44,floor:225}}};
      for(const kind of ['candy','bloc'])changes[proof+kind]={newValue:{day:PCP.ugDate(),kind,plans:[]}};
      const initial=selected();
      PCInvestView.warmGoals642(snap,()=>refreshes++);
      await Promise.resolve();
      addEventListener('pcp-goal635',goal);
      try{
        browser.storage.onChanged.emit(changes,'sync');
        const ignored=selected();
        browser.storage.onChanged.emit(changes,'local');
        browser.storage.onChanged.emit(changes,'local');
        return [initial,ignored,selected(),updates,refreshes,browser.storage.onChanged.count()];
      }finally{removeEventListener('pcp-goal635',goal)}
    });
    const changes=await goalChanges();
    assert.deepEqual(changes.slice(0,5),[null,null,225,1,1]);
    const first=await countListeners();
    assert.ok(first>50,'actual game and HUD listeners installed: '+first);
    await page.evaluate(()=>{
      const {swallow588}=test588;
      const now=Date.now,old=window.PCPD;
      try{
        let t=0;
        Date.now=()=>t;
        delete window.PCPD;
        window.__pcpGameErrors588=[];
        swallow588('early',Error('private'));
        t=29999;swallow588('early',Error('private'));
        if(__pcpGameErrors588.length!==1)throw Error('throttle');
        t++;swallow588('early',null);
        if(__pcpGameErrors588.length!==2)throw Error('throttle expiry');
        for(let i=0;i<100;i++)swallow588('test'+i,Error('private'));
        if(__pcpGameErrors588.length!==32||__pcpGameErrors588[0].tag!=='test68'||
           JSON.stringify(__pcpGameErrors588).includes('private'))throw Error('diagnostic ring');
        let sent=0;
        window.PCPD={swallow(){sent++;throw Error('broken sink')}};
        swallow588('broken',null);swallow588('broken',null);
        if(sent!==1)throw Error('sink throttle');
        const err=Error('example');
        window.PCPD={swallow(tag,e){if(tag==='bridge'&&e===err)sent++}};
        swallow588('bridge',err);swallow588('bridge',err);
        if(sent!==2)throw Error('forwarding');
        delete window.PCPD;
        window.__pcpGameErrors588=Object.freeze([]);
        swallow588('frozen',err);
      }finally{Date.now=now;window.PCPD=old;delete window.__pcpGameErrors588}
    });
    console.log('PASS diagnostics: 30s/tag, 32 entries, absent/throwing sink, frozen buffer');
    await page.evaluate(()=>{
      if(!window.__pcpHealth220)throw Error('HUD not installed');
      window.original588=test588;
      const {onGlobal588}=pcpGameLifecycle588;
      let hits=0;
      const fn=()=>hits++;
      const controller=new AbortController();
      onGlobal588(window,'test588',fn,{capture:true,signal:controller.signal});
      onGlobal588(window,'test588',fn,true);
      onGlobal588(window,'test588',fn,{once:true});
      dispatchEvent(new Event('test588'));
      controller.abort();
      dispatchEvent(new Event('test588'));
      if(hits!==2)throw Error('once/abort/duplicate');
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      if(!window.__pcpHealth220||!window.pcpGameLifecycle588)throw Error('BFCache owner lost');
    });
    await page.addScriptTag({content:read('view140.js')});
    await inject();
    assert.ok(await page.evaluate(()=>original588===test588),'live owner veto');
    await page.evaluate(()=>{
      const store=browser.storage.local,get=store.get;
      const snap={seed:{since:123,id:92}};
      let release;
      window.stale645=0;
      store.get=keys=>new Promise(resolve=>{
        release=()=>resolve({[keys[0]]:{day:PCP.ugDate(),kind:'candy',plans:[]}});
      });
      PCInvestView.warmGoals642(snap,()=>stale645++);
      window.release645=release;store.get=get;
      document.documentElement.dataset.pcpInst='stale';
    });
    await inject();
    assert.ok(await page.evaluate(()=>original588!==test588&&original588.sizes().every(n=>!n)),'stale owner disposed');
    assert.deepEqual(await goalChanges(),changes,'fresh owner, one goal and queue notification per change');
    assert.equal(await page.evaluate(async()=>{release645();await Promise.resolve();return stale645}),0);
    assert.equal(await countListeners(),first,'no double registration on reinjection');
    const reply=await page.evaluate(async()=>{
      const iframe=document.createElement('iframe');
      document.body.append(iframe);
      const source=iframe.contentWindow,tk=test588.panel(iframe);
      const trainer={since:123,id:91},owner=PCP.ugOwner({seed:trainer});
      window.Game={S:{trainer}};
      window.Cloud={friends:{loaded:true,isTest:true,list:[{status:'accepted',uid:'private',pts:15,
        lend:[{u:1,id:25,level:80,rank:3,shiny:true,sb:8}]}]}};
      try{
        const response=new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('no bridge reply')),1000);
          source.addEventListener('message',e=>{
            if(e.data?.pcp==='friends584'){clearTimeout(timer);resolve(e.data.cards)}
          });
        });
        dispatchEvent(new MessageEvent('message',{source,data:{pcp:'request-friends584',tk,owner,requestId:'qa'}}));
        return await response;
      }finally{test588.panel(null);iframe.remove();delete window.Cloud;delete window.Game}
    });
    assert.equal(reply.length,1);
    assert.equal(reply[0].bonus,6);
    assert.equal(reply[0].i,25);
    assert.equal(JSON.stringify(reply).includes('private'),false);
    console.log('PASS request-friends584: anonymous loan reply, friendship bonus');
    const result=await page.evaluate(async()=>{
      let terminated=0,late=0;
      browser.runtime.localWorker403=()=>({terminate(){terminated++}});
      const worker=await test588.createPCPWorker('dummy');
      const obs=test588.observe588(MutationObserver,()=>late++);
      obs.observe(document.body,{childList:true});
      test588.rawTimer588(()=>late++,0);test588.rawFrame588(()=>late++);
      const owner=pcpGameLifecycle588;
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
      owner.teardownGame588();
      worker.terminate();
      document.body.append(document.createElement('i'));
      await new Promise(resolve=>setTimeout(resolve,50));
      return [terminated,late,!!window.__pcpHealth220,!!window.pcpDomCache588,...test588.sizes(),
        browser.runtime.onMessage.count(),browser.runtime.onConnect.count(),browser.storage.onChanged.count()];
    });
    assert.deepEqual(result,[1,0,false,false,0,0,0,0,0,0,0,0,0,0]);
    const left=await countListeners();
    assert.equal(left,0);
    console.log('PASS Chromium game + HUD: '+first+' -> '+left+' global listeners, BFCache, reinjection, worker, timers, observers');
    await cdp.detach();
    // Isolate the selectors from scheduled UI work on the same engine.
    await page.goto('https://pokecatch-online.app/benchmark');
    await page.addScriptTag({content:game.slice(game.indexOf('// VX588:'),game.indexOf('// VX588 end of isolated helpers.'))});
    const stats=await page.evaluate(()=>{
      const {el588,qs588}=window.pcpDomCache588;
      const app=document.getElementById('app');
      app.innerHTML='<nav id="tabs"><button data-screen="adventure"></button></nav><div id="enemy-slot"><span></span></div><section id="screen-map"></section><section id="screen-adventure" class="active"><div id="arena"><div id="battle-log"></div></div></section>'+
        '<section id="screen-team"></section><section id="screen-raid"></section><section id="screen-casino"></section>'+
        '<section id="screen-underground"></section><div id="evt-pick"></div><div id="modal-root"></div>'+
        '<section id="pc-grid">'+ '<div class="pc-cell"></div>'.repeat(480)+'</section><aside data-pcp="minbar"></aside>';
      const minbar='[data-pcp=minbar]',arena='#screen-adventure.active #arena';
      const selectors=[minbar,arena,'#screen-adventure.active','#screen-team.active','#screen-raid.active',
        '#screen-casino.active','#screen-underground.active','#evt-pick.open','#modal-root.open'];
      const check=(a,b)=>{if(a!==b)throw Error('DOM lookup mismatch')};
      const nativeId=document.getElementById.bind(document),nativeQs=document.querySelector.bind(document);
      let idCalls=0,qsCalls=0;
      document.getElementById=id=>{idCalls++;return nativeId(id)};
      document.querySelector=sel=>{qsCalls++;return nativeQs(sel)};
      for(let i=0;i<100;i++){
        check(el588('tabs'),nativeId('tabs'));check(qs588(minbar),nativeQs(minbar));
      }
      delete document.getElementById;delete document.querySelector;
      check(idCalls,1);check(qsCalls,1);
      const screen=nativeId('screen-adventure'),enemy=nativeId('arena'),bar=nativeQs(minbar);
      check(qs588(arena),enemy);app.append(enemy);check(qs588(arena),null);screen.append(enemy);
      bar.dataset.pcp='other';check(qs588(minbar),null);bar.dataset.pcp='minbar';
      const tabs=el588('tabs');tabs.id='old-tabs';check(el588('tabs'),null);tabs.id='tabs';
      const log=el588('battle-log');log.remove();check(el588('battle-log'),null);enemy.append(log.cloneNode());
      check(el588('battle-log'),nativeId('battle-log'));
      for(let i=0;i<5000;i++){
        const sel=selectors[i%selectors.length],node=nativeQs(sel.split('.')[0]);
        if(sel===minbar)node.replaceWith(node.cloneNode(true));
        else if(sel===arena){const a=nativeId('arena');a.replaceWith(a.cloneNode(true))}
        else node.classList.toggle(sel.split('.')[1]);
        for(const s of selectors)check(qs588(s),nativeQs(s));
        check(el588('battle-log'),nativeId('battle-log'));
      }
      screen.classList.add('active');
      const keys=[...selectors,'battle-log','#modal-root.open,#evt-pick.open','#enemy-slot .shiny,#enemy-slot img[src*="/shiny/"]',
        '#tabs [data-screen="adventure"]:not(.locked)','#screen-adventure.active,#screen-map.active'];
      const modal=nativeId('modal-root'),picker=nativeId('evt-pick'),advButton=tabs.querySelector('button');
      const liveCheck=()=>{for(const key of keys.slice(10))check(qs588(key),nativeQs(key))};
      modal.classList.add('open');picker.classList.add('open');
      advButton.classList.add('locked');nativeId('enemy-slot').firstChild.className='shiny';
      nativeId('screen-map').classList.add('active');
      liveCheck();
      app.prepend(modal);app.prepend(nativeId('screen-map'));liveCheck();
      advButton.classList.remove('locked');nativeId('enemy-slot').replaceChildren();
      modal.classList.remove('open');picker.classList.remove('open');
      nativeId('screen-map').classList.remove('active');liveCheck();
      const expected=keys.map((s,i)=>i===9?nativeId(s):nativeQs(s));
      const plain=(s,i)=>i===9?document.getElementById(s):document.querySelector(s);
      const cached=(s,i)=>i===9?el588(s):qs588(s);
      const run=lookup=>{
        const start=performance.now();
        for(let i=0;i<50000;i++){
          const k=i%keys.length;
          check(lookup(keys[k],k),expected[k]);
        }
        return performance.now()-start;
      };
      const before=[],after=[];
      run(plain);run(cached);
      for(let n=0;n<9;n++){
        if(n%2){after.push(run(cached));before.push(run(plain))}
        else{before.push(run(plain));after.push(run(cached))}
      }
      const median=a=>a.sort((x,y)=>x-y)[4];
      return {before:median(before),after:median(after)};
    });
    const {before,after}=stats;
    console.log('PASS 50000/50000 synchronous mutation checks, connected cache hits and replacement');
    console.log('PERF Chromium 50000 mixed DOM lookups, 9-round median: '+before.toFixed(2)+' -> '+after.toFixed(2)+' ms (-'+((1-after/before)*100).toFixed(1)+'%)');
    assert.ok(before>0&&after<=before*0.8,'at least 20% lower lookup time');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
