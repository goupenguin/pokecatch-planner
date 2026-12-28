'use strict';
// Native top bar from the public client, with a controllable browser wake lock.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const sizes=[[390,844],[320,844],[820,1180],[1280,800],[640,390]];
const log=process.env.PCP_QA_668;
async function check(browser,unsupported=false){
  const page=await open(browser,390,844),name=browser.browserType().name();
  const script=path.resolve(__dirname,'../chrome/wake-lock.js');
  const next=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const geometry=()=>page.evaluate(()=>{
    const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom].map(Math.round)};
    const bar=document.querySelector('#topbar'),msg=document.querySelector('[data-pcp=wake-status]');
    const keys=['#trainer-btn .tr-face','#save-btn','#options-btn'];
    const native=keys.map(id=>rect(document.querySelector(id)));
    const targets=keys.slice(1).map(key=>{
      const [l,t,r,b]=rect(document.querySelector(key));
      return Boolean(document.elementFromPoint((l+r)/2,(t+b)/2)?.closest(key));
    });
    let overlap=[];
    if(msg){
      const [l,t,r,b]=rect(msg);
      for(const el of bar.querySelectorAll('button,.side-wallet,.tb-who,.tr-face')){
        const [x,y,u,v]=rect(el);
        if(x<r&&y<b&&l<u&&t<v)overlap.push(el.id||el.className);
      }
    }
    return {native,targets,h:bar.offsetHeight,overlap,overflow:bar.scrollWidth>bar.clientWidth+1,
      count:document.querySelectorAll('[data-pcp=wake-status]').length,
      fit:!!msg&&msg.scrollHeight<=msg.clientHeight+1&&msg.scrollWidth<=msg.clientWidth+1&&msg.clientHeight>0,
      words:msg?.textContent,calls:window.wakeCalls};
  });
  try{
    await page.evaluate(unsupported=>{
      const a=client633;
      window.screen633='underground';
      a.App.refresh=()=>a.Screens.underground.render();
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.Screens.underground.enter();a.Screens.underground.render();
      window.wakeCalls=0;
      Object.defineProperty(navigator,'wakeLock',{configurable:true,value:unsupported?null:{request:async()=>{
        wakeCalls++;
        if(!window.okWake)throw new Error('offline denial');
        const lock=window.lock668=new EventTarget();
        lock.release=async()=>{lock.dispatchEvent(new Event('release'))};
        return lock;
      }}});
    },unsupported);
    const reference=[];
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});await next();reference.push(await geometry());
    }
    await page.setViewportSize({width:390,height:844});
    for(const f of require('../chrome/manifest.json').content_scripts[0].js)
      await page.addScriptTag({path:path.resolve(__dirname,'../chrome',f)});
    const msg=page.locator('[data-pcp=wake-status]');
    await msg.waitFor();
    await page.locator('[data-pcp-maximize] select').first().waitFor({state:'attached'});
    for(const [index,[width,height]] of sizes.entries()){
      await page.setViewportSize({width,height});await next();
      const g=await geometry();
      assert.match(g.words,unsupported?/不支持/:/拒绝/);
      assert.equal(g.count,1);
      assert.equal(g.fit,true,name+' '+width+' text clipped');
      assert.deepEqual(g.overlap,[],name+' '+width+' covers '+g.overlap);
      assert.equal(g.overflow,false);
      assert.deepEqual(g.targets,[true,true],name+' '+width+' native action hit test');
      assert.deepEqual(g.native,reference[index].native,name+' '+width+' moved native buttons');
      assert.equal(g.h,reference[index].h);
      if(log&&!unsupported){
        fs.mkdirSync(log,{recursive:true});
        await page.screenshot({path:path.join(log,'wake-'+name+'-'+width+'.png')});
      }
    }
    const before=await geometry();
    await page.addScriptTag({path:script});
    await next();
    const after=await geometry();
    assert.equal(after.count,1);
    assert.equal(after.calls,before.calls);
    if(!unsupported){
      await page.evaluate(()=>{window.okWake=true;dispatchEvent(new Event('focus'))});
      await msg.waitFor({state:'hidden'});
      assert.equal(await page.evaluate(()=>wakeCalls),2);
      await page.evaluate(async()=>{await lock668.release();await Promise.resolve();await lock668.release()});
      await msg.waitFor();
      const revoked=await geometry();
      assert.match(revoked.words,/中断/);
      assert.deepEqual(revoked.overlap,[]);
    }
    assert.deepEqual(page.errors,[]);
    console.log('PASS PLAN668',name,unsupported?'unsupported':'denial and recovery','5 sizes, no covered icons, same native positions, no extra requests');
  }finally{await page.close()}
}
async function lateBar(browser){
  const page=await open(browser,390,844);
  try{
    await page.evaluate(()=>{
      window.shell668=document.querySelector('#app');
      shell668.remove();
      Object.defineProperty(navigator,'wakeLock',{configurable:true,value:null});
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../chrome/wake-lock.js')});
    const msg=page.locator('[data-pcp=wake-status]');
    await msg.waitFor();
    assert.match(await msg.innerText(),/不支持/);
    await page.evaluate(()=>document.body.prepend(shell668));
    assert.equal(await msg.evaluate(n=>n.nextElementSibling?.classList.contains('tb-acts')),true,'late top bar');
    assert.equal(await msg.count(),1);
    assert.match(await msg.innerText(),/不支持/);
    await page.evaluate(()=>dispatchEvent(new Event('pcp-wake-replace')));
    assert.equal(await msg.count(),0);
    await page.evaluate(()=>shell668.remove());
    await page.addScriptTag({path:path.resolve(__dirname,'../chrome/wake-lock.js')});
    await msg.waitFor();
    await page.evaluate(()=>{
      dispatchEvent(new Event('pcp-wake-replace'));
      document.body.prepend(shell668);
    });
    assert.equal(await msg.count(),0,'disposed observer must not reattach a stale warning');
    assert.deepEqual(page.errors,[]);
    console.log('PASS PLAN668',browser.browserType().name(),'late native bar and disposal');
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const b=await play[engine].launch({headless:true});
    try{await lateBar(b);await check(b);await check(b,true)}finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
