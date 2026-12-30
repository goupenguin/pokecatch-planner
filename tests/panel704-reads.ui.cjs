'use strict';
// The public client's own save routine creates the fixture. Count only reads
// synchronously caused by opening the panel, not unrelated game watches.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const baseline=process.argv.includes('--baseline');
if(baseline&&!process.env.CHROME515)process.env.REF515='c3120c2e';
process.env.BOX515='1544';
async function probe(page){
  // heat515 only serves game assets. Give the panel its own same-origin
  // document so an aborted navigation cannot run init scripts on an error page.
  await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>panel</title>'}));
  await page.waitForFunction(()=>writes515>0&&!document.documentElement.hasAttribute('data-pcp-waiting'));
  const result=await page.evaluate(async()=>{
    const store=browser.storage.local,read=Storage.prototype.getItem,write=store.set;
    const raw=()=>read.call(localStorage,'gachamon-save-v1');
    const input=raw(),snap=async()=>(await store.get('pcpSnap')).pcpSnap,first=await snap();
    let reads=0,opening=false,bytes=0,attempts=0,clock=0;
    const encoder=new TextEncoder();
    Storage.prototype.getItem=function(key){
      if(opening&&key==='gachamon-save-v1')reads++;
      return read.call(this,key);
    };
    store.set=async values=>{
      if(values.pcpSaveClock435)clock++;
      if(values.pcpSnap){
        attempts++;
        bytes+=encoder.encode(JSON.stringify(values.pcpSnap)).byteLength;
      }
      return write(values);
    };
    const panel=()=>document.querySelectorAll('iframe[data-pcp=panel]').length;
    const open=()=>{
      opening=true;
      try{window.__pcpOpen(true)}finally{opening=false}
      if(panel()!==1)throw Error('expected just one panel');
    };
    function close(){
      window.__pcpCloseForPause();
      if(panel())throw Error('panel survived close');
    }
    for(let i=0;i<10;i++){open();close()}
    const clean={reads,bytes,attempts,clock,chars:input.length};
    const repairs=[];
    async function change(other){
      // Another tab / extension storage, never the game save.
      await write({pcpSnap:other});
      const before=attempts;
      open();
      const local=await snap();
      close();open();close();
      repairs.push([attempts-before,local?.seed?.id===first.seed.id,
        local?._sig===first._sig,local?.mons?.length===first.mons.length,
        local?.program8?.day===first.program8?.day,!!local?.eggServer===!!first.eggServer]);
    }
    await change({...first});
    await change(null);
    await change({...first,seed:{...first.seed,id:715}});
    await change({...first,mons:[]});
    await change({...first,_sig:'older'});
    await change({...first,program8:{...first.program8,day:'2001-01-01'}});
    await change({...first,eggServer:!first.eggServer});
    await write({pcpSnap:first});
    // A quick close and reopen must not enqueue two copies while local.set
    // still has not delivered onChanged.
    const before=attempts;
    let resolveWrite;
    await write({pcpSnap:null});
    store.set=bag=>bag.pcpSnap?new Promise(resolve=>{
      attempts++;resolveWrite=async()=>{await write(bag);resolve()};
    }):write(bag);
    open();close();open();close();
    if(resolveWrite)await resolveWrite();
    store.set=write;
    Storage.prototype.getItem=read;
    return {clean,repairs,delayed:attempts-before,same:input===raw(),rows:first.mons.length,bytes};
  });
  const {clean,repairs,delayed,same,rows,bytes}=result;
  assert.equal(rows,1544);
  assert.equal(same,true);
  assert.deepEqual([clean.reads,clean.bytes,clean.attempts,clean.clock],[baseline?20:10,0,0,0]);
  assert.deepEqual(repairs[0],[0,true,true,true,true,true],'identical external notification');
  if(baseline){
    assert.ok(repairs.slice(1).every(x=>x[0]===0));
    assert.equal(repairs[1][1],false);
    assert.equal(repairs[2][1],false);
  }else{
    for(const r of repairs.slice(1))assert.deepEqual(r,[1,true,true,true,true,true]);
    assert.ok(bytes>0);
  }
  assert.equal(delayed,baseline?0:1);
  // The panel opens in the same turn as a new native save. No old trainer is
  // allowed to fill the empty slot before the new worker reply.
  await page.evaluate(async()=>{
    const st=browser.storage.local,write=st.set;
    await write({pcpSnap:null});
    window.owners704=[];
    st.set=v=>{if(v.pcpSnap)owners704.push(v.pcpSnap.seed.id);return write(v)};
    const game=real440.Game;
    game.S.trainer.id=939;game.S.mons[13].level=97;game.save();
    window.__pcpOpen(true);
  });
  await page.waitForFunction(()=>owners704.includes(939));
  const owners=await page.evaluate(async()=>{
    const s=(await browser.storage.local.get('pcpSnap')).pcpSnap;
    window.__pcpCloseForPause();
    return [owners704,s.mons[13].l];
  });
  assert.deepEqual(owners,[[939],97]);
  console.log('PASS',page.context().browser().browserType().name(),page.viewportSize().width,
    baseline?'baseline':'current',clean,'repairs',repairs.slice(1).map(x=>x[0]).join(''),'deferred',delayed,'repair bytes',bytes);
}
(async()=>{
  for(const engine of (process.env.ENGINE704||'chromium,firefox').split(',')){
    const browser=await pw[engine].launch({headless:true});
    try{for(const w of (process.env.WIDTH704||'390,820,1280').split(',').map(Number))await setup(browser,w,probe)}
    finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
