'use strict';
// Same public data and synthetic progress as WILD690. Exercise the visible controls
// and verify the saved choices, including two regional forecasts sharing one roll.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const period=n=>'.ws-period [data-wperiod="'+(n-1)+'"]',queue='[data-ws-toggle=ws-queue]';
async function check(browser,name,fn,width=390,height=844){
  const {page,fixture,tap,loc,errors}=await openWild(browser,width,height);
  const wait=s=>loc(s).waitFor(),items=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
  const sort=key=>page.selectOption('#ws-sort',key);
  const allRows=async()=>{
    const result=[];
    for(let n=0;n<100;n++){
      result.push(...await page.locator('#wild-results .wild-grid .wild-row').evaluateAll(rows=>rows.map(r=>{
        const id=+r.dataset.wid,sp=PCP_APP.data().species.sp[id];
        const text=r.querySelector('summary').innerText;
        return {id,dex:+sp?.b||id,number:+text.match(/#(\d+)/)?.[1],title:r.querySelector('.wild-title b').innerText,
          chance:+r.querySelector('details div').textContent.match(/最高 ([\d.]+)%/)?.[1],
          left:+text.match(/还差 (\d+) 只/)?.[1],act:r.querySelector('.wild-act').innerText,
          selectable:!!r.querySelector('[data-wq-add]'),text};
      })));
      const next='.wild-pages [data-wpage="1"]:not([disabled])';
      if(!await loc(next).count())return result;
      await tap(next);
    }
    assert.fail('page navigation did not end');
  };
  const shot=async suffix=>{
    const read=()=>page.evaluate(()=>{
      const panel=document.querySelector('#wildcard');
      const boxes=[...panel.querySelectorAll('button,input,select')].filter(e=>e.offsetHeight&&e.offsetWidth&&!e.closest('details:not([open])')).map(e=>e.getBoundingClientRect());
      return {overflow:Math.max(panel.scrollWidth-panel.clientWidth,document.documentElement.scrollWidth-innerWidth),
        collisions:boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),
        positions:boxes.map(b=>[b.left,b.top,b.width,b.height])};
    });
    await page.waitForTimeout(160);
    const a=await read();assert(a.overflow<=1&&!a.collisions,suffix+' layout');
    await page.waitForTimeout(210);assert.deepEqual(await read(),a,suffix+' stable');
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,[engine,width,'722',suffix].join('-')+'.png')});
    }
  };
  try{
    await fixture('new');
    await page.evaluate(name=>{
      const s=structuredClone(current690);
      if(name==='near'){
        s.seed={id:'near-edit-test',since:42};
        const W=PCP_APP.data().wild,R=PCP.mkRoll(W.key,s.seed.since,s.seed.id);
        const rate=PCP.wildRate(W.shinyRate,false,1);
        for(let n=5005;n<20000;n++)if(R('wild',n,0)<rate&&PCP.wildOrdinalInfo556(R,n).need<.35){s.wildN=n-3;break}
      }
      if(name==='mixed')s.dexCaught=Array.from({length:151},(_,i)=>i+1);
      if(name==='rare')s.dexShiny=[123,20101,513,111,276,10,16,19];
      s.wildPace={owner:PCP.ugOwner(s),at:Date.now(),ms:2000,n:s.wildN};
      window.current690=s;PCP_APP.setSnap(s,'manual');
    },name);
    await tap('[data-t=wild]:visible');await wait('.ws-board');
    await fn({page,tap,loc,wait,items,sort,allRows,shot});
    console.log('PASS',engine,name,width);
  }catch(err){console.error('FAIL',name,err.message);throw err}
  finally{
    const writes=await page.evaluate(()=>saveWrites);await page.close();
    assert.deepEqual(errors,[]);assert.equal(writes,0);
  }
}
const cases={
  async inspect({tap,wait,loc,items}){
    await tap(period(7));await tap('.wild-grid [data-wq-add]');await wait('.ws-board');
    const saved=await items();assert.equal(saved.length,1);
    await tap('.wq-row.active .wq-top b');
    assert.equal(await loc('.edit105').count(),0,'name entered edit');
    assert.equal(await loc('#wild-results [data-ws-booked]').count(),0,'duplicate active row');
    assert.match(await loc('#wild-results [data-wperiod="0"]').innerText(),/第 1 期/);
    await tap(queue);await wait('#ws-queue .wq-row');
    for(const s of ['.wq-left','.wq-loc','.ws-face','.wq-top b','.ws-note summary']){
      await tap('#ws-queue .wq-row '+s);assert.equal(await loc('.edit105').count(),0,s);
    }
    assert.deepEqual(await items(),saved);
    await tap('#ws-queue [data-wq-open]');await wait('.edit105');
    await tap('[data-wq-back]');await wait('#ws-queue .wq-row');assert.deepEqual(await items(),saved);
    await tap(queue);await tap('#wild-results [data-wperiod="0"]');await wait('#ws-sort');
    assert.equal(await loc(period(1)).getAttribute('aria-pressed'),'true');
  },
  async near({page,tap,loc,items,sort,allRows,shot}){
    await tap(period(1));await tap('.wild-grid [data-wq-add]');await tap(queue);await tap('#ws-queue [data-wq-open]');
    await sort('number');await shot('near');
    const merged=await allRows();await tap('[data-ws-routes]');const expanded=await allRows();
    const ids=xs=>[...new Set(xs.filter(x=>x.selectable).map(x=>x.id))].sort((a,b)=>a-b);
    assert(merged.length>20&&expanded.length>merged.length);
    assert(merged.every(x=>x.left===4));
    assert.deepEqual(ids(merged),ids(expanded),'available routes hidden by merging');
    assert(merged.every(x=>x.selectable)&&expanded.every(x=>x.selectable),'unreachable hit');
    assert(ids(merged).includes(19));
    await tap('[data-ws-toggle=ws-filter]');await tap('[data-wcatch505=all]');
    await tap('[data-ws-routes]');await sort('number');
    const all=await allRows();assert(all.some(x=>x.act.includes('来不及')));
    assert(ids(merged).every(id=>ids(all).includes(id)),'all routes hid a possible choice');
    await tap('[data-wcatch505=hit]');await page.fill('#wild-search','小拉达');
    await loc('.wild-grid [data-wid="19"] [data-wq-add]').waitFor();
    const original=(await items())[0];await tap('.wild-grid [data-wid="19"] [data-wq-add]');
    const q=await items();assert.deepEqual(q.map(x=>[x.at,x.formId]),[[original.at,19]]);
  },
  async rare({tap,sort,allRows,shot}){
    await tap(period(2));await sort('rare');await shot('rare');
    const rows=(await allRows()).filter(x=>Number.isFinite(x.chance));
    assert(rows.length>60&&rows.some(x=>x.id===20101));
    const wrong=rows.find((x,i)=>i&&x.chance<rows[i-1].chance);
    assert(!wrong,'out of order '+wrong?.title+' '+wrong?.chance);
    assert(rows.every(r=>r.text.includes(r.chance+'%')||r.text.includes(r.chance.toFixed(1)+'%')));
  },
  async number({tap,wait,loc,sort,allRows,items,shot,page}){
    await tap(period(2));await sort('number');
    const rows=await allRows();assert(rows.length>60);
    assert(rows.every((x,i)=>!i||x.dex>=rows[i-1].dex),'form code used as dex number');
    assert(rows.every(x=>x.number===x.dex),'number missing from list');
    assert(rows.some(x=>x.id===20101&&x.number===201)&&rows.some(x=>x.id===59201&&x.number===592));
    for(const q of ['201','#201','２０１']){
      await page.fill('#wild-search',q);await loc('.wild-grid [data-wid="20101"]').waitFor();
      assert((await allRows()).every(x=>x.dex===201));
    }
    await tap(queue);await wait('#ws-queue');assert.equal(await loc('#wild-results').count(),0);
    await tap(queue);await wait('#ws-sort');assert.equal(await loc('#wild-search').inputValue(),'２０１');
    assert.equal(await loc('#ws-sort').inputValue(),'number');
    await shot('form');await tap('.wild-grid [data-wid="20101"] [data-wq-add]');
    assert.deepEqual((await items()).map(x=>[x.formId,x.at]),[[20101,6021]]);
  },
  async mixed({tap,loc,wait,sort,items,shot,page}){
    await shot('mixed');
    assert.match(await loc(period(2)+' .ws-date').innerText(),/约34分/);
    const select=async n=>{
      await tap(period(n));await wait('#ws-sort');
      // A manual list now also shows earlier misses. Ask for catchable
      // routes before checking the earliest reservable regional encounter.
      if(await loc('[data-wcatch505=hit]').getAttribute('aria-pressed')==='false'){
        if(!await loc('#ws-filter').isVisible())await tap('[data-ws-toggle=ws-filter]');
        await tap('[data-wcatch505=hit]');
      }
      await sort('time');
      await tap('.wild-grid [data-wq-add]');await wait('.ws-board');
    };
    await select(2);assert.deepEqual((await items()).map(x=>x.at),[6021]);
    assert.match(await loc(period(2)).innerText(),/约34分/);
    assert.match(await loc(period(3)).innerText(),/同第\s*2\s*期/);
    await tap(period(3));await wait('[data-ws-booked]');
    assert.match(await loc('[data-ws-booked]').innerText(),/同一次遇怪/);
    assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
    await tap('[data-ws-home]');await select(7);
    assert.equal(await loc(period(7)).getAttribute('data-state'),'partial');
    assert.match(await loc(period(6)).innerText(),/同第\s*7\s*期/);
    await shot('partial');await select(7);
    assert.deepEqual((await items()).map(x=>x.at),[6021,12038,12342]);
    assert.equal(await loc(period(7)).getAttribute('data-state'),'booked');
    await tap(queue);await wait('#ws-queue .wq-row');
    assert.deepEqual(await page.locator('#ws-queue [data-wq-at]').evaluateAll(xs=>xs.map(x=>+x.dataset.wqAt)),[6021,12038,12342]);
  }
};
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  let failed=0;
  try{
    for(const [name,fn] of Object.entries(cases)){
      try{await check(browser,name,fn)}catch(e){console.error(e.stack);failed++}
    }
    for(const [w,h] of [[820,1180],[1280,800]])await check(browser,'mixed',cases.mixed,w,h);
    assert.equal(failed,0);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
