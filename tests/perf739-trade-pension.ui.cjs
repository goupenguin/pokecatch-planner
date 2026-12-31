'use strict';
const assert=require('node:assert/strict');
require('./page407.cjs')(async(page,errors)=>{
  await page.evaluate(()=>{
    const screen=document.createElement('div');
    screen.id='screen-pension';screen.style.paddingTop='94px';
    screen.innerHTML='<div class="pen-panel"><div class="pen-top"></div></div><div id="pen-pc"><div class="pc-sticky"><input id="pc-search"></div></div>';
    document.body.appendChild(screen);
    window.calls739={};
    const watch=(obj,key,alias)=>{
      const f=obj[key];
      obj[key]=function(...a){
        calls739[alias]=(calls739[alias]||0)+1;
        return f.apply(this,a);
      };
    };
    watch(PCP.pichu,'nursery422','nursery');
    watch(PCP,'pickPensionDitto678','ditto');
    watch(PCP,'pickPensionLevelers678','levelers');
    watch(PCP,'pickPensionShinyParents679','shiny');
    watch(PCP,'pensionKey528','etaKey');
    watch(PCP,'pensionEstimates','eta');
    mock.pension={pts:2500,lvSeen:4,supIn:1,mons:[],eggs:[],tick:Date.now(),egg:0,laid:0};
    mock.mons[1].xp=1000;
    mock.mons.push({uid:31,id:132,level:82,rank:3,shiny:true});
    for(let n=32;n<=1544;n++)mock.mons.push({uid:n,id:n%719+1,level:n%29+70,rank:n%5,shiny:n%7===0});
    window.saves739=0;
    addEventListener('pcp-save-ready',()=>saves739++);
    screen.classList.add('active');store161();dispatchEvent(new Event('pageshow'));
  });
  await page.waitForSelector('[data-pcp-pen-shiny679]');
  await page.waitForSelector('[data-pcp-pen-preview678]');
  await page.waitForTimeout(250);
  const start=await page.evaluate(()=>{
    const result={...calls739};
    window.pen739=document.querySelector('[data-pcp="pension-eta"]');
    window.element739=pen739.querySelector('[data-pcp-pen-shiny679]');
    window.initial739=pen739.innerHTML;
    window.rewrites739=0;
    new MutationObserver(ms=>rewrites739+=ms.length).observe(pen739,{childList:true,subtree:true});
    calls739={};
    return result;
  });
  for (const key of ['nursery','ditto','levelers','shiny'])assert.ok(start[key]>0,key+' did not run');
  const update=async kind=>{
    const count=await page.evaluate(kind=>{
      const n=saves739;
      if(kind==='money')mock.money=(mock.money||0)+100;
      if(kind==='time')mock.updatedAt=(mock.updatedAt||Date.now())+1000;
      if(kind==='xp')mock.mons[1].xp+=4;
      if(kind==='battle')mock.stats.battles++;
      if(kind==='level')mock.mons[111].level=99;
      if(kind==='resident')mock.pension.mons.push({mon:{uid:6201,id:25,level:85,rank:1,xp:5},at:Date.now()});
      if(kind==='residentXp')mock.pension.mons[0].mon.xp+=7;
      if(kind==='parent')mock.mons[35].noEgg=true;
      if(kind==='dex')mock.dex={25:{caught:1,shiny:1},172:{caught:1,shiny:1}};
      if(kind==='team')mock.team=[31,2,3,4,5,6];
      if(kind==='egg')mock.pension.eggs.push({id:172,laidAt:Date.now(),hatchAt:Date.now()+100000,shiny:false});
      if(kind==='owner')mock.trainer.id++;
      store161();dispatchEvent(new Event('pageshow'));return n;
    },kind);
    await page.waitForFunction(prev=>saves739>prev, count,{timeout:3500});
    return page.evaluate(()=>({calls:{...calls739},writes:rewrites739,same:pen739.innerHTML===initial739&&element739.isConnected}));
  };
  const quiet=['money','time','battle','xp','money','time','battle','xp'];
  for (const kind of quiet)assert.deepEqual(await update(kind),{calls:{},writes:0,same:true},kind);
  const changes=['level','team','egg','parent','dex','owner','resident'];
  let n=0;
  for(const kind of changes){
    const {calls}=await update(kind);
    n++;
    for(const key of ['nursery','ditto','levelers','shiny'])assert.equal(calls[key],n,key+' '+kind);
  }
  await page.click('[data-pcp-pen-toggle]');
  await page.waitForFunction(()=>calls739.eta>0);
  const before=await page.evaluate(()=>({...calls739}));
  const after=await update('residentXp');
  assert.equal(after.calls.eta,before.eta+1,'resident XP must update the countdown');
  assert.equal(after.calls.shiny,before.shiny,'resident XP must not rescore parents');
  console.log('PASS PERF739',process.env.ENGINE407||'chromium','1544 box members, 4 selectors:',quiet.length,'warm hits each, zero rescans or DOM writes;',n,'invalidations each; resident XP updated ETA only');
  assert.deepEqual(errors,[]);
},{economy:false}).catch(e=>{console.error(e);process.exitCode=1});
