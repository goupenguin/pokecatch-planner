'use strict';
// Use the released planner fixture and verify actual queue entries, not just text.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function check(browser,width,height){
  const {page,fixture,errors,loc,tap}=await openWild(browser,width,height);
  const wait=s=>loc(s).waitFor(),board='.ws-period [data-wperiod]',lead='.ws-lead [data-wq-add]';
  const queue=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
  const audit=async name=>{
    const read=()=>page.evaluate(()=>{
      const main=document.querySelector('#wildcard')||document.querySelector('#main');
      const controls=[...main.querySelectorAll('button,summary,input,select')].filter(x=>x.offsetHeight&&x.getClientRects().length&&
        !(x.matches('summary')?x.parentElement.parentElement:x).closest('details:not([open])'));
      const rects=controls.map(b=>b.getBoundingClientRect());
      const book=main.querySelector('.ws-lead [data-wq-add]');
      const shown=s=>[...main.querySelectorAll(s)].every(n=>{
        const r=n.getBoundingClientRect();
        return r.x>=0&&r.bottom<=innerHeight&&r.top>=0&&r.right<=innerWidth&&r.width>0&&r.height>0&&
          n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      return {over:Math.max(main.scrollWidth-main.clientWidth,document.documentElement.scrollWidth-innerWidth),
        positions:rects.map(r=>[r.x,r.y,r.width,r.height]),
        overlap:rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),
        bookY:Math.ceil(book?.getBoundingClientRect().bottom||0),before:controls.indexOf(book),
        visible:shown('.ws-lead [data-wq-add],.ws-board button,[data-wq-panel] .wq-row.active [data-wq-open]')};
    });
    await page.waitForTimeout(140);
    const r=await read();
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,'wild835-'+engine+'-'+width+'-'+name+'.png')});
    }
    assert(r.over<=1&&!r.overlap,name+' controls overlap or overflow '+JSON.stringify(r.positions.slice(0,16)));
    await page.waitForTimeout(180);assert.deepEqual(await read(),r,name+' shifted while idle');
    return r;
  };
  try{
    await fixture('new');
    await page.evaluate(()=>{
      const counts=window.wildCalls835={picks:0,regions:0};
      for(const [name,k] of [['wildPicks690','picks'],['predictWildRegions','regions']]){
        const f=PCP[name];PCP[name]=(...a)=>{counts[k]++;return f(...a)};
      }
    });
    await tap('[data-t=wild]:visible');await wait(lead);
    const metrics=await audit('lead');
    const id=+(await loc('.ws-lead').getAttribute('data-wid'));
    const preview=+(await loc(board+'[aria-pressed=true] [data-ws-preview]').getAttribute('data-ws-preview'));
    const first=await page.evaluate(()=>wildCalls835);
    console.log(engine,width,{bottom:metrics.bookY,before:metrics.before,id,preview,first});
    assert.equal(preview,id,'current period preview conflicts with the recommendation');
    assert(metrics.visible&&metrics.bookY<=520&&metrics.before<=6,'first action or forecast below the fold');
    assert.equal(await page.locator(board).count(),7);assert.equal(first.picks,1);assert.equal(first.regions,7);
    assert.match(await loc(lead).innerText(),/预约大葱鸭/);
    assert.equal(await page.locator('[data-special]:visible').count()>=1,true);
    assert((await loc('[data-special]').boundingBox()).y<height,'direct access to a specific target');
    await tap(lead);await wait('.wq-row.active');
    assert.deepEqual((await queue()).map(x=>[x.at,x.formId]),[[5034,id]]);
    assert((await audit('booked')).visible);
    const switchMode=async mode=>{
      const toggle='[data-hunt-priority="'+mode+'"]';
      await tap(toggle);await wait(toggle+'[aria-pressed=true]');
      await page.waitForFunction(mode=>!!PCP.autoPref(testStore.pcpWildLockQueue,current690).autoPriority441===(mode==='auto'),mode);
    };
    // Preference edits bump the queue clock, but may not change any booking fields.
    const bookings=async()=>(await queue()).map(({updatedAt,...item})=>item);
    const booked=await bookings();
    await switchMode('auto');
    assert(await page.evaluate(()=>testStore.pcpWildLockQueue.wishes.some(w=>w.auto)),'fixture needs automatic targets');
    assert.equal(await page.locator('.ws-mode-note:visible').count(),1,'automatic targets must not hide the reservation rule');
    assert.match(await loc('.ws-mode-note').innerText(),/预约/);
    assert.deepEqual(await bookings(),booked,'auto changed the explicit booking');
    await audit('auto');
    await switchMode('manual');
    assert.equal(await page.locator('.ws-mode-note:visible').count(),0,'old auto rule leaked back');
    assert.deepEqual(await bookings(),booked,'return to manual changed queue');
    assert.equal(await page.locator('[data-wq-toast]').count(),0,'do not repeat the current card as a toast');
    assert(await loc('.wq-row.active .wq-loc').isVisible(),'where to go is visible without opening the queue');
    assert.match(await loc('.wq-row.active .wq-loc').innerText(),/钢铁徽章.*第\s*2\s*段/);
    assert.match(await loc('.ws-board-head').innerText(),/部分|举例|示例/);
    assert((await loc('[data-ws-first] [data-wperiod]').boundingBox()).y<(await loc(board).boundingBox()).y);
    await tap('.wq-row.active [data-wq-open]');await wait('[data-wq-back]');await audit('change');await tap('[data-wq-back]');
    await wait('.wq-row.active [data-wq-del]');await tap('.wq-row.active [data-wq-del]');await wait(lead);
    assert.equal((await queue()).length,0);
    const before=await page.evaluate(()=>wildCalls835.picks);
    await tap(board+'[data-wperiod="1"]');await wait('#ws-sort');
    assert.equal(await page.evaluate(()=>wildCalls835.picks),before,'manual list should not compute an invisible recommendation');
    await audit('period');await page.fill('#wild-search','大钳蟹');await wait('.wild-grid [data-wq-add]');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'wild-search');
    const periodSelection=()=>page.evaluate(()=>({
      period:document.querySelector('.ws-period [aria-pressed=true]')?.dataset.wperiod,
      search:document.getElementById('wild-search')?.value,
      candidate:document.querySelector('.wild-grid [data-wid]')?.dataset.wid,
      pending:testStore.pcpWildLockQueue?.items?.map(x=>x.at)||[]
    }));
    const state=await periodSelection();
    assert.equal(state.period,'1');assert.equal(state.search,'大钳蟹');assert.ok(state.candidate);
    for(const tab of ['[data-guide105]','.switch105 [data-special]']){
      await tap(tab);await wait(tab+'[aria-pressed=true]');
      await tap('[data-pick-period]');await wait('#wild-search');
      assert.deepEqual(await periodSelection(),state,'lost period or search after '+tab);
    }
    await page.fill('#wild-search','');await tap('[data-ws-home]');await wait('.ws-lead');
    assert.equal(await loc('.ws-board [aria-pressed=true] [data-ws-preview]').getAttribute('data-ws-preview'),await loc('.ws-lead').getAttribute('data-wid'));
    const ranked=await page.evaluate(()=>wildCalls835.picks);
    await tap('[data-ws-more]');await wait('[data-ws-more][aria-expanded=true]');await audit('choose');
    assert.equal(await page.locator('.ws-choice-head [data-ws-home]').count(),1);
    assert.equal(await loc('.ws-period [aria-pressed=true]').getAttribute('data-wperiod'),'1');
    assert.equal(await page.evaluate(()=>wildCalls835.picks),ranked);
    assert.equal((await queue()).length,0);
    await tap('[data-ws-more][aria-expanded=true]');await wait('.ws-lead');
    await tap('[data-special]');await wait('[data-special][aria-pressed=true]');await tap('[data-pick-period]');await wait(lead);
    await tap('[data-guide105]');await wait('[data-guide105][aria-pressed=true]');await tap('[data-pick-period]');await wait(lead);
    for(const [fixtureName,why] of [['full','仓库已满'],['off','已关闭捕捉']]){
      await fixture(fixtureName);await wait('.ws-empty');
      const msg=loc('.ws-empty');assert((await msg.innerText()).includes(why));
      assert((await msg.boundingBox()).y<(await loc(board).boundingBox()).y);
      assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
      assert.equal((await loc('#wildcard').innerText()).split(why).length,2,'repeat blocker');
      await audit(fixtureName);
    }
    assert.equal((await queue()).length,0);assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);console.log('PASS WILD835',engine,width,height);
  }finally{await page.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const size of [[390,844],[820,1180],[1280,800]])await check(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
