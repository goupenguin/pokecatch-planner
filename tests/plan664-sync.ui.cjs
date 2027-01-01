'use strict';
// Only mock settings, synthetic errors and local screenshots. Never use a live profile.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),path=require('node:path'),fs=require('node:fs');
const dir=process.env.PCP_QA_664;
async function run(browser,width,height,relay){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[],label=browser.browserType().name();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><p><span id="ver">v</span></p>'}));
  await page.goto('https://fixture.invalid/#pair');
  await page.addStyleTag({path:'chrome/style.css'});
  await page.evaluate(relay=>{
    window.PCR={norm:o=>o||{}};
    const state=window.state664={pcpSync:relay?{relay:'a'.repeat(24),on:true,name:'山<b> & 海'}:{token:'github_pat_'+'b'.repeat(32),repo:'fixture/backup',repoId:234,on:true,name:'小熊'},
      pcpSyncState:{okAt:1000,errAt:2000,err:'relay 503 private-message'}};
    const listeners=[];window.requests=0;window.largeReads=0;
    const runtime={id:'test',onMessage:{addListener(){}},getManifest:()=>({permissions:['https://fixture.test/pcp-sync/v1/*'],version:'6.5.14'}),
      sendMessage:async msg=>{
        if(msg.pcp==='checkRepo884')return {status:'verified',repoId:234};
        if(msg.pcp!=='syncnow')return;
        requests++;
        if(!msg.receipt664)return;
        if(window.delay664)return new Promise(r=>window.finish664=r);
        return {sync664:window.code664};
      }};
    const local={
      get:async k=>{const fields=[].concat(k);if(fields.includes('pcpSyncState'))largeReads++;
        return structuredClone(Object.fromEntries(fields.map(key=>[key,state[key]])))},
      set:async o=>{
        const changes=Object.fromEntries(Object.keys(o).map(k=>[k,{oldValue:state[k],newValue:o[k]}]));
        Object.assign(state,structuredClone(o));
        setTimeout(()=>listeners.forEach(f=>f(changes,'local')),0);
      }
    };
    window.signal664=st=>{const oldValue=state.pcpSyncState;state.pcpSyncState=st;for(const f of listeners)f({pcpSyncState:{oldValue,newValue:st}},'local')};
    window.browser={runtime,permissions:{request:async()=>true},storage:{local,onChanged:{addListener(f){listeners.push(f)}}}};
  },relay);
  await page.addScriptTag({path:'chrome/sync-targets.js'});
  await page.addScriptTag({path:'chrome/glue.js'});
  const msg=page.locator('#pairmsg'),now=page.locator('#pairnow'),badge=page.locator('#syncst');
  await now.waitFor();
  await badge.waitFor();
  assert.match(await page.locator('#pairbox').innerText(),/30 分钟.*空闲计算/);
  if(relay)assert((await page.locator('#pairbox').innerText()).includes('山<b> & 海'),'name must be treated as text');
  assert.equal(await page.locator('#pairbox p b').count(),0);
  assert(!/private-message|a{24}|b{32}/.test(await page.locator('#pairbox').innerText()));
  assert(!/private-message/.test(await badge.getAttribute('title')));
  assert.match(await msg.innerText(),/503|暂时/);
  assert(await page.evaluate(()=>[...document.querySelectorAll('.pairin,.pairbtns,#pairmsg')].every(n=>n.scrollWidth<=n.clientWidth+1)));
  if(dir){fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,label+'-'+width+'-'+(relay?'relay':'local')+'.png')})}
  const reads=await page.evaluate(()=>largeReads);
  await page.evaluate(()=>{for(let i=0;i<30;i++)signal664({okAt:5000+i,base:{mons:[]}})});
  await page.waitForFunction(()=>document.querySelector('#syncst').textContent.includes('已同步'));
  assert(!/503|没成功/.test(await msg.innerText()),'old error visible after automatic recovery');
  assert.equal(await page.evaluate(()=>largeReads),reads,'storage change already includes the receipt');
  for(const [code,pattern] of Object.entries({done:/同步成功/,unchanged:/没有变化/,off:/打开同步/,busy:/进行中/,empty:/读到存档/,local:/本机/,paused:/暂停/,offline:/联网|网络/,failed:/没成功/,cancelled:/取消/})){
    await page.evaluate(c=>window.code664=c,code);
    await now.click();
    await page.waitForFunction(()=>!document.querySelector('#pairnow').disabled);
    assert.match(await msg.innerText(),pattern,code);
  }
  if(!relay){
    await page.locator('#pairname').fill('改名后');
    await page.locator('#pairsave').click();
    await page.waitForFunction(()=>state664.pcpSync.name==='改名后');
    await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,0)));
    assert.equal(await page.locator('#pairbox').count(),1);
  }
  await page.evaluate(()=>{window.delay664=true;window.previous664=requests;for(let i=0;i<3;i++)document.querySelector('#pairnow').click()});
  assert.equal(await page.evaluate(()=>requests-previous664),1);
  assert(await now.isDisabled());
  if(relay){
    await page.locator('#rlon').click();
    await page.waitForFunction(()=>!state664.pcpSync.on);
    await page.evaluate(()=>finish664({sync664:'done'}));
    assert.match(await msg.innerText(),/已关闭/);
  }else{
    await page.locator('#pairclose').click();await page.evaluate(()=>finish664({sync664:'done'}));
    assert.equal(await page.locator('#pairbox').count(),0);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',label,width,relay?'relay':'local','10 receipts, no stale overwrite, redacted errors, 30 updates without rereads');
}
(async()=>{for(const engine of [pw.chromium,pw.firefox]){
  const b=await engine.launch();
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])for(const r of [true,false])await run(b,w,h,r)}
  finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
