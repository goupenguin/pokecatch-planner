'use strict';
// Production panel and background handler, synthetic extension events only.
// The page fixture denies every network request outside the checked-in files.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const shots=process.env.PCP_SHOTS884;
const token='github_pat_'+'a'.repeat(26);
async function run(b,width,height){
  const {page,errors,tap,loc}=await open(b,width,height);
  try{
    await page.evaluate(()=>{
      const runtime=browser.runtime,store=window.testStore;
      const stub=window.mock884={state:'deny',requests:0,checks:0,uploads:0,writes:0};
      Object.assign(store,{pcpSnap:{seed:{id:1,since:1},mons:[{u:1,i:25}]},
        pcpSync:{on:true,relay:'k'.repeat(26)},pcpSyncState:{okAt:2020}});
      const fire=(c)=>storageListeners690.forEach(f=>f(c,'local'));
      browser.storage.local.get=async keys=>structuredClone(Object.fromEntries([].concat(keys).map(k=>[k,store[k]])));
      browser.storage.local.set=async patch=>{
        if(patch.pcpSync)stub.writes++;
        const changes=Object.fromEntries(Object.entries(patch).map(([k,newValue])=>[k,{oldValue:store[k],newValue}]));
        Object.assign(store,structuredClone(patch));fire(changes);
      };
      browser.permissions={request:async opts=>{
        if(opts.origins?.join('')!=='https://api.github.com/*')throw Error('unexpected permission');
        stub.requests++;return stub.state!=='deny';
      },contains:async()=>stub.state!=='deny'};
      browser.tabs={query:async()=>[]};
      browser.alarms={onAlarm:{addListener(){}},clear(){},create(){}};
      runtime.onMessage={addListener(f){stub.handler=f}};
      const send=runtime.sendMessage;
      runtime.sendMessage=m=>['checkRepo884','syncnow'].includes(m?.pcp)?new Promise(resolve=>{
        stub.handler(m,{id:runtime.id,url:runtime.getURL('planner.html')},resolve);
      }):send(m);
      const original=window.fetch;
      window.fetch=async (url,options)=>{
        if(!String(url).startsWith('https://api.github.com/'))return original(url,options);
        if(options.credentials!=='omit'||options.redirect!=='error')throw Error('unsafe options');
        if(url.endsWith('/repos/demo/backup')){
          stub.checks++;
          if(stub.state==='hold')await new Promise(resolve=>stub.continue=resolve);
          return {ok:true,json:async()=>({id:34,private:stub.state!=='public',full_name:'demo/backup'})};
        }
        if(url.endsWith('ack.json'))return {ok:false,status:404};
        if(options.method==='PUT'){
          stub.uploads++;
          return {ok:true,json:async()=>({commit:{sha:'ref'},content:{sha:'saved'}})};
        }
        throw Error('unexpected request');
      };
    });
    await page.addScriptTag({path:'chrome/sync.js'});
    const menu=async()=>{await tap('#tools summary');await tap('#open-sync884');await loc('#pairmsg').waitFor()};
    const stat=()=>page.evaluate(()=>[mock884.requests,mock884.checks,mock884.writes,mock884.uploads,saveWrites]);
    const save=async()=>{await tap('#pairsave');await page.waitForFunction(()=>!document.getElementById('pairsave')?.disabled)};
    const state=v=>page.evaluate(v=>mock884.state=v,v);
    const fill=async()=>{
      await loc('#pairrepo').fill('demo/backup');await loc('#pairname').fill('tester');
      await loc('#pairtok').fill(token);await tap('#pairon');
    };
    await menu();
    assert.match(await loc('#pairmsg').innerText(),/同步未启用/);
    assert(!await loc('#pairon').isChecked());assert(await loc('#pairnow').isDisabled());
    assert.equal(await loc('#syncst').count(),0);
    assert(await page.evaluate(()=>[...document.querySelectorAll('.pairin,.pairbtns,.pairin input,.pairin label')].every(n=>n.scrollWidth<=n.clientWidth+1)));
    if(shots){fs.mkdirSync(shots,{recursive:true});await page.screenshot({path:path.join(shots,'sync-'+b.browserType().name()+'-'+width+'.png')})}
    await fill();await save();assert.match(await loc('#pairmsg').innerText(),/未获准/);
    assert.deepEqual(await stat(),[1,0,0,0,0]);
    await state('public');await save();assert.match(await loc('#pairmsg').innerText(),/无法确认/);
    assert.deepEqual(await stat(),[2,1,0,0,0]);
    await state('hold');await tap('#pairsave');await page.waitForFunction(()=>!!mock884.continue);
    await tap('#pairclose');await page.evaluate(()=>{mock884.continue();delete mock884.continue});
    assert.deepEqual(await stat(),[3,2,0,0,0]);
    await menu();await fill();await tap('#pairsave');await page.waitForFunction(()=>!!mock884.continue);
    await page.evaluate(async()=>{await browser.storage.local.set({pcpSync:{on:false}});mock884.continue()});
    await page.waitForFunction(()=>!document.getElementById('pairbox'));
    assert.deepEqual(await stat(),[4,3,1,0,0]);
    await state('ok');await menu();await fill();await save();
    assert(await page.evaluate(()=>testStore.pcpSync.repoId===34&&testStore.pcpSync.on&&Object.keys(testStore.pcpSyncState).length===0));
    assert.equal(await loc('#pairtok').inputValue(),'');
    assert(!await loc('#pairnow').isDisabled());await tap('#pairnow');
    await page.waitForFunction(()=>document.getElementById('pairmsg').textContent.includes('同步成功'));
    assert.deepEqual(await stat(),[5,5,2,1,0]);
    await state('deny');await tap('#pairon');await save();
    assert.deepEqual(await stat(),[5,5,3,1,0]);
    assert(await loc('#pairnow').isDisabled());
    assert(await page.evaluate(()=>testStore.pcpSync.on===false));
    assert.deepEqual(errors,[]);
    console.log('PASS',b.browserType().name(),width,'settings, legacy, deny, public, close, switch, verified, upload, disabled and no save writes');
  }finally{await page.close()}
}
(async()=>{for(const engine of ['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,w,h)}
  finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
