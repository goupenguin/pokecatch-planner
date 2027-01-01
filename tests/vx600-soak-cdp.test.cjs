'use strict';
// Real Chromium, synthetic saves only. Each fastForward coalesces overdue timers
// (one wake per quarter hour). This measures retention, not 72h of wall-clock CPU.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require(process.env.PCP_PLAYWRIGHT || require.resolve('playwright', {
  paths:[__dirname, path.join(os.homedir(),'Documents/MI3-Pack-Trial'),
    path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node')]
}));
const root = path.resolve(__dirname,'../chrome');
const manifest = require('../chrome/manifest.json');
const origin = 'https://pokecatch-online.app';
const start = Date.parse('2026-12-26T16:00:01+08:00'), step = 900000;
const checkpoints = [24,96,144,288]; // cycle 24 is hour 6, not hour 24
// Optional fault injection for a stale extension marker. Normal duplicate
// injection exercises the live owner's veto without altering any DOM markers.
const forceReplace = process.argv.includes('--stale-replacement');
const gameHTML = '<!doctype html><style>.screen:not(.active){display:none}</style><main id="app">' +
  '<section id="screen-adventure" class="screen active"><div id="battle-log"></div><div id="death-counter"></div></section>' +
  '<section id="screen-team" class="screen"><div id="team-list"></div></section>' +
  '<section id="screen-map" class="screen"></section><nav id="bottom-nav"></nav></main>' +
  '<div id="modal-root"></div><div id="evt-pick"></div>';

global.self = global;
require('../chrome/core.js');
const mons = Array.from({length:480},(_,i)=>({
  uid:i+1,id:i+1,level:45+i%55,rank:i%6,shiny:i%3===0,xp:100+i
}));
const save = {
  trainer:{id:600,since:12345},updatedAt:start,mons,team:[1,2,3,4,5,6],money:123400,
  adv:{chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  dex:Object.fromEntries(mons.map(m=>[m.id,{caught:1,shiny:+m.shiny}])),
  under:{day:PCP.ugDate(start),slots:[],sent:2,extra:0,best:200,next:['flooded','dark']},
  items:{'rare-candy':20,'poke-ball':500}
};
const snap = {...PCP.slim(save),readAt:start};
assert.equal(snap.mons.length,480);

async function offline(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  if (url.pathname === '/') return route.fulfill({contentType:'text/html',body:gameHTML});
  if (!/^\/(?:data\/|fonts\/)?[\w.-]+\.(js|html|css|json|png|woff2)$/.test(url.pathname)) return route.abort();
  const file = path.join(root,url.pathname);
  if (!fs.existsSync(file)) return route.abort();
  if (url.pathname === '/save-worker.js') {
    // Playwright's page clock does not extend into the real dedicated worker.
    const clock = 'let soakTime='+start+';Date.now=()=>soakTime;addEventListener("message",e=>{' +
      'if(e.data.type==="save")soakTime=JSON.parse(e.data.raw).updatedAt});\n';
    return route.fulfill({contentType:'application/javascript',body:'if(typeof importScripts==="function"){'+clock+'}\n'+fs.readFileSync(file,'utf8')});
  }
  return route.fulfill({path:file});
}

function init({fixture,version,game}) {
  const event = ()=>{
    const listeners = new Set();
    return {addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f),count:()=>listeners.size};
  };
  window.fixture = fixture;
  window.cycles600 = {days:0,switches:0,restores:0,screens:0,wakes:0,ticks:0};
  window.nextDay600 = time=>{
    const day=PCP.ugDate(time);
    if (fixture.under.day!==day) cycles600.days++;
    fixture.under.day=day;
  };
  window.browser = {
    runtime:{id:'offline600',getURL:f=>new URL('/'+f,location.origin).href,getManifest:()=>({version}),
      onMessage:event(),onConnect:event(),sendMessage:async()=>({})},
    storage:{local:{get:async k=>!game&&(k==null||k==='pcpSnap')?{pcpSnap:structuredClone(fixture)}:{},
      set:async()=>{},remove:async()=>{}},onChanged:event()}
  };
  if (game) {
    const read = Storage.prototype.getItem;
    window.raw600 = JSON.stringify(fixture);
    Storage.prototype.getItem = function(key) {
      return key==='gachamon-save-v1'?window.raw600:read.call(this,key);
    };
  }
  if (!PerformanceObserver.supportedEntryTypes.includes('longtask')) throw Error('Long Tasks API unavailable');
  window.tasks600 = {count:0,max:0};
  new PerformanceObserver(list=>{
    for (const entry of list.getEntries()) {
      tasks600.count++;
      tasks600.max = Math.max(tasks600.max,entry.duration);
    }
  }).observe({type:'longtask',buffered:true});
}

