'use strict';
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium',source=process.argv[3]||'working';
if(source!=='working')process.env.CHROME515=source;
(async()=>{
 const browser=await play[engine].launch();
 try{
  await setup(browser,390,async page=>{
   await page.waitForFunction(()=>window.__pcpWild?.next&&document.querySelector('[data-pcp=wildmod] b'));
   await page.waitForTimeout(2900);
   const cdp=engine==='chromium'?await page.context().newCDPSession(page):null;
   if(cdp){
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   }
   const metrics=async()=>!cdp?{}:Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
   for(const expanded of [false,true]){
   if(expanded){
    await page.locator('[data-pcp=hud-count]').evaluate(b=>b.click());
    await page.waitForFunction(()=>document.querySelector('[data-pcp=wildmod]')?.offsetWidth>0);
    await page.waitForTimeout(90);
   }
   const before=await metrics();
   const result=await page.evaluate(async()=>{
    const line=document.querySelector('[data-pcp=minbar]'),wild=line.querySelector('[data-pcp=wildmod]'),dom={};
    const mod=new MutationObserver(list=>{for(const r of list){
      const name=(r.target.className||r.target.nodeName)+':'+(r.attributeName||r.type);
      dom[name]=(dom[name]||0)+1;
    }});
    mod.observe(line,{subtree:true,attributes:true,characterData:true,childList:true});
    const first=wild.firstElementChild,visible=!!wild.offsetWidth;
    const fmt=[],ms=[];
    let reads=0;
    const width=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'offsetWidth').get;
    Object.defineProperty(line,'offsetWidth',{configurable:true,get(){reads++;return width.call(this)}});
    const position=[line.style.left,line.style.top];
    const redraws=[];
    for(let j=0;j<16;j++){
      const left=9016-j,previous=reads;
      const w=window.__pcpWild={...window.__pcpWild,next:{...window.__pcpWild.next,left}};
      window.__pcpWildSig=JSON.stringify([w.next,w.cur,w.up]);
      const st=performance.now();
      window.__pcpBarRefresh();
      await new Promise(requestAnimationFrame);
      ms.push(+(performance.now()-st).toFixed(2));
      fmt.push(wild.textContent.includes(String(left)));
      redraws.push(reads-previous);
    }
    const c=line.getBoundingClientRect();
    mod.disconnect();
    delete line.offsetWidth;
    return {reads,redraws,position,final:[line.style.left,line.style.top],visible,same:first===wild.firstElementChild,live:fmt.filter(Boolean).length,dom,time:ms.reduce((a,b)=>a+b,0),height:c.height,overflow:c.right-innerWidth};
   });
   const after=await metrics();
   const stat=Object.fromEntries(Object.keys(after).filter(k=>/(RecalcStyle|Layout|Task|Script)(Duration|Count)$/.test(k)).map(k=>[k,+(after[k]-before[k]).toFixed(4)]));
   console.log(JSON.stringify({source,engine,expanded,...result,...stat}));
   assert.equal(result.live,16);
   assert.equal(result.visible,expanded);
   assert(result.overflow<=0&&result.height>0);
   if(source==='working'){
     assert.equal(result.same,true);
     if(!expanded){
       assert.deepEqual(result.position,result.final);
       // Initial paint, the 20s placement expiry or a minute rollover can
       // trigger an independent layout, but a hidden text tick must not.
       assert.ok(result.reads<=2,'avoid measuring the bar for each hidden counter');
     }
     assert.equal(result.dom['pcp-wildmod:childList']||0,0);
     assert.equal(result.dom['pcp-wildmod:data-sig']||0,0);
   }
   console.log('PASS HUD counter',engine,expanded?'open':'closed',result.live);
   }
   const guarded=await page.evaluate(()=>{
     const line=document.querySelector('[data-pcp=minbar]');
     const original=window.__pcpWildLockOn;
     window.__pcpWildLockOn=()=>true;__pcpPaintWildMod(line);
     const removed=!line.querySelector('[data-pcp=wildmod]');
     window.__pcpWildLockOn=original;__pcpPaintWildMod(line);
     return [removed,!!line.querySelector('[data-pcp=wildmod] b')];
   });
   assert.deepEqual(guarded,[true,true]);
  });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
