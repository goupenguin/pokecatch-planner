'use strict';
// Same origin, two foreground windows. All requests are fulfilled locally.
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const files=require('../chrome/manifest.json').content_scripts[0].js;
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
const scripts=files.map(f=>f==='game.js'?read(f).replace('function refreshOwner(){',
  'window.guard441={tabOwner,autoTake,autoFree,control20};function refreshOwner(){'):read(f)).join('\n;\n');
const tail=scripts.slice(scripts.indexOf('/* 游戏页里的只读桥'));
assert(tail.includes('window.guard441='));
const engine=process.env.ENGINE407||'chromium';
const before=process.env.BEFORE441==='1';
const url='https://owner441.invalid/';
const errors=[];
async function boot(context,noLocks=false){
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto(url);
  await page.evaluate(noLocks=>{
    if(noLocks)Object.defineProperty(navigator,'locks',{value:undefined});
    Object.defineProperty(document,'hidden',{get:()=>!!window.hidden441});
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
    const state={trainer:{id:12,since:45},adv:{chapter:0,unlocked:12,badges:{},nodes:[{name:'Route 1',type:'wild'}],node:0},
      team:[1,2,3],mons:[6,94,150].map((id,i)=>({id,uid:i+1,level:90,rank:1})),stats:{battles:9},wildN:100,mega:{},elite:{}};
    const get=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){return k==='gachamon-save-v1'?JSON.stringify(state):get.call(this,k)};
    window.save441=state;
  },noLocks);
  await page.addScriptTag({content:scripts});
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  return page;
}
const probe=page=>page.evaluate(()=>guard441.tabOwner.tick());
const fire=page=>page.evaluate(()=>{
  const lease=guard441.autoTake('arcade',2000);
  if(lease&&guard441.control20.valid(lease))document.querySelector('#native441').click();
  if(lease)guard441.autoFree('arcade',lease);
  return fires;
});
const pause=page=>page.evaluate(()=>document.querySelector('[data-pcp=pause]').click());
const hide=(page,on)=>page.evaluate(on=>{window.hidden441=on;document.dispatchEvent(new Event('visibilitychange'))},on);
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const context=await browser.newContext({serviceWorkers:'block'});
    await context.route('**/*',r=>{
      const u=r.request().url(),f=u.slice(url.length);
      if(u===url)return r.fulfill({contentType:'text/html',body:'<!doctype html><div id="screen-adventure"></div><div id="modal-root"></div><button id="native441">Action</button>'});
      if(u.startsWith(url)&&/^(?:data\/)?[\w.-]+\.(js|css|json)$/.test(f)&&fs.existsSync('chrome/'+f))return r.fulfill({path:'chrome/'+f});
      return r.abort();
    });
    const a=await boot(context);
    assert(await a.evaluate(()=>!!navigator.locks));
    await a.waitForFunction(()=>guard441.tabOwner.tick());
    const b=await boot(context,true);
    const clicks=await Promise.all([fire(a),fire(b)]);
    await pause(b);
    await a.waitForTimeout(160);
    const stopped=await a.evaluate(()=>__pcpPaused());
    if(!before){
      assert.deepEqual(clicks,[1,0],'one native action across Web Locks and storage fallback');
      assert(stopped,'the other window can always pause the driver');
      assert.equal(await fire(a),1);
      assert.equal(await fire(b),0);
    }
    await pause(b);
    if(stopped)await pause(a);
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
    const c=await boot(context);
    assert.equal(await fire(c),0);
    await hide(a,true);
    await c.waitForFunction(()=>guard441.tabOwner.tick());
    assert.equal(await fire(c),1);
    assert.equal(await probe(a),false);
    await hide(a,false);
    assert.equal(await probe(a),false);
    await c.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await a.waitForFunction(()=>guard441.tabOwner.tick());
    assert.equal(await probe(c),false);
    await c.close();
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack,errors.slice(0,2));process.exitCode=1});