async function inject(page,files) {
  for (const file of files) {
    const script = await page.addScriptTag({url:origin+'/'+file});
    await script.evaluate(el=>el.remove());
    await script.dispose();
  }
}

async function roots(cdp,owned) {
  let total = 0;
  for (const expression of ['window','document','visualViewport','screen.orientation']) {
    const {result} = await cdp.send('Runtime.evaluate',{expression,objectGroup:'roots600'});
    const {listeners} = await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
    total += listeners.filter(row=>owned.has(row.scriptId)).length;
  }
  await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'roots600'});
  return total;
}

async function measure(page,cdp,name,cycle) {
  // Sweep detached Blink/Oilpan subtrees after the V8 collection drops wrappers.
  await cdp.send('HeapProfiler.collectGarbage');
  await new Promise(r=>setTimeout(r,20));
  await cdp.send('HeapProfiler.collectGarbage');
  const {metrics} = await cdp.send('Performance.getMetrics');
  const row = {};
  for (const key of ['JSHeapUsedSize','Nodes','JSEventListeners','TaskDuration']) {
    row[key] = metrics.find(m=>m.name===key)?.value;
    assert.ok(row[key]>0,key);
  }
  const {tasks,swallowed,early} = await page.evaluate(()=>({
    tasks:tasks600,swallowed:PCPD.exportBundle().swallowed,early:window.__pcpGameErrors588||[]
  }));
  console.log(name,cycle?'cycle='+cycle+' hour='+cycle/4:'teardown',JSON.stringify({...row,longTasks:tasks.count,maxMs:tasks.max}));
  assert.deepEqual(swallowed,[],name+' swallowed '+JSON.stringify(swallowed.slice(0,3)));
  assert.deepEqual(early,[]);
  assert.ok(tasks.max<1000,name+' task blocked for '+tasks.max+'ms');
  row.longTasks=tasks.count;
  return row;
}

async function panelCycle(page,i) {
  const tab = i%4===0 && i%48<=40 && i%48!==0;
  const target = await page.evaluate(({i,tab})=>{
    if (i%60===0) fixture.seed.id++;
    fixture.readAt = fixture.savedAt435 = Date.now();
    nextDay600(Date.now());
    if (i%12===0) fixture.money++;
    PCP_APP.setSnap(structuredClone(fixture),'live572');
    if (i>1 && i%60===1) {
      const stored=JSON.parse(localStorage.getItem('pcp-snap'));
      if (PCP.ugOwner(stored)!==PCP.ugOwner(fixture)) throw Error('stale snapshot '+i);
      cycles600.switches++;
    }
    cycles600.ticks++;
    if (i%14===0) {
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      if (!pcpAppBus588.paused || pcpPageTimer) throw Error('suspend');
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      if (pcpAppBus588.paused) throw Error('restore');
      cycles600.restores++;
    }
    if (tab) {
      const target = document.querySelector('#main').dataset.page==='home'?'rem':'home';
      document.querySelector('#tabs .main-tabs [data-t='+target+']').click();
      return target;
    }
  },{i,tab});
  await page.clock.fastForward(50);
  if (tab) assert.equal(await page.evaluate(()=>document.querySelector('#main').dataset.page),target,'tab '+i);
  return Number(tab);
}

