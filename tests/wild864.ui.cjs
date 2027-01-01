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
      window.remote864={pcpSync:{on:true,token:'github_pat_'+'w'.repeat(24),repo:'fixture/backup',repoId:234,name:'demo'},[traceKey864]:true};
      window.pending864=[];window.defer864=false;
      window.localWrites864=[];window.messages864=[];
      const write=browser.storage.local.set,send=browser.runtime.sendMessage;
      browser.runtime.sendMessage=async message=>{
        if(message?.pcp==='syncnow')messages864.push(message);
        return send(message);
      };
      browser.storage.local.set=async values=>{
        if(!(traceKey864 in values))return write(values);
        localWrites864.push(values[traceKey864]);
        if(window.reject864)throw Error('offline consent test');
        if(window.waitWrite864)await new Promise(res=>{window.finishWrite864=res});
        Object.assign(remote864,values);
        send864({[traceKey864]:{newValue:values[traceKey864]}});
      };
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied864=text}}});
      const uses=PCP.wildUses690,predict=PCP.predictWildRegions,read=browser.storage.local.get;
      PCP.wildUses690=(...args)=>{uses864++;return uses(...args)};
      PCP.predictWildRegions=(...args)=>{pred864++;return predict(...args)};
      window.rows864=Array.from({length:50},(_,i)=>({at:71-i,id:25,when:Date.now()-i*1000,
        place:'离线测试',status:'escaped',report:{encounterCh:1,actualId:25,odds:.15882,steps:[]}}));
      testStore[logKey864]=rows864;
      browser.storage.local.get=async keys=>{
        if(Array.isArray(keys)&&keys.includes('pcpSync')&&keys.some(k=>k.startsWith('pcpTrace_'))){
          reads864++;
          if(window.rejectGet864)throw Error('offline read test');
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
    await tap('[data-guide105]');await loc('[data-guide105][aria-pressed=true]').waitFor();await flush();
    const guide=await loc(title).evaluate(el=>{
      const rect=el.getBoundingClientRect(),plan=document.querySelector('#v7-mode');
      return {first:rect.bottom<plan.getBoundingClientRect().top,
        visible:rect.top>=0&&rect.bottom<=innerHeight&&el.contains(document.elementFromPoint(rect.left+10,rect.top+rect.height/2))};
    });
    assert.deepEqual(guide,{first:true,visible:true},'show the last result before scheduling');
    assert.match(await loc(title).innerText(),/未抓到/);
    assert.equal(await loc(book).locator('.pcp-result').count(),0);
    await shot('guide');
    await tap('[data-pick-period]');await loc('#wild-search').waitFor();
    assert.equal((await count())[0],0);
    const search=loc('#wild-search');
    await search.fill('未知图腾');await flush();
    await page.evaluate(()=>{window.input864=document.activeElement;window.results864=document.querySelector('#wild-results')});
    const start=await count();
    for(let i=0;i<4;i++){
      await page.evaluate(()=>send864({pcpPaused:{newValue:false}}));await flush();
    }
    await page.evaluate(()=>{
      window.missed864=[{...rows864[0],status:'missed'},...rows864.slice(1)];
      send864({[logKey864]:{newValue:missed864}});
    });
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
    // A late result must keep the selected report, even when it changes rank.
    await page.evaluate(()=>{
      remote864.pcpPaused=false;
      const row={...rows864[0],at:72,id:16,status:'landed'};
      window.more864=[row,...missed864].slice(0,50);
      send864({[logKey864]:{newValue:more864}});
    });
    await flush();
    assert.match(await loc(title).innerText(),/已抓到/);
    assert.ok(await page.evaluate(()=>firstAction864.isConnected&&openReport864.open),'new receipt closed a different report');
    await tap('[data-copy-snipe]:visible');
    assert.match(await page.evaluate(()=>copied864),/#71 皮卡丘/);
    assert.equal(await loc(book).locator('[data-copy-snipe]').count(),50);
    await page.evaluate(()=>send864({[logKey864]:{newValue:[more864[0],{...more864[1],status:'caught'},...more864.slice(2)]}}));
    await flush();
    assert.match(await loc(book+' .pcp-result details[open] pre').innerText(),/#71 皮卡丘.*已捕获/);
    assert.equal(await loc('[data-copy-snipe]:visible').innerText(),'复制本场诊断');
    await page.evaluate(()=>{reject864=true});
    await tap(trace);await flush();
    assert.equal(await loc(trace).isChecked(),false,'declined write must roll back');
    assert.match(await loc(book).innerText(),/未能保存/);
    await page.evaluate(()=>{reject864=false});
    await tap(trace);await flush();
    assert.ok(await loc(trace).isChecked());
    await tap(trace);await flush();
    assert.equal(await loc(trace).isChecked(),false);
    assert.deepEqual(await page.evaluate(()=>[localWrites864,messages864.length]),[[true,true,false],1]);
    await page.evaluate(()=>{rejectGet864=true;send864({pcpSync:{newValue:remote864.pcpSync}})});
    await loc('[data-retry-snipe]').waitFor();
    assert.match(await loc(book).innerText(),/无法读取同步状态/);
    await page.evaluate(()=>{rejectGet864=false});
    await tap('[data-retry-snipe]');await loc(trace).waitFor();
    assert.equal(await loc(trace).isChecked(),false);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=1,'horizontal overflow '+overflow);
    await tap(title);await flush();
    const closed=await count();
    await page.evaluate(()=>send864({pcpSync:{newValue:{on:false}}}));await flush();
    assert.deepEqual(await count(),closed,'closed book should ignore sync notifications');
    await loc(title).press('Enter');await loc(trace).waitFor();
    await tap(title);await flush();
    await tap('[data-find218]:visible');
    await tap('[data-dest2112="wild:results"]');
    await loc(book+'[open]').waitFor();await loc(trace).waitFor();
    await page.evaluate(()=>{waitWrite864=true});
    await tap(trace);
    await page.waitForFunction(()=>!!window.finishWrite864);
    await page.evaluate(()=>{defer864=true;remote864[traceKey864]=true;send864({pcpPaused:{newValue:false}})});
    await page.waitForFunction(()=>pending864.length===1);
    await fixture('other');await flush();
    await page.evaluate(()=>{defer864=false;pending864.pop()();finishWrite864();send864({[logKey864]:{newValue:rows864}})});
    await page.waitForFunction(()=>document.querySelector('[data-fold="snipe-book"] > summary')?.textContent.includes('等待首次记录'));
    assert.equal(await loc(trace).count(),0,'late reply from the previous trainer');
    assert.equal(await page.evaluate(()=>messages864.length),1,'do not start a sync for the previous trainer');
    await tap(title);await flush();
    assert.match(await loc(book).innerText(),/最近 0 条/);
    assert.equal(await loc(book).locator('[data-copy-snipe]').count(),0);
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'closed 50→0, stable input, newest reply, trainer and no writes',start);
  }finally{await page.close()}
}
(async()=>{
  const b=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[380,515],[390,844],[820,1180],[1280,800]])await exercise(b,w,h)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
