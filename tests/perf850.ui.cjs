'use strict';
// Exercise the real save fingerprint, panel refresh, and queue buttons. No player data.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',measure=process.env.MEASURE850==='1';
async function run(browser,width,height){
  const {page,errors,fixture,tap,loc}=await open(browser,width,height);
  try{
    await fixture('new');
    await page.addScriptTag({url:'http://localhost/save-worker.js'});
    const t=await page.evaluate(()=>{
      const worker={PCP};__pcpCreateSaveProcessor(worker);
      window.count850={regions:0,picks:0,shots:0};
      for(const [fn,key] of [['predictWildRegions','regions'],['wildPicks690','picks'],['wildCatcher505','shots']]){
        const orig=PCP[fn];PCP[fn]=function(...args){count850[key]++;return orig.apply(this,args)};
      }
      const first=structuredClone(current690);
      first.mons[0].x=0;
      window.save850=(i,patch={},src='live572')=>{
        const s=Object.assign(structuredClone(first),patch);
        s.money=100+i;s.battles=500+i;s.mons[0].x=i;s.readAt=Date.now()+i;
        if(src!=='cold'){
          s._sig=worker.__pcpSnapSig(s);
          s._calcSig=worker.__pcpCalcSig(s);
        }
        const same=window.calc850===s._calcSig;
        window.calc850=s._calcSig;
        PCP_APP.setSnap(s,src==='cold'?'manual':src);
        return same;
      };
      window.get850=()=>({
        lead:document.querySelector('.ws-lead')?.innerText,
        state:document.querySelector('.ws-empty')?.innerText,
        board:document.querySelector('.ws-board')?.innerText,
        ids:[...document.querySelectorAll('#wild-results [data-wid]')].map(n=>n.dataset.wid),
        booked:[...document.querySelectorAll('.wq-row')].map(n=>n.dataset.wqAt),
        deferred:!!document.querySelector('[data-deferred572]')
      });
      save850(0,{},'manual');return Date.now();
    });
    const first='.ws-lead [data-wq-add]';
    await tap('[data-t=wild]:visible');await loc(first).waitFor();await page.waitForTimeout(180);
    const current=()=>page.evaluate(()=>get850());
    const read=()=>page.evaluate(()=>({...count850}));
    const send=async(i,patch={},src='live572')=>{
      const same=await page.evaluate(a=>save850(...a),[i,patch,src]);
      await page.waitForTimeout(78);return same;
    };
    const reset=()=>page.evaluate(()=>{for(const k of Object.keys(count850))count850[k]=0});
    const start=await current();assert.match(start.lead,/还差 30 只/);
    const button=await loc(first).elementHandle();
    await reset();
    for(let i=1;i<=15;i++)assert(await send(i),'money / battles / in-level XP changed the calculation key');
    await page.waitForTimeout(200);
    const stable=await read();
    assert.deepEqual(await current(),start);
    assert(await button.evaluate(n=>n.isConnected),'a held booking button was replaced');
    await tap(first);await loc('[data-ws-follow]').waitFor();
    const queue=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
    const [one]=await queue();assert.equal(one.at,5034);assert.equal(one.formId,83);
    await reset();await send(16);await send(17);
    const repeat=await read();
    await tap('[data-ws-follow] [data-wq-add]');await loc('.ws-board [data-wperiod="1"][data-state=booked]').waitFor();
    const two=await queue();assert.equal(two[0].uid,one.uid);assert.equal(two[1].at,6021);
    assert.equal(two[1].formId,20101);
    await page.clock.setFixedTime(t+183000);
    await send(18,{wildN:5011});
    const idle=await current();
    console.log(engine,width,JSON.stringify({stable,repeat,idleDeferred:idle.deferred}));
    if(measure)return;
    assert.deepEqual(stable,{regions:0,picks:0,shots:0});
    assert.deepEqual(repeat,stable);
    assert.equal(idle.deferred,false,'hidden cooldown held live wild progress');
    assert.match(await loc('.wq-row.active').innerText(),/还差 24 只/);
    const off={capture505:{on:true,shiny:false},huntCapture:false};
    const fields=[
      {wildN:5011,capture505:{on:true,shiny:true,full:true}},
      off,
      {wildN:5012,rst:{ch:0,node:0,nodes:[],battleKind:'wild',battleWk:5011}},
      {wildN:5012,buffs:{shiny:{until:t+400000,key:'starf-berry'}}},
      {wildN:5012,dexShiny:[123,83,20101]},
      {wildN:5012,seed:{id:'other',since:53}}
    ];
    let serial=19;
    for(const patch of fields){
      await send(serial++,patch);const live=await current();
      assert.equal(live.deferred,false);
      if(patch.capture505)assert.match(live.state,patch===off?/异色捕捉/:/仓库已满/);
      await send(serial++,patch,'cold');
      assert.deepEqual(await current(),live,'reused results differ from a fresh calculation');
      await send(serial++,patch,'manual');
    }
    assert.equal((await current()).booked.length,0);
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
 const browser=await pw[engine].launch({headless:true});
 try{for(const pair of [[390,844],[820,1180],[1280,800]])await run(browser,...pair)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
