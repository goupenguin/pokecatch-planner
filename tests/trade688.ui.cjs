'use strict';
// Offline public client, isolated synthetic profile. No posting or game services.
const assert=require('node:assert/strict'),path=require('node:path'),setup=require('./heat515.ui.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {selected}=require('./client673.cjs');
assert(selected,'Set PCP_CLIENT and PCP_DIST633 to the audited local client');
const dlg='#modal-root .ot-pickdlg',bar=dlg+' [data-pcp=want688]',grid=dlg+' .ot-grid';
async function seed(page){
  await page.evaluate(()=>{
    localStorage.setItem('pcpHudMini','1');const a=real440,g=a.Game,s=g.S;
    document.querySelectorAll('.title-fx,#title-screen').forEach(x=>x.remove());
    document.body.classList.remove('titled');
    s.travel.to=[];s.travelTo=[];s.dex={};s.seen={};s.seenShiny={1:true,25:true};
    for(let i=1;i<=151;i++)if(i!==2)s.seen[i]=true;
    s.mons=[1,4,7,9,19,20,25,26,64,65,132,-4,-19,-20,-25,-26,-65,-132].map((i,k)=>{
      const m=g.makeMon(Math.abs(i),66,{shiny:i<0});m.uid=k+1;m.shiny=i<0;
      const d=s.dex[m.id]??={caught:0,n:0};
      d.caught++;if(m.shiny)d.shiny=true;else d.n=1;
      return m;
    });
    s.dex[52]={caught:0,n:1,shiny:true};
    // Let the offline client finish its one-time migration before tracking writes.
    a.Mega.rankBack();g.save();
    const original=PCP.tradeDialog428;
    window.views688=0;
    PCP.tradeDialog428=opts=>{
      window.snapshot688=opts.snapshot;
      const check=PCP.tradeRoom688;
      if(check)PCP.tradeRoom688=(...args)=>{views688++;return check(...args)};
      return original(opts);
    };
  });
}
async function run(browser,width){
  const engine=browser.browserType().name();
  await setup(browser,width,async p=>{
    await p.evaluate(()=>visit515('trade'));
    await p.waitForFunction(()=>window.snapshot688?.()?.mons?.length===18);
    await p.evaluate(()=>{
      const k=real440.CONFIG.SAVE_KEY;
      window.before688=localStorage.getItem(k);window.writes688=0;
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(name,v){if(name===k)writes688++;return write.call(this,name,v)};
    });
    const button=n=>p.locator(bar+' button').nth(n);
    const close=async()=>{await p.locator(dlg+' .dc-x').click();await p.locator(dlg).waitFor({state:'detached'})};
    const select=async kind=>{await p.locator('#trade-root .ot-box.add.'+kind).first().click();await p.locator(dlg).waitFor()};
    const shot=async key=>{
      if(process.env.PCP_SHOTS)await p.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,key].join('-')+'.png'),animations:'disabled'});
    };
    async function check(bright,mask,give=false){
      await p.locator(bar).waitFor({state:'visible'});
      if(mask&2)await p.waitForFunction(()=>views688>0);
      await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
      const info=await p.evaluate(({dlg,bar,grid,bright,mask,give})=>{
        const q=document.querySelector(dlg),h=q.querySelector('.dc-head'),list=document.querySelector(grid);
        const toggle=document.querySelector(bar);
        const hit=n=>{
          const r=n.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&
            n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&(!toggle.contains(n)||n.scrollWidth<=n.clientWidth+1);
        };
        const controls=[...toggle.querySelectorAll('button'),h.querySelector('.dc-x'),q.querySelector('input')];
        const visible=controls.map(hit);
        const g=real440.Game;
        const cells=[...list.querySelectorAll('.ot-cell')],bad=[];
        const giveId=+q.querySelector('.ot-pick-give .ot-box.give img[data-id]')?.dataset.id;
        const outgoing=give?g.S.mons.find(m=>m.id===giveId&&!!m.shiny===bright):null;
        const expected=[[],[],[]],actual=[],counts=[0,0,0];
        for(const cell of cells){
          const id=+cell.querySelector('.ot-box.get img[data-id]')?.dataset.id||0;
          const miss=id&&!(bright?g.shinyGot(id):g.S.dex[id]);
          const plus=id&&!g.tradePreview(id,bright,outgoing?.reg,outgoing?.uid,outgoing?.level)?.dup;
          const r=miss&&(mask&1)?0:plus&&(mask&2)?1:2;
          const own=cell.dataset.pcpWant;
          if(own!==['missing','plus',undefined][r])bad.push([id,own,r]);
          expected[r].push(id);counts[r]++;
          actual.push([cell.offsetTop,cell.offsetLeft,id]);
        }
        const order=actual.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
        return {count:cells.length,bar:document.querySelectorAll(bar).length,
          mask:controls.slice(0,2).reduce((m,b,i)=>m+(b.getAttribute('aria-checked')==='true'?1<<i:0),0),
          right:Math.abs(toggle.getBoundingClientRect().right-h.getBoundingClientRect().right)<220,
          overflow:[q,h,list].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className),
          bad:bad.slice(0,5),visible,counts,ordered:order.join()===expected.flat().join(),
          first:order[0],heads:[list.dataset.pcpMissing,list.dataset.pcpPlus],
          unknown:list.querySelector('.ot-box.unknown')?.closest('button').title};
      },{dlg,bar,grid,bright,mask,give});
      assert.equal(info.bar,1);assert.equal(info.mask,mask);assert(info.count>0);
      assert.deepEqual(info.bad,[],JSON.stringify(info));assert(info.ordered,JSON.stringify(info));
      assert(info.visible.every(Boolean)&&info.right&&!info.overflow.length,JSON.stringify(info));
      if(info.unknown)assert.equal(info.unknown,'???');
      return info;
    }
    for(const bright of [false,true]){
      if(bright)await p.evaluate(()=>{document.querySelector('#screen-trade').scrollTop=0;document.querySelector('#trade-root').scrollTop=0});
      if(bright)await p.locator('#trade-root [data-ot-tab="1"]').first().click();
      await select('get');
      const initial=await check(bright,1);
      assert(initial.count>80&&initial.counts[0]&&initial.counts[2]);
      await shot(bright?'shiny':'normal');
      await p.evaluate(()=>{window.native688=[...document.querySelectorAll('.ot-pickdlg .ot-cell')]});
      await button(1).click();
      await p.locator(grid+'[data-pcp-plus]').waitFor();
      const combined=await check(bright,3);
      assert(combined.counts.every(n=>n>0),JSON.stringify(combined));
      await button(0).click();await check(bright,2);
      await button(1).click();await check(bright,0);
      assert(await p.evaluate(()=>native688.every((n,i)=>n===document.querySelector('.ot-pickdlg .ot-grid').children[i])));
      await button(0).click();await button(1).click();
      const before=await p.evaluate(()=>views688);
      const input=p.locator(dlg+' input[type=search]');
      await input.fill('无此物种688');
      await p.locator(grid+' .ot-empty').waitFor();
      assert.equal(await p.locator(bar).count(),1);
      await input.fill('皮卡丘');
      await p.waitForFunction(()=>document.querySelector('.ot-pickdlg .ot-cell img[data-id="25"]'));
      const searched=await check(bright,3);
      assert(searched.count<initial.count);
      await input.fill('');
      const tier=p.locator(dlg+' .ot-tier').first();
      await tier.click();const filtered=await check(bright,3);assert(filtered.count<initial.count);
      await tier.click();
      await p.evaluate(()=>{for(let i=0;i<20;i++)dispatchEvent(new Event('pcp-save-ready'))});
      assert.equal(await p.evaluate(()=>views688),before,'reuse box index across native redraws');
      await close();await select('get');await check(bright,3);
      await button(1).click();
      const first=p.locator(grid+' [data-pcp-want=missing]').first();
      const id=await first.locator('img[data-id]').first().getAttribute('data-id');
      await first.click();
      await p.locator(dlg+' .ot-pick-give .ot-box.get img[data-id="'+id+'"]').waitFor();
      assert.equal(await p.locator(bar).count(),0,'give chooser untouched');
      await close();
      await select('give');
      assert.equal(await p.locator(bar).count(),0);
      await p.locator(dlg+' .ot-cell:not(.ot-wait)').first().click();
      await p.locator(bar).waitFor();
      await button(1).click();
      await check(bright,3,true);
      await p.locator(grid+' [data-pcp=quote428]').first().waitFor({timeout:5000});
      await shot(bright?'give-shiny':'give-normal');
      await button(1).click();await button(0).click();await check(bright,0,true);
      await button(0).click();await close();
      console.log('PASS',engine,width,bright?'shiny':'normal',combined.counts,'search, tiers, 4 states, return, native selection & quotes');
    }
    assert.deepEqual(await p.evaluate(()=>[writes688,localStorage.getItem(real440.CONFIG.SAVE_KEY)===before688,!!real440.Game.S.tradeOut,real440.Game.S.worldOuts?.length||0]),[0,true,false,0]);
    assert.equal(await p.locator('[data-pcp=want688]').count(),0);
  },seed);
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const browser=await pw[engine].launch({headless:true});
    try{for(const w of process.env.WIDTH688?[+process.env.WIDTH688]:[390,820,1280])await run(browser,w)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
