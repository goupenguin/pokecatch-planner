'use strict';
// Real planner DOM. No external account, connection or game save.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
const book='[data-fold="snipe-book"]',title=book+' > summary',trace='[data-trace-sync]';
async function exercise(b,width,height){
  const {page,fixture,tap,loc,errors}=await openWild(b,width,height);
  const flush=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const count=()=>page.evaluate(()=>[reads864,uses864,pred864,saveWrites]);
  const shot=phase=>process.env.PCP_SHOTS?page.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-'+width+'-864-'+phase+'.png')}):null;
  try{
    await fixture('new');
    await page.evaluate(()=>{
      const owner=PCP.ugOwner(current690);
      window.traceKey864='pcpTrace_'+owner;window.logKey864='pcpSnipeLog_'+owner;
      window.reads864=0;window.uses864=0;window.pred864=0;
      window.send864=changes=>storageListeners690.forEach(fn=>fn(changes,'local'));
      window.remote864={pcpSync:{on:true,relay:true},[traceKey864]:true};
      window.pending864=[];window.defer864=false;
      const uses=PCP.wildUses690,predict=PCP.predictWildRegions,read=browser.storage.local.get;
      PCP.wildUses690=(...args)=>{uses864++;return uses(...args)};
      PCP.predictWildRegions=(...args)=>{pred864++;return predict(...args)};
      window.rows864=Array.from({length:50},(_,i)=>({at:71-i,id:25,when:Date.now()-i*1000,
        place:'离线测试',status:'escaped',report:{encounterCh:1,actualId:25,odds:.15882,steps:[]}}));
      testStore[logKey864]=rows864;
      browser.storage.local.get=async keys=>{
        if(Array.isArray(keys)&&keys.includes('pcpSync')&&keys.some(k=>k.startsWith('pcpTrace_'))){
          reads864++;
          const reply={...remote864};
          if(defer864)await new Promise(res=>pending864.push(res));
          return reply;
        }
        return read(keys);
      };
    });
    await tap('[data-t=wild]:visible');
    await loc('.ws-lead').waitFor();
    await page.waitForFunction(()=>document.querySelector('[data-fold="snipe-book"] > summary')?.textContent.includes('未抓到'));
    await flush();
    assert.equal(await loc(book).locator('.pcp-result').count(),0,'closed book must not build 50 hidden reports');
    const first=await count();
    assert.equal(first[0],0,'consent is only needed when reading the book');
    const search=loc('#wild-search');
    await search.fill('未知图腾');await flush();
    await page.evaluate(()=>{window.input864=document.activeElement;window.results864=document.querySelector('#wild-results')});
    const start=await count();
    for(let i=0;i<4;i++){
      await page.evaluate(()=>send864({pcpPaused:{newValue:false}}));await flush();
    }
    await page.evaluate(()=>send864({[logKey864]:{newValue:[{...rows864[0],status:'missed'},...rows864.slice(1)]}}));
    await flush();
    assert.match(await loc(title).innerText(),/错过或解除/);
    assert.deepEqual(await count(),start,'trace receipts and new records should not redraw the route planner');
    assert.ok(await page.evaluate(()=>document.activeElement===input864&&input864.value==='未知图腾'&&results864===document.querySelector('#wild-results')));
    await search.fill('');await tap(title);
    await loc(trace).waitFor();
    assert.equal(await loc(book).locator('[data-copy-snipe]').count(),50);
    assert.ok(await loc(trace).isChecked());
    assert.match(await loc(book).innerText(),/未抓到 49.*错过或解除 1/s);
    await shot('open');
    const before=await count();
    await page.evaluate(()=>{
      window.firstAction864=document.querySelector('[data-copy-snipe]');
      window.openReport864=firstAction864.closest('details');openReport864.open=true;
      defer864=true;remote864.pcpPaused=true;send864({pcpPaused:{newValue:true}});
      remote864.pcpPaused=false;remote864[traceKey864]=false;send864({[traceKey864]:{newValue:false}});
    });
    await page.waitForFunction(()=>pending864.length===2);
    await page.evaluate(()=>pending864.pop()());await flush();
    await page.evaluate(()=>pending864.pop()());await flush();
    assert.ok(!await loc(trace).isChecked(),'a late reply must not overwrite a newer choice');
    assert.doesNotMatch(await loc(book).innerText(),/插件已暂停/);
    assert.ok(await page.evaluate(()=>firstAction864.isConnected&&openReport864.open));
    assert.deepEqual((await count()).slice(1),before.slice(1));
    await page.evaluate(()=>{defer864=false;remote864.pcpPaused=true;send864({pcpPaused:{newValue:true}})});
    await page.waitForFunction(()=>document.querySelector('[data-fold="snipe-book"]').innerText.includes('插件已暂停'));
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=1,'horizontal overflow '+overflow);
    await tap(title);await flush();
    const closed=await count();
    await page.evaluate(()=>send864({pcpSync:{newValue:{on:false}}}));await flush();
    assert.deepEqual(await count(),closed,'closed book should ignore sync notifications');
    await tap(title);await loc(trace).waitFor();
    await page.evaluate(()=>{defer864=true;remote864[traceKey864]=true;send864({pcpPaused:{newValue:false}})});
    await page.waitForFunction(()=>pending864.length===1);
    await fixture('other');await flush();
    await page.evaluate(()=>{defer864=false;pending864.pop()();send864({[logKey864]:{newValue:rows864}})});
    await page.waitForFunction(()=>document.querySelector('[data-fold="snipe-book"] > summary')?.textContent.includes('等待首次记录'));
    assert.equal(await loc(trace).count(),0,'late reply from the previous trainer');
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'closed 50→0, stable input, newest reply, trainer and no writes',start);
  }finally{await page.close()}
}
(async()=>{
  const b=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await exercise(b,w,h)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