async function gameCycle(page,i) {
  const previous = await page.evaluate(({i,time})=>{
    if (i<=240 && (i%24===4 || i%24===12)) {
      const team = i%24===4;
      document.querySelector('#screen-team').classList.toggle('active',team);
      document.querySelector('#screen-adventure').classList.toggle('active',!team);
      if (!pcpDomCache588.qs588(team?'#screen-team.active':'#screen-adventure.active')) throw Error('stale screen');
      cycles600.screens++;
    }
    fixture.updatedAt=time;
    fixture.money++;
    fixture.mons[0].xp++;
    nextDay600(time);
    window.raw600=JSON.stringify(fixture);
    return __pcpDiagnostics20().applied;
  },{i,time:start+i*step});
  // A long sleep expires the action lease. Web Locks grants on the browser
  // thread, and the page must run the new zero-delay confirmation before the
  // watch may read. A clock frozen at the jump would suppress that task.
  // Keep the same quarter hour and exactly one watch opportunity per cycle.
  const settle=50;
  await page.clock.fastForward(step-settle);
  let left=settle;
  while(left>0){
    await page.clock.runFor(5);
    left-=5;
    if(await page.evaluate(previous=>__pcpDiagnostics20().requested>previous,previous))break;
  }
  if(left)await page.clock.fastForward(left);
  await page.evaluate(async previous=>{
    const done=()=>{
      const d=__pcpDiagnostics20();
      return d.applied>previous && d.applied===d.requested && !d.busy;
    };
    if (!done()) {
      const d=__pcpDiagnostics20();
      if (!d.busy) throw Error('save stalled '+JSON.stringify({cycle:cycles600.ticks+1,...d}));
      await new Promise(resolve=>{
        function ready(){if(done()){removeEventListener('pcp-save-ready',ready);resolve()}}
        addEventListener('pcp-save-ready',ready);
      });
    }
    const d=__pcpDiagnostics20();
    if (d.fallback||d.readError||d.recoveries) throw Error('save worker failed '+JSON.stringify([d,PCPD.exportBundle().swallowed]));
    cycles600.ticks++;
  },previous);
  if (i%12===5) {
    assert.ok(await page.evaluate(()=>__pcpDeepIdle583()),'idle '+i);
    await page.keyboard.press('Shift');
    await page.keyboard.press('Control');
    assert.ok(await page.evaluate(()=>{cycles600.wakes++;return !__pcpDeepIdle583()}),'wake '+i);
  }
}

async function installGame(page,scripts) {
  await inject(page,scripts);
  // Wait for the real worker's startup acknowledgement before advancing past
  // the 2.6s save watchdog. No simulated success and no real-time sleeps.
  await page.evaluate(async()=>{
    if (__pcpDiagnostics20().busy) await new Promise(r=>addEventListener('pcp-save-ready',()=>r(),{once:true}));
    if (!__pcpDiagnostics20().applied||!window.__pcpHealth220) throw Error('game not ready');
  });
}

