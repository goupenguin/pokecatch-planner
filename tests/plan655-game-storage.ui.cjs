'use strict';
// Exercise the installed content scripts with a disconnected extension. No live account.
const assert=require('node:assert/strict'),run=require('./page407.cjs');
async function scenario(mode){
  await run(async(page,errors)=>{
    const initial=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
    for(const paused of [true,false,true]){
      await page.evaluate(on=>window.__pcpSetPaused(on),paused);
      await page.waitForTimeout(70);
      assert.equal(await page.evaluate(()=>window.__pcpPaused()),paused);
      assert.equal(await page.evaluate(()=>localStorage.getItem('pcpPaused')),paused?'1':'0');
    }
    const out=await page.evaluate(()=>({calls:window.badStore655,game:localStorage.getItem('gachamon-save-v1'),diag:PCPD.exportBundle()}));
    assert.equal(out.game,initial);
    assert(out.calls>=3);
    assert.deepEqual(errors,[]);
    assert(!JSON.stringify(out.diag).includes('private-content-test'));
    assert(out.diag.swallowed.some(x=>x.tag==='pause.store'));
    assert.equal(out.diag.swallowed.filter(x=>x.tag==='pause.store').length,1);
    console.log('PASS',process.env.ENGINE407||'chromium',mode,'pause/resume, local settings, no unhandled errors or game writes');
  },{economy:false,mini:true,prepare407:page=>page.evaluate(mode=>{
    window.badStore655=0;
    const offline=()=>{
      badStore655++;
      const e=Object.assign(new Error('private-content-test'),{name:'QuotaExceededError'});
      if(mode==='sync')throw e;
      return Promise.reject(e);
    };
    browser.storage.local.set=offline;
    browser.storage.local.remove=offline;
    if(mode==='reject-both')browser.storage.local.get=offline;
  },mode)});
}
async function recover(){
  await run(async(page,errors)=>{
    await page.waitForFunction(()=>window.snapshotAttempts655===1);
    await page.waitForTimeout(125);
    const initial=await page.evaluate(()=>[mock.trainer.id,localStorage.getItem('gachamon-save-v1'),!!setup407.pcpSnap]);
    assert(!initial[2]);
    await page.evaluate(()=>{for(let i=0;i<30;i++)window.dispatchEvent(new CustomEvent('pcp-save-ready'))});
    assert.equal(await page.evaluate(()=>snapshotAttempts655),1,'no busy retry');
    await page.evaluate(()=>window.__pcpOpen(true));
    await page.waitForFunction(()=>!!setup407.pcpSnap,null,{timeout:2800});
    const state=await page.evaluate(()=>({attempts:snapshotAttempts655,id:setup407.pcpSnap.seed.id,
      logs:logWrites655,game:localStorage.getItem('gachamon-save-v1')}));
    assert.deepEqual([state.attempts,state.id,state.game],[2,initial[0],initial[1]]);
    assert.deepEqual(state.logs,[],'read errors must not overwrite prior records with a blank history');
    assert.deepEqual(errors,[]);
    console.log('PASS recovered one failed snapshot on manual reopen, preserved unread logs');
  },{economy:false,mini:true,prepare407:page=>page.evaluate(()=>{
    const api=browser.storage.local,get=api.get,set=api.set;
    window.snapshotAttempts655=0;window.logWrites655=[];
    const logs=['pcpXpLog','pcpGainLog'];
    api.get=async key=>{if(logs.includes(key))throw Error('read offline');return get(key)};
    api.set=async bag=>{
      if(bag.pcpSnap&&++snapshotAttempts655===1)throw Error('offline');
      for(const key of logs)if(bag[key])logWrites655.push(key);
      return set(bag);
    };
  })});
}
(async()=>{for(const m of process.argv.slice(2).length?process.argv.slice(2):['reject','sync','reject-both','recover'])await (m==='recover'?recover():scenario(m))})().catch(e=>{console.error(e);process.exitCode=1});
