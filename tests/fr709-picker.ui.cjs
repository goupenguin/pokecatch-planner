'use strict';
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),path=require('node:path');
const {open,inject,scene,receipt,cases,daily}=require('./vx633-all-teamswitch-matrix.test.cjs');
const base=process.argv.includes('--baseline'),shots=process.env.PCP_SHOTS;
async function test(b,engine,kind,w=390,h=844){
  const page=await open(b,w,h);
  try{
    const c=kind==='slowStart'?{...daily,real:true}:kind==='daily'?daily:kind==='league'?cases[5]:cases[4];
    if(kind==='slowStart'){
      const source=require('node:fs').readFileSync('chrome/worker.js','utf8');
      const marker="if(m.t==='friends472'){";
      assert(source.includes(marker));
      await page.route('**/worker.js',r=>r.fulfill({contentType:'text/javascript',
        body:source.replace(marker,marker+'await new Promise(r=>setTimeout(r,16000));')}));
    }
    await page.evaluate(kind=>{
      const a=client633,list=window.Cloud.friends.list;
      window.try709={calls:0,posted:0,ended:0,ready:false,bad:false,early:0};
      delete window.Cloud;
      const late=['cold','daily','league','never','change','close'].includes(kind);
      const display=offers=>{if(a.Cloud.friends.test)a.Cloud.friends.test(offers);else a.Cloud.friends.list=offers};
      if(late)display([]);
      window.late709=late;
      const send=browser.runtime.sendMessage;
      browser.runtime.sendMessage=async msg=>{
        if(msg.pcp!=='readFriends570')return send(msg);
        try709.calls++;
        if(!try709.since)try709.since=Date.now();
        if(kind==='never')return {ok:false};
        if(late)await new Promise(r=>setTimeout(r,kind==='cold'?4200:1650));
        display(list);window.late709=false;try709.ready=true;
        return PCP.friendPage662(msg.owner,'local',a);
      };
      new MutationObserver(()=>{
        const text=document.querySelector('[data-friend472]')?.innerText||'';
        if(late&&!try709.ready&&/暂无可借|已选自有队|没有好友/.test(text))try709.bad=true;
      }).observe(document.body,{childList:true,subtree:true});
    },kind);
    await inject(page,source=>source
      .replace("},30000);\n      getFriendWorker703()",kind==='loadTimeout'?"},430);\n      getFriendWorker703()":"},30000);\n      getFriendWorker703()")
      .replace('function friendRows472(pk){',`function friendRows472(pk){
        if(window.late709){
          // Native list has not rendered yet. No count and no known-empty placeholder.
          pk.querySelector('[data-tab=lend] em')?.remove();pk.querySelector('#evt-lend')?.replaceChildren();
          return [];
        }`)
      .replace('terminate(){},postMessage(msg){',`terminate(){try709.ended++},postMessage(msg){
        if(msg.t==='friends472'){
          const run=++try709.posted;
          if(window.late709)try709.early++;
          const mode=${JSON.stringify(kind)};
          if(mode==='loadTimeout')return;
          if(mode==='invalid'){
            setTimeout(()=>this.onmessage?.({data:{t:'friends472',reqId582:msg.reqId582,result:{team:['unavailable']}}}),40);return;
          }
          if(mode==='partial'){
            setTimeout(()=>this.onmessage?.({data:{t:'friends472',reqId582:msg.reqId582,result:{team:msg.current,retained:true,limited676:true}}}),40);return;
          }
          if(mode==='stale'&&run===2){
            setTimeout(()=>this.onmessage?.({data:{t:'friends472',reqId582:msg.reqId582-1,error:'late'}}),22);
          }
          if(mode==='timeout'||(mode==='retry'||mode==='stale')&&run===1){
            setTimeout(()=>this.onmessage?.({data:{t:'started709',reqId582:msg.reqId582,deadline:Date.now()+120}}),10);return;
          }
          if(mode==='error'){setTimeout(()=>this.onerror?.(new Error('fixture')),30);return}
          if(mode==='coldWorker'&&msg.deadline)throw Error('budget includes startup');
        }`));
    await scene(page,c);
    await page.waitForTimeout(320);
    const before=await page.evaluate(()=>[test633.status(),try709,document.querySelector('[data-friend472]')?.innerText]);
    if(base){
      await page.waitForTimeout(1800);
      const actual=await page.evaluate(()=>[test633.status(),try709,window.post633?.offers]);
      console.log('BASELINE',engine,kind,JSON.stringify(actual));
      assert.equal(actual[0].confirmed||false,false);return;
    }
    if(['cold','daily','league','change','close','never'].includes(kind)){
      assert(!before[0].done&&!before[1].bad,'early exit '+JSON.stringify(before));
      assert.match(before[2]||'',/好友/);
      if(shots&&engine==='chromium'&&kind==='cold')await page.screenshot({path:path.join(shots,'fr709-'+w+'.png')});
    }
    if(kind==='slowStart'){
      const chip=page.locator('[data-friend472]');
      await page.waitForFunction(()=>document.querySelector('[data-friend472]')?.textContent.includes('加载合排数据'));
      await page.waitForTimeout(15100);
      assert.match(await chip.innerText(),/加载合排数据/);
      const v=await receipt(page,c);
      assert.equal(v.post.offers,84);
      assert.equal(v.status.confirmed,true);
    }else if(kind==='change'||kind==='close'){
      await page.evaluate(kind=>{
        if(kind==='close')document.querySelector('#evt-pick.open [data-evt-close]').click();
        else {client633.Game.S.trainer.id++;client633.Game.save();test633.refresh()}
      },kind);
      await page.waitForTimeout(1900);
      assert.equal(await page.evaluate(()=>try709.posted),0);
    }else if(['timeout','never','error','invalid','loadTimeout','partial'].includes(kind)){
      await page.waitForFunction(()=>test633.status().done&&!test633.status().running,null,{timeout:12000});
      const [label,posted]=await page.evaluate(()=>[document.querySelector('[data-friend472]')?.innerText,try709.posted]);
      assert.doesNotMatch(label,/正在/);assert.match(label,kind==='invalid'?/停止合排|保留原队/:/保留原队/);
      if(kind==='loadTimeout')assert.match(label,/数据加载超时/);
      if(kind==='partial')assert.match(label,/比较超时/);
      assert.equal(posted,kind==='never'?0:['timeout','partial'].includes(kind)?2:1);
      assert.equal(await page.locator('#evt-team>.slot[data-uid]:not([data-uid=""])').count(),0);
      assert(await page.locator('[data-pcp-resume]').count());
    }else{
      page.setDefaultTimeout(12000);
      await receipt(page,c);
      const stats=await page.evaluate(()=>try709);
      assert(!stats.bad&&!stats.early);
      assert.equal(stats.posted,['retry','stale'].includes(kind)?2:1);
      if(['cold','daily','league'].includes(kind))assert(stats.calls>=1&&stats.calls<5);
    }
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,kind,w);
  }finally{await page.close()}
}
(async()=>{
 for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[name].launch({headless:true});
  try{
    for(const kind of (process.env.ONLY709?.split(',')||(base?['cold']:['cold','daily','league','change','close','coldWorker','retry','timeout','error','invalid','stale','loadTimeout','partial','never','slowStart'])))await test(b,name,kind);
    if(!base&&!process.env.ONLY709)for(const [w,h] of [[820,1180],[1280,800]])await test(b,name,'cold',w,h)
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
