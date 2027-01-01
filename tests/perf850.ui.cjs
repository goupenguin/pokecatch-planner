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
      window.count850={regions:0,picks:0,shots:0,dex:0,index:0,find:0};
      for(const [fn,key] of [['predictWildRegions','regions'],['wildPicks690','picks'],['wildCatcher505','shots'],['wildRegistered','dex'],['wildShinyIndex','index'],['wildFind842','find']]){
        const orig=PCP[fn];PCP[fn]=function(...args){count850[key]++;return orig.apply(this,args)};
      }
      const uses=PCP.wildUses690;
      window.draw850=0;PCP.wildUses690=function(...args){draw850++;return uses.apply(this,args)};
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
    // A scroll defers the paint. Force stale button clicks before any timer
    // can replace the old button, then book after just money, XP and battle ticks.
    assert.deepEqual(await page.evaluate(()=>{
      const btn=document.querySelector('[data-ws-follow] [data-wq-add]');
      const attempts=[];
      window.dispatchEvent(new Event('scroll'));
      for(const patch of [{wildN:6030},{huntCapture:false,capture505:{on:true,shiny:false}},
                         {items:{'starf-berry':4}},{roam:{at:{0:{until:Date.now()+90000}}}},{buffs:{shiny:{until:Date.now()+90000,key:'starf-berry'}}}]){
        save850(16,patch);btn.click();
        attempts.push(testStore.pcpWildLockQueue.items.length);
      }
      save850(17);return attempts;
    }),[1,1,1,1,1]);
    await reset();await send(16);await send(17);
    const repeat=await read();
    await page.evaluate(()=>{
      const btn=document.querySelector('[data-ws-follow] [data-wq-add]');
      window.dispatchEvent(new Event('scroll'));
      save850(18);
      if(!btn.isConnected)throw Error('lost the button under the finger');
      btn.click();
    });
    await loc('.ws-board [data-wperiod="1"][data-state=booked]').waitFor();
    const two=await queue();assert.equal(two[0].uid,one.uid);assert.equal(two[1].at,6021);
    assert.equal(two[1].formId,20101);
    if(!measure){
      const progress=await page.evaluate(()=>({wildPace:{...current690.wildPace,at:Date.now()-70000}}));
      // Let the scroll deferral finish before checking the work of this
      // particular paint. Otherwise 78ms can catch a 150ms pending render.
      const paint=async(i,patch,src)=>{
        const before=await page.evaluate(()=>draw850);
        await send(i,patch,src);
        await page.waitForFunction(n=>draw850>n,before,{timeout:2000});
      };
      // Buff and pace expire within a single minute. Neither expiry changes the save signature.
      for(const [expiry,patch] of [[10000,{buffs:{shiny:{until:t+10000,key:'starf-berry'}}}],[20001,progress]]){
        await page.clock.setFixedTime(t+expiry-1);await paint(30+expiry,patch);
        await reset();await page.clock.setFixedTime(t+expiry);await paint(31+expiry,patch);
        assert((await read()).regions>0,'stale forecast at '+expiry);
        const live=await current();await paint(32+expiry,patch,'cold');
        assert.deepEqual(await current(),live,'expiry differs from a cold forecast');
      }
    }
    await page.clock.setFixedTime(t+183000);
    await send(18,{wildN:5011});
    const idle=await current();
    console.log(engine,width,JSON.stringify({stable,repeat,idleDeferred:idle.deferred}));
    if(measure)return;
    assert.deepEqual(stable,{regions:0,picks:0,shots:0,dex:0,index:0,find:0});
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
    // Verify that a fresh search survives live saves without losing composition or its explanation.
    const notify=now=>page.evaluate(now=>{
      const newValue=PCP.wildLockQueueClear({now});
      for(const f of storageListeners690)f({pcpWildLockQueue:{newValue}},'local');
    },now);
    await notify(t-1000);await send(serial++,{},'manual');
    assert.equal(await loc('[data-wq-count]').innerText(),'2','a stale tab cleared newer bookings');
    await tap('[data-ws-toggle=ws-queue]');await loc('#ws-queue .wq-row').waitFor();
    assert.deepEqual(await page.locator('#ws-queue .wq-row').evaluateAll(nodes=>nodes.map(n=>+n.dataset.wqAt)),[5034,6021]);
    await tap('[data-ws-toggle=ws-queue]');
    await notify(t+183000);
    await page.evaluate(()=>testStore.pcpWildLockQueue=PCP.wildLockQueueClear());
    await page.clock.setFixedTime(t+190000);
    const snap=await page.evaluate(()=>({wildPace:{...current690.wildPace,at:Date.now()}}));
    await send(serial++,snap,'manual');await loc(first).waitFor();
    const track=async(selector,query)=>{
      await loc(selector).fill(query);
      await page.waitForTimeout(120);
      return loc(selector).evaluateHandle(input=>{
        input.focus();input.setSelectionRange(1,2);
        const state={input,blur:0};input.addEventListener('blur',()=>state.blur++);return state;
      });
    };
    const checkFocus=async ref=>assert.deepEqual(await ref.evaluate(({input,blur})=>[input.isConnected,
      input===document.activeElement,blur,input.selectionStart,input.selectionEnd]),[true,true,0,1,2]);
    if(width===390){
      // Deliver a money/XP-only save before the ordinary worker responds.
      await page.evaluate(()=>{
        const post=Worker.prototype.postMessage;
        window.jobs850=0;
        Worker.prototype.postMessage=function(m,...args){
          if(m?.t==='ordinary506'&&++jobs850===1){window.run850=()=>post.call(this,m,...args);return}
          return post.call(this,m,...args);
        };
      });
      await tap('[data-normal506=open]');
      await page.waitForFunction(()=>!!window.run850);
      await send(serial++,snap);
      await page.evaluate(()=>run850());
      await loc('#ordinary506 .ordinary-wait').waitFor({state:'detached'});
      const ordinary=loc('[data-normal506=book]:enabled');
      assert(await ordinary.count(),'an in-level XP change should not invalidate a search');
      const old=await ordinary.elementHandle(),input=loc('#query506');
      await input.focus();
      for(let i=0;i<3;i++){
        await send(serial++,snap);await input.press('Enter');
      }
      assert.equal(await page.evaluate(()=>jobs850),1,'same input on a fresh save');
      assert(await old.evaluate(n=>n.isConnected),'ordinary target should remain attached');
      await send(serial++,{...snap,capture505:{on:false,shiny:false}});
      await input.press('Enter');
      await page.waitForFunction(()=>window.jobs850===2&&!document.querySelector('#ordinary506 .ordinary-wait'));
      assert.equal(await ordinary.count(),0,'capture disabled');
      await tap('[data-normal506=open]');await send(serial++,snap);
      console.log(engine,'ordinary results preserved for XP only, rechecked when capture changed');
    }
    for(const query of ['阿尔宙斯','喷火驼']){
      const ref=await track('#wild-search',query);
      const result=loc('#wild-nearest842 .ws-match842');await result.waitFor();
      const text=await result.innerText(),btn=await loc('#wild-nearest842 button').elementHandle();
      assert.match(text,query==='阿尔宙斯'?/已解锁的野生路线里没有/:/还差 30 只/);
      await reset();for(let i=0;i<5;i++)await send(serial++,snap);
      assert.equal(await result.innerText(),text);assert.equal((await read()).find,0);
      assert(await btn.evaluate(n=>n.isConnected));await checkFocus(ref);
      if(query==='喷火驼'){
        const move={wildN:5006,wildPace:{...snap.wildPace,n:5006}};
        await send(serial++,move);await send(serial++,move);
        assert.equal((await read()).find,1);
        assert.match(await result.innerText(),/还差 29 只/);await checkFocus(ref);
        await tap('[data-book842]');await loc('.wq-row.active').waitFor();
        assert((await read()).find>=2,'booking skipped a final check');
        const [booked]=await queue();
        assert.deepEqual([booked.startN,booked.at,booked.formId],[5006,5034,322]);
      }
    }
    for(const [tab,selector] of [['dex','#dex-find'],['box','#q']]){
      await page.evaluate(to=>postMessage({pcp:'jump',to},location.origin),tab);
      await loc(selector).waitFor();const ref=await track(selector,'呆火');
      for(let i=1;i<=3;i++){
        const mons=await page.evaluate(()=>structuredClone(current690.mons));mons[0].l+=i;
        await send(serial++,{dexCaught:[i],mons});
        await checkFocus(ref);assert.equal(await loc(selector).inputValue(),'呆火');
      }
    }
    console.log(engine,width,'expiry, input, live booking, dex and box passed');
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
 const browser=await pw[engine].launch({headless:true});
 try{for(const pair of [[390,844],[820,1180],[1280,800]])await run(browser,...pair)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
