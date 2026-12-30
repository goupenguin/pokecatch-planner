'use strict';
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium',source=process.argv[3]||'working';
const viewport=Number(process.argv[4]||390),shots=process.env.PCP_SHOTS651;
const toolsOpen=process.argv[5]==='tools';
if(source!=='working')process.env.CHROME515=source;
(async()=>{
 const browser=await play[engine].launch();
 try{
  await setup(browser,viewport,async page=>{
   // This suite exercises both expanded layouts. Open the temporary team
   // clock first, as a player would. HUD694 covers the default placement.
   const clock=page.locator('[data-pcp=minbar].mini .pcp-mini-time');
   if(source==='working'){
     await clock.waitFor({state:'visible'});
     await clock.click();
   }
   await page.waitForFunction(()=>window.__pcpWild?.next&&document.querySelector('[data-pcp=wildmod] b'));
   await page.waitForTimeout(2900);
   const bar=page.locator('[data-pcp=minbar]');
   const compact=toolsOpen?'0':'1';
   if(await bar.getAttribute('data-compact')!==compact){
     await bar.locator('[data-pcp=hud-more]').evaluate(b=>b.click());
     await page.waitForFunction(wanted=>document.querySelector('[data-pcp=minbar]')?.dataset.compact===wanted,compact);
     await page.waitForTimeout(100);
   }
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
    const fmt=[],ms=[],changes=[];
    const toggle=line.querySelector('[data-pcp=wgrid-toggle]');
    const toggleObserver=new MutationObserver(entries=>changes.push(...entries));
    if(toggle)toggleObserver.observe(toggle,{attributes:true,subtree:true,childList:true,characterData:true});
    let reads=0;
    const width=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'offsetWidth').get;
    Object.defineProperty(line,'offsetWidth',{configurable:true,get(){reads++;return width.call(this)}});
    const position=[line.style.left,line.style.top];
    for(let j=0;j<16;j++){
      const left=9016-j;
      const w=window.__pcpWild={...window.__pcpWild,next:{...window.__pcpWild.next,left}};
      window.__pcpWildSig=JSON.stringify([w.next,w.cur,w.up]);
      const st=performance.now();
      window.__pcpBarRefresh();
      await new Promise(requestAnimationFrame);
      ms.push(+(performance.now()-st).toFixed(2));
      fmt.push(wild.textContent.includes(String(left)));
    }
    const c=line.getBoundingClientRect();
    const controls=[...document.querySelectorAll('#screen-team button,#screen-team input,#screen-team select,#side button,#side a')];
    const covered=controls.filter(el=>{
      if(el.closest('#pc-grid,#dex-grid,[data-pcp=minbar]'))return false;
      const r=el.getBoundingClientRect();
      return r.width&&r.height&&r.left<c.right&&c.left<r.right&&r.top<c.bottom&&c.top<r.bottom;
    }).map(el=>el.id||el.dataset.pcp||el.className);
    mod.disconnect();
    toggleObserver.disconnect();
    delete line.offsetWidth;
    return {reads,covered,position,final:[line.style.left,line.style.top],visible,same:first===wild.firstElementChild,live:fmt.filter(Boolean).length,dom,toggleWrites:toggle?changes.length:null,time:ms.reduce((a,b)=>a+b,0),height:c.height,overflow:c.right-innerWidth};
   });
   const after=await metrics();
   const stat=Object.fromEntries(Object.keys(after).filter(k=>/(RecalcStyle|Layout|Task|Script)(Duration|Count)$/.test(k)).map(k=>[k,+(after[k]-before[k]).toFixed(4)]));
   console.log(JSON.stringify({source,engine,expanded,...result,...stat}));
   assert.equal(result.live,16);
   assert.equal(result.visible,expanded);
   assert(result.overflow<=0&&result.height>0);
   if(source==='working'){
     assert.deepEqual(result.covered,[],'keep team and navigation controls clear');
     assert.equal(result.same,true);
     if(toolsOpen)assert.equal(result.toggleWrites,0,'leave unchanged wild buttons intact');
     if(!expanded){
       assert.deepEqual(result.position,result.final);
       // Initial paint, the 20s placement expiry or a minute rollover can
       // trigger an independent layout, but a hidden text tick must not.
       assert.ok(result.reads<=2,'avoid measuring the bar for each hidden counter');
     }
     assert.equal(result.dom['pcp-wildmod:childList']||0,0);
     assert.equal(result.dom['pcp-wildmod:data-sig']||0,0);
   }
   if(shots)await page.screenshot({path:require('node:path').join(shots,engine+'-'+viewport+'-'+(toolsOpen?'tools-':'')+(expanded?'open':'closed')+'.png')});
   if(toolsOpen&&source==='working'&&expanded&&viewport===820){
     for(const selector of ['#pc-search','#guide-btn','#side .side-disc']){
       await page.locator(selector).click({trial:true,timeout:2200});
     }
     const fit=await bar.evaluate(async line=>{
       const read=()=>[line.style.left,line.style.top,line.offsetHeight,line.style.maxHeight];
       const initial=read();
       for(let i=0;i<3;i++){
         window.dispatchEvent(new Event('pcp-panel140'));
         await new Promise(requestAnimationFrame);
       }
       const before=line.scrollTop;
       line.scrollTop=line.scrollHeight;
       const scrollable=line.scrollTop>0;
       line.scrollTop=before;
       return {initial,final:read(),scrollable};
     });
     assert.deepEqual(fit.final,fit.initial,'repeated placement remains stable');
     assert.ok(fit.scrollable,'all expanded content remains reachable');
   }
   if(!expanded&&source==='working'){
    // Updating the footer in the very same render must invalidate geometry.
    const changed=await page.evaluate(async()=>{
      const bar=document.querySelector('[data-pcp=minbar]'),original=window.__pcpEnsureFoot;
      const width=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'offsetWidth').get;
      let reads=0;
      const extra=document.createElement('button');
      extra.textContent='test';
      try{
        Object.defineProperty(bar,'offsetWidth',{configurable:true,get(){reads++;return width.call(this)}});
        window.__pcpEnsureFoot=line=>{original(line);line.querySelector('[data-pcp=foot]').append(extra)};
        window.__pcpWildSig+=':changed';window.__pcpBarRefresh();
        await new Promise(requestAnimationFrame);
        return extra.isConnected&&reads>0;
      }finally{extra.remove();delete bar.offsetWidth;window.__pcpEnsureFoot=original}
    });
    assert.equal(changed,true,'visible footer change still measured');
   }
   console.log('PASS HUD counter',engine,viewport,expanded?'open':'closed',result.live);
   }
   if(source==='working'){
    // Native re-render: the panel can be positioned before the lead button mounts.
    await page.evaluate(()=>{
      const sum=document.querySelector('#team-sum'),next=sum.cloneNode(true);
      next.querySelector('[data-pcp=lead503]').remove();
      sum.replaceWith(next);
      window.dispatchEvent(new Event('pcp-panel140'));
    });
    const lead=page.locator('#team-sum [data-pcp=lead503]');
    await lead.waitFor({state:'visible'});
    await lead.click({trial:true,timeout:1800});
    await bar.locator('[data-pcp=hud-count]').evaluate(b=>b.click());
    await page.waitForFunction(()=>!document.querySelector('[data-pcp=wildmod]')?.offsetWidth);
    // A wrapped search row plus the new filters can also need a limit in
    // medium mode. Verify the buttons remain accessible, and that the limit
    // actually goes away when the viewport has room again.
    if(await bar.evaluate(el=>!!el.style.maxHeight)){
      assert(await bar.evaluate(el=>el.scrollHeight>el.clientHeight),'automatic cap only when content overflows');
      await page.locator('[data-qtab679=surplus]').click({trial:true,timeout:2000});
      const original=page.viewportSize();
      await page.setViewportSize({width:original.width,height:original.height+900});
      await page.waitForFunction(()=>!document.querySelector('[data-pcp=minbar]')?.style.maxHeight);
      assert.equal(await bar.evaluate(el=>el.style.maxHeight),'','release the automatic height limit');
      await page.setViewportSize(original);
    }
    await lead.click({trial:true,timeout:1800});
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
   if(toolsOpen&&source==='working'){
     const grid=await page.evaluate(()=>{
       const line=document.createElement('div'),foot=document.createElement('div');
       foot.dataset.pcp='foot';line.append(foot);
       const old=window.__pcpWild,pref=localStorage.getItem('pcpWGridFold');
       const observer=new MutationObserver(()=>{});
       try{
         const paint=()=>window.__pcpPaintWildGrid(line);
         const state=el=>[el.textContent,el.title,el.getAttribute('aria-expanded')];
         localStorage.setItem('pcpWGridFold','1');
         window.__pcpWild={upDeferred583:true};paint();
         const button=foot.querySelector('[data-pcp=wgrid-toggle]');
         const folded=state(button);
         observer.observe(line,{attributes:true,childList:true,subtree:true,characterData:true});
         paint();
         const unchanged=observer.takeRecords().length;
         localStorage.setItem('pcpWGridFold','0');
         window.__pcpWild={up:[{step:1,id:25}]};paint();
         const open=state(button);
         window.__pcpWild={};paint();
         return [folded,unchanged,open,foot.children.length];
       }finally{
         observer.disconnect();window.__pcpWild=old;
         if(pref===null)localStorage.removeItem('pcpWGridFold');else localStorage.setItem('pcpWGridFold',pref);
       }
     });
     assert.deepEqual(grid,[['野生 ▸','展开接下来的野生','false'],0,['野生 ▾','收起接下来的野生','true'],0]);
   }
  });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
