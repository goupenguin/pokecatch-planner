'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../chrome',file),'utf8');
const game=read('game.js');
const empty=(game.match(/\bcatch\s*(?:\([^)]*\)\s*)?\{\s*\}/g)||[]).length;
assert.ok(empty<=20,'empty catch count: '+empty);
const tags=new Set();
for(const [,arg] of game.replace('function swallow588(tag,err)','').matchAll(/\bswallow588\s*\(\s*([^,)]*?)\s*[,)]/g)){
  assert.match(arg,/^(['"])[a-z][a-z0-9_.:-]{0,47}\1$/i,'static diagnostic tag');
  tags.add(arg.slice(1,-1));
}
assert.ok(tags.size>0);
console.log('PASS game.js: '+empty+' empty catches, '+tags.size+' static diagnostic tags');

async function main(){
  const runtime=path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
  const pw=require(process.env.PCP_PLAYWRIGHT||require.resolve('playwright',{paths:[__dirname,runtime]}));
  const browser=await pw.chromium.launch({headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:
      '<!doctype html><main id="app"><section class="active" id="screen-shop"></section></main>'}));
    await page.goto('https://pokecatch-online.app/');
    await page.evaluate(()=>{
      const event={addListener(){},removeListener(){}};
      window.browser={
        runtime:{id:'offline-test',getURL:f=>'https://offline.invalid/'+f,getManifest:()=>({version:'6.0.0'}),
          onMessage:event,onConnect:event,sendMessage:async()=>({})},
        storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:event}
      };
    });
    const files=JSON.parse(read('manifest.json')).content_scripts[0].js;
    for(const file of files.slice(0,files.indexOf('game.js')))await page.addScriptTag({content:read(file)});
    // Expose the internal registry only in this test's isolated page.
    const content=game.replace('function healthSummary600(){',
      'window.test600={slots:pcpSlotRegistry600,swallow588,rawTimer588,rawFrame588};function healthSummary600(){');
    const inject=()=>page.addScriptTag({content});
    await inject();
    assert.deepEqual(errors,[]);
    const summary=await page.evaluate(async()=>{
      const {slots,swallow588,rawTimer588,rawFrame588}=test600;
      const health=window.__pcpHealthSummary600;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const screen=document.getElementById('screen-shop');
      const nav=screen.querySelector('[data-pcp=routes169]');
      check(nav?.dataset.pcpSlot600==='routes169.shop','registered native route');
      screen.replaceChildren(nav.cloneNode(true));
      await Promise.resolve();
      check(screen.querySelectorAll('[data-pcp=routes169]').length===1&&nav.parentElement===screen,'redraw recovered live buttons');
      screen.classList.remove('active');
      await Promise.resolve();
      check(!nav.isConnected,'inactive screen');
      const a=document.createElement('div'),b=a.cloneNode();
      document.body.append(a,b);
      const initial=health();
      let renders=0;
      const render=()=>{renders++;return document.createElement('aside')};
      const mount=(host,sig)=>slots.mount('test',host,sig,render);
      const first=mount(a,1);
      const observer=new MutationObserver(()=>{});
      observer.observe(document.body,{childList:true,attributes:true,subtree:true});
      const fail=()=>{throw Error('selector on hot path')};
      document.querySelectorAll=document.querySelector=a.querySelectorAll=a.querySelector=fail;
      try{
        for(let i=0;i<10000;i++)check(mount(a,1)===first,'node identity');
      }finally{
        for(const node of [document,a]){delete node.querySelectorAll;delete node.querySelector}
      }
      check(!observer.takeRecords().length&&renders===1,'skip must not mutate or render');
      observer.disconnect();
      check(health().slotSkips===initial.slotSkips+10000&&health().slotMounts===initial.slotMounts+1,'skip accounting');
      const next=mount(a,2);
      check(!first.isConnected&&next!==first,'new signature');
      b.append(next);
      check(mount(a,2).parentElement===a&&!next.isConnected,'moved node');
      a.replaceChildren(a.firstChild.cloneNode(true));
      const recovered=mount(a,2);
      check(a.childElementCount===1&&a.firstChild===recovered,'clone recovery');
      const moved=mount(b,2);
      check(!a.childElementCount&&b.firstChild===moved,'host change');
      moved.remove();
      check(mount(b,2).isConnected,'detached node');
      for(let i=0;i<100;i++)mount(i%2?a:b,i);
      check(document.querySelectorAll('[data-pcp-slot600=test]').length===1,'single owner');
      slots.unmount('test');slots.unmount('test');
      check(health().slotsMounted===initial.slotsMounted&&!a.childElementCount&&!b.childElementCount,'unmount');
      mount(a,3);slots.mount('second',b,3,render);slots.unmountAll();
      check(!health().slotsMounted&&!a.childElementCount&&!b.childElementCount,'unmountAll');
      window.old600={health,mounted:mount(a,4),slots};
      const before=health(),cb=()=>{};
      pcpGameLifecycle588.onGlobal588(window,'test600',cb);
      pcpGameLifecycle588.onGlobal588(document,'test600',cb);
      rawTimer588(cb,60000);rawFrame588(cb);
      swallow588('game.cleanup',Error('private'));swallow588('game.cleanup',Error('private'));
      const after=health();
      check(Object.isFrozen(after)&&after.listeners===before.listeners+2&&after.timers===before.timers+1&&
        after.frames===before.frames+1&&after.swallowed===before.swallowed+2,'numeric lifecycle counters');
      document.documentElement.dataset.pcpInst='stale';
      return after;
    });
    const keys=['listeners','cleanups','timers','frames','domNodes','slotsMounted','slotSkips','slotMounts','swallowed'];
    assert.deepEqual(Object.keys(summary).sort(),keys.slice().sort());
    for(const n of Object.values(summary))assert.ok(Number.isSafeInteger(n)&&n>=0);
    console.log('PASS Chromium: 10000 identical mounts, 0 mutations, 1 render, redraw, moves, single owner, numeric health');
    await inject();
    const result=await page.evaluate(()=>{
      const node=old600.slots.mount('late',document.body,1,()=>document.createElement('i'));
      const current=window.__pcpHealthSummary600;
      const different=current!==old600.health;
      pcpGameLifecycle588.teardownGame588();
      return [!old600.mounted.isConnected,!node,different,!window.__pcpHealthSummary600,old600.health(),current()];
    });
    assert.deepEqual(result.slice(0,4),[true,true,true,true]);
    for(const health of result.slice(4))for(const key of keys.slice(0,6))assert.equal(health[key],0,key);
    assert.deepEqual(errors,[]);
    console.log('PASS stale reinjection and teardown: 0 listeners, cleanups, timers, frames, cached nodes or mounted slots');
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