async function soak(browser,name) {
  const game = name==='game', errors=[];
  const page = await browser.newPage({timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.context().route('**/*',offline);
  await page.clock.install({time:start-10000});
  // The home screen is painted on a scheduled frame. Give the panel a
  // short virtual warm-up, ending at the same time as the game fixture.
  const startupMs=game?0:5000;
  await page.clock.pauseAt(start-startupMs);
  await page.addInitScript(init,{fixture:game?save:snap,version:manifest.version,game});
  await page.goto(origin+(game?'/':'/planner.html'));
  const scripts=manifest.content_scripts[0].js.slice(0,manifest.content_scripts[0].js.indexOf('hud-health.js')+1);
  if (game) {
    await installGame(page,scripts);
  } else {
    // Local JSON and IndexedDB complete on the browser's own scheduler.
    // Pump actual UI frames while waiting, then line up the first cycle.
    const home=page.locator('#main[data-page=home] .home105');
    let remaining=startupMs;
    while(remaining>0&&!await home.count()){
      await page.clock.runFor(50);remaining-=50;
      if(!await home.count())await page.waitForTimeout(25);
    }
    if(remaining)await page.clock.fastForward(remaining);
    assert.ok(await home.count(),'home screen did not finish loading');
    assert.equal(await page.evaluate(()=>Date.now()),start);
  }
  let tabs=0, injections=0;
  const rows=[];
  for (let i=1;i<=288;i++) {
    if (game) {
      if ([49,121,217].includes(i)) {
        await page.evaluate(replace=>{
          window.oldSignal=pcpGameLifecycle588.options.signal;
          if (replace) document.documentElement.dataset.pcpInst='stale';
        },forceReplace);
        await installGame(page,['game.js','hud-health.js']);
        await page.evaluate(replace=>{
          const current=pcpGameLifecycle588.options.signal;
          if (current.aborted || oldSignal.aborted!==replace || (oldSignal!==current)!==replace) throw Error('injection owner');
          delete window.oldSignal;
        },forceReplace);
        injections++;
      }
      await gameCycle(page,i);
    } else {
      await page.clock.fastForward(step-50);
      tabs+=await panelCycle(page,i);
    }
    if (checkpoints.includes(i)) {
      assert.equal(await page.evaluate(()=>Date.now()),start+i*step);
      rows.push(await measure(page,cdp,name,i));
      assert.deepEqual(errors,[]);
    }
  }
  assert.equal(game?injections:tabs,game?3:60);
  assert.deepEqual(await page.evaluate(()=>cycles600),game?
    {days:3,switches:0,restores:0,screens:20,wakes:24,ticks:288}:
    {days:3,switches:4,restores:20,screens:0,wakes:0,ticks:288});
  // Enable Debugger only after the steady-state samples. Count the actual
  // global registrations of the modules under test separately from DOM controls.
  const owned = new Set();
  cdp.on('Debugger.scriptParsed',e=>{
    if ((game?/\/(game|hud-health)\.js$/:/\/app\.js$/).test(e.url)) owned.add(e.scriptId);
  });
  await cdp.send('Debugger.enable');
  const before = await roots(cdp,owned);
  await page.evaluate(game=>{
    const signal=game&&pcpGameLifecycle588.options.signal;
    dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
    if (game) {
      if (!signal.aborted||window.pcpGameLifecycle588||window.__pcpHealth220||window.pcpDomCache588||
          browser.runtime.onMessage.count()||browser.runtime.onConnect.count()||browser.storage.onChanged.count()) throw Error('game teardown');
    } else if (!pcpAppBus588.paused||pcpPageTimer) throw Error('panel teardown');
  },game);
  const after = await roots(cdp,owned);
  console.log(name,'global listeners',before,'→',after);
  await cdp.send('Debugger.disable');
  const end = await measure(page,cdp,name,0);
  assert.deepEqual(errors,[]);
  await page.close();
  assert.ok(before>0,name+' no global listeners found');
  assert.equal(after,0,name+' leaked global listeners');
  const [warm,h24,,h72]=rows;
  for (const row of rows.slice(1)) {
    assert.equal(row.JSEventListeners,warm.JSEventListeners,name+' listener drift');
    // HUD counters and variable text wrap change the live tree slightly.
    assert.ok(row.Nodes<=warm.Nodes+32,name+' node growth');
    assert.ok(row.JSHeapUsedSize-warm.JSHeapUsedSize<12*1024*1024,name+' heap growth since warmup');
  }
  assert.ok(h72.JSHeapUsedSize-h24.JSHeapUsedSize<12*1024*1024,name+' heap growth since hour 24');
  assert.ok(h72.longTasks-warm.longTasks<=8,name+' repeated long tasks');
  assert.ok(end.JSEventListeners<rows.at(-1).JSEventListeners,name+' listener cleanup');
}

async function main() {
  const t=Date.now();
  const browser=await chromium.launch({headless:true});
  const timeout=setTimeout(()=>{console.error('VX600 soak timeout');browser.close()},30000);
  try {
    await soak(browser,'panel');
    await soak(browser,'game');
  } finally {clearTimeout(timeout);await browser.close()}
  console.log('PASS VX600 72h CDP soak '+(Date.now()-t)+'ms');
}
main().catch(e=>{console.error(e);process.exitCode=1});
