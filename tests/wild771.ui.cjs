'use strict';
// A result may outlive its lock. Changing the loaded trainer must hide that result.
const assert = require('node:assert/strict');
const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const openWild = require('./wild690.ui.cjs');
const engine = process.env.ENGINE407 || 'chromium';
// Count actual panel rebuilds, writes and worker requests without modifying the source under test.
async function checkSync(browser) {
  const {page,fixture,tap,loc,errors}=await openWild(browser,390,844);
  try {
    await fixture('new');await tap('[data-t=wild]:visible');await loc('.ws-lead').waitFor();
    await page.evaluate(()=>{
      const uses=PCP.wildUses690,post=Worker.prototype.postMessage;
      window.reset872=()=>window.work872={panels:0,writes:0,shiny:0,ordinary:0};
      reset872();
      PCP.wildUses690=(...args)=>{work872.panels++;return uses(...args)};
      Worker.prototype.postMessage=function(m,...args){
        if(m?.t==='wildFind842')work872.shiny++;
        if(m?.t==='ordinary506'){
          work872.ordinary++;
          if(window.hold872){
            window.hold872=false;window.pending872=()=>post.call(this,m,...args);return;
          }
        }
        return post.call(this,m,...args);
      };
      for(const method of ['setItem','removeItem']){
        const original=Storage.prototype[method];
        Storage.prototype[method]=function(k,...args){
          if(k.startsWith('pcp-wild-lock')){
            work872.writes++;
            if(k===window.fail872){window.fail872=null;throw Error('synthetic storage failure')}
          }
          return original.call(this,k,...args);
        };
      }
      window.queue872=()=>JSON.parse(localStorage.getItem('pcp-wild-lock-queue'));
      window.receive872=(data,source=window)=>dispatchEvent(new MessageEvent('message',{source,data:structuredClone(data)}));
      window.round872=(queue,msg='沿当前路线继续')=>{
        const lock=queue.items[0]||null;
        receive872({pcp:'wild-lock-sync',queue,lock,msg});
        receive872({pcp:'wild-lock-status',queue,done:!lock,msg});
        for(const f of storageListeners690)f({pcpWildLockQueue:{newValue:structuredClone(queue)}},'local');
      };
      window.repeat872=async()=>{
        const q=queue872();
        reset872();let ms=0;
        for(let i=0;i<20;i++){
          const start=performance.now();round872(q);ms+=performance.now()-start;
          await new Promise(r=>setTimeout(r,30));
        }
        return {ms};
      };
    });
    const search=loc('#wild-search'),result=loc('[data-result842="322"]');
    await search.fill('喷火驼');await result.waitFor();
    const original=await result.elementHandle();
    await page.evaluate(()=>{window.hold872=true});
    await tap('[data-normal506=open]');
    await page.waitForFunction(()=>!!window.pending872);
    assert(!await search.isVisible()&&!await result.isVisible(),'only ordinary controls while browsing ordinary targets');
    await page.evaluate(()=>{round872(queue872());pending872()});
    await loc('#ordinary506 .ordinary-wait').waitFor({state:'detached'});
    const ordinary=await page.locator('[data-normal506=book]:enabled').count();
    await tap('[data-normal506=open]');
    await loc('#query506').waitFor({state:'detached'});
    await search.waitFor();await result.waitFor();
    assert.equal(await search.inputValue(),'喷火驼');
    assert(await original.evaluate(el=>el.isConnected),'retain the original shiny result on return');
    await search.evaluate(n=>{n.focus();n.setSelectionRange(1,2)});
    const button=await loc('[data-book842]').elementHandle();
    const empty=await page.evaluate(()=>repeat872());
    const focus=await search.evaluate(n=>[document.activeElement===n,n.selectionStart,n.selectionEnd]);
    await search.press('Enter');await result.waitFor();await page.waitForTimeout(130);
    const emptyWork=await page.evaluate(()=>({...work872})),same=await button.evaluate(n=>n.isConnected);
    await tap('[data-book842]');await loc('.wq-row.active').waitFor();
    const booked=await page.evaluate(()=>queue872());
    assert.equal(booked.items[0].formId,322);
    await page.evaluate(()=>round872(queue872()));await page.waitForTimeout(180);
    const active=await page.evaluate(()=>repeat872());
    const activeWork=await page.evaluate(()=>({...work872}));
    await page.evaluate(()=>receive872({pcp:'wild-lock-status',queue:queue872(),msg:'准备切换章节'}));
    await page.waitForTimeout(170);
    const status=await loc('[data-wlock-status]').textContent();
    await page.evaluate(()=>reset872());
    await search.evaluate(n=>{
      n.value='大钳蟹';
      n.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    });
    await page.waitForTimeout(420);
    const composing=await page.evaluate(()=>work872.shiny);
    await search.evaluate(n=>n.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
    await loc('[data-result842]').waitFor();
    const after=await page.evaluate(()=>work872.shiny);
    console.log('SYNC',engine,JSON.stringify({ordinary,empty,emptyWork,focus,same,active,activeWork,status,composing,after}));
    const zero={panels:0,writes:0,shiny:0,ordinary:0};
    assert(ordinary,'unchanged messages invalidated an ordinary search in progress');
    assert.deepEqual(emptyWork,zero,'unchanged empty queue');
    assert.deepEqual(activeWork,zero,'unchanged active queue');
    assert.deepEqual(focus,[true,1,2]);assert(same,'search button replaced');
    assert.equal(status,'准备切换章节');
    assert.deepEqual([composing,after],[0,1],'wait for completed IME input');
    // An edit can share a timestamp with an earlier message. Compare the
    // full normalized queue and never commit a status-only update to disk.
    const next=await page.evaluate(()=>{
      const queue=PCP.setAutoPref(queue872(),current690,{off:false,autoPriority441:true});
      receive872({pcp:'wild-lock-status',queue,msg:'已切换模式'});
      return PCP.wildLockQueueNormalize(queue,PCP_APP.data().wild,current690);
    });
    await loc('[data-hunt-priority=auto][aria-pressed=true]').waitFor({state:'attached'});
    assert.deepEqual(await page.evaluate(()=>queue872()),booked);
    const restored=await page.evaluate(queue=>{
      const sync=()=>receive872({pcp:'wild-lock-sync',queue});
      window.fail872='pcp-wild-lock-queue';sync();
      const first=queue872();sync();
      localStorage.removeItem('pcp-wild-lock');reset872();sync();
      const lock=JSON.parse(localStorage.getItem('pcp-wild-lock'));
      return {first,second:queue872(),lock,writes:work872.writes};
    },next);
    assert.deepEqual(restored,{first:booked,second:next,lock:next.items[0],writes:1});
    const still=await page.evaluate(queue=>{
      const late={...queue,edit31:queue.edit31-1,updatedAt:queue.updatedAt+100,items:[]};
      reset872();round872(late);
      receive872({pcp:'wild-lock-status',done:true});
      receive872({pcp:'wild-lock-sync',queue:{...late,edit31:queue.edit31+1}},null);
      return [queue872(),work872.writes];
    },next);
    assert.deepEqual(still,[next,0],'late, old-format or foreign cancellation');
    const closed=await page.evaluate(queue=>{
      const clear={...queue,closed31:queue.edit31+1,items:[]};
      for(const f of storageListeners690)f({pcpWildLockQueue:{newValue:clear}},'local');
      round872(queue);
      return queue872();
    },next);
    await loc('.wq-row.active').waitFor({state:'detached'});
    assert.equal(closed.items.length,0,'stale queue revived a cleared booking');
    assert.equal(closed.closed31,next.edit31+1);
    assert.equal(await page.evaluate(()=>localStorage.getItem('pcp-wild-lock')),null);
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
    return booked.items[0];
  } finally {await page.close()}
}
async function check(browser, w, h, legacy) {
  const {page, fixture, tap, loc, errors} = await openWild(browser,w,h);
  try {
    const notice = loc('[data-wlock-notice]');
    const send = (seed,msg,pcp='wild-lock-sync') => page.evaluate(({seed,msg,pcp})=>{
      const data={pcp,done:true,msg,queue:{v:1,updatedAt:Date.now(),items:[]},
        notice:{kind:'result',msg,seed,checked:true,at:Date.now()}};
      window.dispatchEvent(new MessageEvent('message',{source:window,data}));
    },{seed,msg,pcp});
    await fixture('new');
    await tap('[data-t=wild]:visible');
    await loc('#wildcard').waitFor();
    const started=Date.now();
    if(w===390){
      await page.evaluate(lock=>{
        dispatchEvent(new MessageEvent('message',{source:window,data:{pcp:'wild-lock-sync',lock}}));
      },legacy);
      await loc('.wq-row.active').waitFor();
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pcp-wild-lock')).uid),legacy.uid);
      await page.evaluate(()=>dispatchEvent(new MessageEvent('message',{source:window,data:{pcp:'wild-lock-status',done:true}})));
      await loc('.wq-row.active').waitFor({state:'detached'});
    }
    await send('42:offline','离线样本甲');
    await notice.waitFor();
    assert.match(await notice.innerText(),/离线样本甲/);
    await fixture('other');
    await loc('#wildcard').waitFor();
    assert.equal(await notice.count(),0,'previous trainer result shown after switch');
    await send('42:offline','迟到的样本甲','wild-lock-status');
    assert.equal(await notice.count(),0,'late result shown for another trainer');
    const stored=(seed,msg)=>page.evaluate(({seed,msg})=>{
      for(const cb of storageListeners690)cb({pcpWildLockNotice:{newValue:{seed,msg,at:Date.now(),checked:true,kind:'result'}}},'local');
    },{seed,msg});
    await stored('42:offline','延迟的存储事件');
    assert.equal(await notice.count(),0);
    await stored('53:other','样本乙存储事件');
    await notice.waitFor();
    assert.match(await notice.innerText(),/样本乙存储事件/);
    await fixture('new');
    await send('42:offline','当前样本甲','wild-lock-status');
    await notice.waitFor();
    assert.match(await notice.innerText(),/当前样本甲/);
    await send('53:other','样本乙');
    assert.equal(await notice.count(),0,'foreign sync message');
    await fixture('other');
    await send('53:other','当前样本乙');
    await notice.waitFor();
    assert.match(await notice.innerText(),/当前样本乙/);
    await tap('[data-wlock-notice-x]');
    await notice.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>testStore.pcpWildLockNotice===null),true,'dismissal saved by the panel');
    await fixture('new');
    await tap('.ws-lead [data-wq-add]');await loc('.wq-row.active').waitFor();
    await tap('.wq-row.active [data-wq-del]');await loc('[data-wq-toast]').waitFor();
    await fixture('other');
    assert.equal(await page.locator('[data-wq-toast]').count(),0,'old cancellation notice after switching');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.equal(await page.evaluate(()=>window.saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,h,'trainer switch, delayed status, reverse switch',Date.now()-started,'ms');
  } finally { await page.close(); }
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try { const legacy=await checkSync(browser); for(const [w,h] of [[390,844],[820,1180],[1280,800]]) await check(browser,w,h,legacy); }
  finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
