'use strict';
// Offline synthetic planner. Both releases run the exact same player journeys.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS,base=!!process.env.PCP_BASE837;
async function test(b,width,height){
  const {page,fixture,errors,tap}=await open(b,width,height);
  const go=async(tab,locator)=>{
    await page.evaluate(t=>{
      const btn=document.querySelector('#tabs [data-t="'+t+'"]')||document.querySelector('[data-t="'+t+'"]');
      if(!btn)throw Error('missing target '+t);
      btn.click();
    },tab);
    await page.locator(locator).first().waitFor({state:'visible'});
  };
  const measure=async section=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(170);
    const metrics=await page.evaluate(section=>{
      const root=document.querySelector('#main');
      const visible=n=>n.getClientRects().length&&n.offsetHeight&&
        !(n.matches('summary')?n.parentElement.parentElement:n).closest('details:not([open])');
      const buttons=Array.from(root.querySelectorAll('button,[role=button],summary,input,select')).filter(visible);
      const keys=buttons.filter(n=>n.dataset.t&&n.closest('.home105,.plannerHome782,.cockpit570')).map(n=>n.dataset.t);
      const height=q=>Math.round(root.querySelector(q)?.getBoundingClientRect().height||0);
      const top=q=>Math.round(root.querySelector(q)?.getBoundingClientRect().top||0);
      const overflow=[...root.querySelectorAll('.plannerHome782,.s570-tile,.s570-row,.pen-info767,.pen-aids767,.home105')].filter(n=>visible(n)&&n.scrollWidth>n.clientWidth+2).map(n=>n.className);
      return {section,keys,duplicates:keys.length-new Set(keys).size,buttons:buttons.length,overflow,
        card:height(({home:'.plannerHome782',rem:'.settings570',breed:'.pen-now767'})[section]),
        screen:Math.round(root.scrollHeight),alert:top('#leadmin'),team:top('[data-fold="team"]'),boost:top('[data-s570-boost]')};
    },section);
    console.log(engine,width,JSON.stringify(metrics));
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,engine+'-'+width+'-'+section+'.png'),scale:'css'});
    }
    if(!base)assert.deepEqual(metrics.overflow,[]);
    return metrics;
  };
  try{
    await fixture('new');
    await page.evaluate(()=>{
      const mon=(id,uid,shiny=false,rank=2)=>({id,uid,shiny,rank,level:80,xp:0,reg:'kanto'});
      const now=Date.now(),pen=(m,ext)=>({mon:m,candy:0,...ext});
      const s=PCP.slim({trainer:{since:42,id:'offline'},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},
        team:['lead'],mons:[mon(80,'lead'),mon(385,'wish',true,4)],wildN:5005,mega:{},elite:{},travel:{to:['johto']},
        pension:{supIn:1,pts:44000,egg:3000,laid:44,eggs:[],tick:now,
          mons:[pen(mon(25,'parent',true)),pen(mon(132,'lay'),{sup:1,lay:1}),pen(mon(113,'speed'),{sup:1,at:now}),pen(mon(492,'berry',false,5),{sup:1,at:now})]}},
        {client640:true,client641:true});
      window.s837={...current690,...s,wildPace:current690.wildPace,rst:current690.rst,capture505:current690.capture505};
      PCP_APP.setSnap(s837,'manual');
    });
    await go('home','.home105');
    const home=await measure('home');
    if(!base){
      assert.equal(home.duplicates,0);
      for(const key of ['wild','breed','farm','bosses','mega'])assert(home.keys.includes(key),key);
      assert(home.card<180);
      await tap('.plannerHome782 [data-t=breed]');
      await page.locator('.pen-now767').waitFor();
      await go('home','.home105');
      // A slow read of existing settings may finish after a tap.
      await page.evaluate(()=>{
        const store=browser.storage.local;window.read837=store.get;
        store.get=async keys=>Array.isArray(keys)&&keys.includes('pcpIdleStatus575')?
          new Promise(resolve=>{window.finish837=resolve}):read837(keys);
      });
    }
    await go('rem','.settings570');
    const rem=await measure('rem');
    if(!base){
      assert(rem.card<375);
      assert.equal(await page.locator('[data-fold=tools837]').evaluate(n=>n.open),false);
      await tap('[data-fold=tools837] summary');
      await tap('[data-s570-render=lite]');
      await tap('[data-s570-boost="0"]');
      await page.evaluate(()=>{
        const node=window.active837=document.querySelector('[data-s570-export]');
        node.focus();document.querySelector('[data-s570-prefmsg]').textContent='刚刚导出';
        browser.storage.local.get=read837;
        finish837({pcpRender74:'safe',pcpIdleStatus575:{kind:'ug',status:'running',done:2,total:5}});
      });
      await page.waitForFunction(()=>document.querySelector('[data-s575-idle]')?.textContent.includes('正在算地下'));
      const st=await page.evaluate(()=>{
        const $=s=>document.querySelector(s);
        return [active837===document.activeElement,active837.isConnected,$('[data-fold=tools837]').open,
          $('[data-s570-prefmsg]').textContent,localStorage.getItem('pcp-render74'),testStore.pcpRender74,
          $('[data-s570-render=lite]').getAttribute('aria-pressed'),localStorage.getItem('pcp-game-boost579'),
          $('[data-s570-boost="0"]').getAttribute('aria-pressed')];
      });
      assert.deepEqual(st,[true,true,true,'刚刚导出','lite','lite','true','0','true']);
      const progress=await page.evaluate(()=>{
        const send=value=>storageListeners690.forEach(f=>f({pcpIdleStatus575:{newValue:value}},'local'));
        const node=document.querySelector('[data-s575-idle] small'),owner=node.parentElement;
        const prev=owner.getBoundingClientRect().top;
        const partial={reset:Date.now()+60000,cards843:{bloc:{count:96,total:96},candy:{count:3,total:18}}};
        send({...partial,status:'running',kind:'next-candy'});
        const live=node.textContent;
        send({...partial,status:'paused',kind:'next-candy'});
        return [live,node.textContent,node.isConnected,active837===document.activeElement,
          owner.getBoundingClientRect().top===prev,owner.scrollWidth<=owner.clientWidth+1];
      });
      assert.deepEqual(progress,['明日方块 96/96 · 糖厂 3/18 · 正在算明日糖厂','明日方块 96/96 · 糖厂 3/18 · 已暂停',true,true,true,true]);
      if(shots)await page.screenshot({path:path.join(shots,'night843-'+engine+'-'+width+'.png')});
      await go('home','.home105');
      await go('rem','.settings570');
      assert.equal(await page.locator('[data-s570-boost="0"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('[data-s570-render=lite]').getAttribute('aria-pressed'),'true');
    }
    await go('lv','#main');
    await go('breed','.pen-now767');
    await measure('breed');
    if(!base){
      assert.match(await page.locator('.pen-now767 > h3').textContent(),/现在的蛋.*已占 0\//);
      assert.match(await page.locator('.pen-info767').textContent(),/产蛋位[\s\S]*普通百变怪/);
      assert.match(await page.locator('[data-wish836]').textContent(),/今天可许愿/);
      await page.evaluate(()=>PCP_APP.setSnap({...s837,wishAt836:Date.now(),readAt:Date.now()+1},'manual'));
      await page.waitForFunction(()=>document.querySelector('[data-wish836]')?.textContent.includes('已许愿'));
    }
    if(!base){
      await page.evaluate(()=>PCP_APP.setSnap({...s837,eggs:[{id:25,hatchAt:Date.now()-20,sd:1.3}],readAt:Date.now()+2},'manual'));
      await page.waitForFunction(()=>document.querySelector('.pen-now767 > h3')?.textContent.includes('已占 1/'));
      await go('home','.home105');
      const ready=page.locator('#main :is(.home105,.plannerHome782,.cockpit570) [data-t=breed]:visible');
      assert.equal(await ready.count(),1);
      assert.match(await ready.textContent(),/领取|看蛋/);
      await ready.click();await page.locator('.pen-times767').waitFor();
      assert.match(await page.locator('.pen-times767').textContent(),/产蛋时 ×1.3.*可以领了/);
    }
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(await page.evaluate(()=>[PCP_APP.diagnosticTab(),[...document.querySelectorAll('#tabs [data-t]')].map(x=>x.dataset.t),document.querySelector('#main')?.innerText?.slice(0,250)]),errors);
    throw e;
  }finally{await page.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(b,w,h)}finally{await b.close()}
  console.log('PASS UX837',engine,base?'baseline':'current');
})().catch(e=>{console.error(e);process.exitCode=1});
