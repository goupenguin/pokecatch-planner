'use strict';
// Both screens use the same synthetic trainer. Every expected egg comes from
// a separate replay of the official game, inside its own in-memory sandbox.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_ICONS690='0';
process.env.PCP_CLIENT||='0640';
const {fixture,source}=require('./pen712-confirm.ui.cjs');
const openPanel=require('./wild690.ui.cjs');

async function compare(browser,w,h){
 const engine=browser.browserType().name();
 const n=await fixture(browser,w,h),{page:p,errors}=await openPanel(browser,w,h);
 const box=n.locator('[data-pcp="eggs171"]'),pane=p.locator('[data-breed-lazy=eggs]');
 const shots=process.env.PCP_SHOTS;
 try{
  await n.clock.setFixedTime(await n.evaluate(()=>Date.now()));
  await n.addScriptTag({content:source('save-worker')});
  await n.evaluate(()=>{
    const a=client633,G=a.Game,S=G.S;
    a.STORY.REGIONS[1].open=true;
    S.travel={to:['johto']};
    // Native roam timers can populate the map between two otherwise
    // identical saves. Keep unrelated input fixed for the coins-only test.
    const clock=G.time(),roam=structuredClone(S.roam);
    const helper=(id,shiny=true)=>({mon:{uid:'a'+id,id,rank:5,shiny,level:100,xp:0,reg:'kanto'},sup:1,candy:0});
    const worker={PCP};__pcpCreateSaveProcessor(worker);
    window.stage749=({helperId,shiny=true,stock=0,owner=633,server=false,serial=5,mixed=false,missing=false,occupied=false,confirmed=null,coins=0})=>{
      S.roam=structuredClone(roam);
      S.trainer.id=owner;
      window.Cloud.eggServer=server;
      const parents=[{mon:{uid:'layer',id:25,shiny:true,rank:1,level:82,xp:0,reg:'kanto'},candy:0}];
      if(mixed)parents.push({mon:{...parents[0].mon,id:26,uid:'second',shiny:false},candy:0});
      S.items={'belue-berry':stock};S.money=1000+coins;
      S.pension={laid:serial,egg:190*60000,tick:clock,pts:44000,lvSeen:8,supIn:1,eggs:[],prep:{feed:120000},mons:[...parents,...(missing?[]:[helper(132,shiny)]),...(helperId?[helper(helperId)]:[])]};
      if(occupied)S.pension.eggs.push({uid:'set749',id:172,k:0,sp:2,laidAt:clock,hatchAt:clock+16200000,...(confirmed===null?{}:{so:confirmed})});
      G.save();a.Screens.pension.render();ack712();refresh710();
      const snap=snap712();
      const raw=PCP.slim(saved633(),{});
      snap._sig=worker.__pcpSnapSig(raw);snap._calcSig=worker.__pcpCalcSig(raw);
      const expected=[],rare=[];
      if(!missing&&!server)G.sandbox(structuredClone(S),()=>{
        const pen=G.S.pension;pen.eggs=[];
        for(let i=0;i<24&&expected.length<24;i++){
          pen.tick=G.time()-240*60000;
          G.pensionTick();
          if(!pen.eggs.length)throw Error('official client did not lay');
          for(const egg of pen.eggs){
            for(const e of egg.two?[egg,{...egg,bx:false,...egg.two}]:[egg]){
              expected.push([e.k,G.fixedRoll('egg',e.k)<G.eggRate(e)?'shiny':'normal',e!==egg]);
              if(e.id===17201)rare.push(e.k);
            }
          }
          while(pen.eggs.length){
            const eg=pen.eggs[0],k=eg.k;
            eg.hatchAt=G.time()-1;
            const h=G.hatchEgg(eg.uid);
            if(!h?.mon||h.mon.shiny!==(expected[k-serial][1]==='shiny')||h.mon.id!==eg.id)throw Error('native hatch '+k+' '+JSON.stringify(h));
          }
        }
      });
      return {snap,expected:expected.slice(0,24),rare:rare.filter(k=>k<serial+24)};
    };
  });
  const states=[
   ['basic',{shiny:false}],['shiny',{}],['spiky',{serial:252}],['twins',{helperId:242,serial:252}],['twinStock',{helperId:242,serial:252,stock:2}],['mixed',{helperId:242,mixed:true,serial:252}],
   ['auto',{helperId:492,stock:0}],['stock',{helperId:492,stock:4}],['spent',{helperId:492,stock:0}],['silent0',{helperId:492,serial:0}],['silent1',{helperId:492,serial:0,stock:1}],['silent8',{helperId:492,serial:0,stock:8}],
   ['helperOff',{}],['server',{server:true}],['local',{}],['coins',{coins:1}],['pending',{occupied:true,server:true}],['ordinary',{occupied:true,server:true,confirmed:0}],
   ['resolved',{occupied:true,server:true,confirmed:1}],['resolvedOff',{occupied:true,confirmed:1}],['recordLost',{occupied:true}],['removed',{missing:true}],['owner',{owner:634}],['again',{}]
  ];
  const results=[],mismatches=[];
  let local;
  for(const [label,option] of states){
    const {snap,expected,rare}=await n.evaluate(t=>stage749(t),option);
    if(label==='local')local=snap;
    if(label==='coins'){
      assert.equal(snap.money,local.money+1);
      assert.notEqual(snap._sig,local._sig);
      assert.equal(snap._calcSig===local._calcSig,true,'fixture changed an unrelated calculation input');
    }
    await p.evaluate(s=>PCP_APP.setSnap(s,'live572'),snap);
    if(label==='basic'){
      await p.locator('#tabs button[data-t=lv]').first().click();
      await p.locator('#tabs button[data-t=breed]').first().click();
      await pane.waitFor({state:'attached'});
    }
    if((label==='owner'||label==='again')&&await box.locator('[data-current446]').count())throw Error('stale native owner');
    const expand=async loc=>{if(!await loc.evaluate(d=>d.open))await loc.locator(':scope > summary').evaluate(e=>e.click())};
    await expand(box);
    await n.waitForTimeout(45);
    if(!option.server)await expand(box.locator('details[data-egg-sequence]'));
    await p.waitForTimeout(360);
    if(label==='basic')await expand(pane.locator('details[data-egg-sequence]'));
    if(label==='coins')assert.equal(await p.evaluate(()=>window.oldPanel749?.isConnected),true,'unrelated coins must not repaint');
    if(label==='local')await pane.evaluate(el=>window.oldPanel749=el);
    const read=el=>({
      expanded:!!el.querySelector('details[data-egg-sequence]')?.open,
      known:el.textContent.includes('已记录 ✨ 异色')?'shiny':el.textContent.includes('已记录 普通色')?'normal':null,
      waiting:el.textContent.includes('孵化时揭晓'),
      rows:[...el.querySelectorAll('[data-current446]')].map(t=>[Number(t.parentElement.textContent.match(/#(\d+)/)[1])-1,t.dataset.current446,t.textContent.includes('同窝')]),
      rare:[...el.querySelectorAll('tr[data-pichu303]')].map(t=>Number(t.innerText.match(/#(\d+)/)?.[1]||t.textContent.match(/#(\d+)/)[1])-1),
      auto:!!el.querySelector('[data-auto741]'),unknown:el.textContent.includes('闪光待孵化结算'),
      overflow:el.clientWidth>0&&el.scrollWidth>el.clientWidth+1
    });
    const native=await box.evaluate(read),panel=await pane.evaluate(read);
    if(label==='twinStock'||label==='twins'){
      for(const c of [box,p.locator('.pen-now767')]){
        const fruit=await c.locator('.nest-title767').textContent();
        if(!fruit.includes('背包 '+(option.stock||0)+' 颗'))mismatches.push([label,'stock',fruit]);
      }
    }
    const marks=await n.locator('#pen-eggs [data-pcp-egg-mark]').evaluateAll(all=>all.map(e=>e.dataset.pcpEggMark));
    for(const [screen,info] of Object.entries({native,panel})){
      const bad=[];
      if(['shiny','spiky','twins','stock'].includes(label)&&!info.expanded)bad.push('fold closed on support change');
      if(label==='owner'&&screen==='panel'&&info.expanded)bad.push('fold from other account');
      const known=option.confirmed===1?'shiny':option.confirmed===0?'normal':null;
      if(info.known!==known||!!(option.occupied&&option.server&&!known)!==info.waiting)bad.push('recorded colour');
      if(info.overflow)bad.push('overflow');
      if(info.auto!==(option.helperId===492&&!!option.stock))bad.push('auto');
      if(option.server){
        if(!info.unknown||info.rows.length||marks.some(v=>v.includes('闪'))!==(known==='shiny'))bad.push('server');
        if(option.occupied&&marks[0]!==({normal:'普',shiny:'✨ 闪'}[known]||'待孵化'))bad.push('slot marker');
      }else if(option.missing){
        if(info.rows.length!==24||!info.rows.every(x=>x[1]==='unknown'))bad.push('no parent');
      }else{
        if(expected.length!==24||info.rows.length!==24)bad.push('count '+info.rows.length);
        if(expected.length&&JSON.stringify(info.rows)!==JSON.stringify(expected))bad.push('eggs '+expected.flatMap((r,i)=>JSON.stringify(info.rows[i])===JSON.stringify(r)?[]:[r[0]+1]).join(','));
        if(JSON.stringify(info.rare)!==JSON.stringify(rare))bad.push('rare '+info.rare+' vs '+rare);
      }
      if(bad.length)mismatches.push([label,screen,...bad]);
    }
    if(shots&&['stock','twins','server'].includes(label)){
      for(const [screen,el,pag] of [['native',box,n],['panel',pane,p]]){
        await el.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
        await pag.screenshot({path:path.join(shots,engine+'-'+w+'-'+label+'-'+screen+'.png')});
      }
    }
    if(label==='stock')assert.match(await p.locator('.next105').first().textContent(),/第 1 枚新蛋出异色/);
    if(label==='spiky')assert(rare.length>0);
    if(label==='twins')assert(expected.some(x=>x[2])&&!rare.length);
    results.push([label,native.rows.length,panel.rows.length,marks.join('/')]);
  }
  console.log(engine,w,results.length,'stages',JSON.stringify(mismatches));
  assert.deepEqual(errors,[]);assert.deepEqual(n.errors,[]);assert.equal(await p.evaluate(()=>saveWrites),0);
  assert.deepEqual(mismatches,[]);
 }finally{await p.close();await n.close()}
}
(async()=>{
 for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const browser=await pw[name].launch({headless:true});
  try{for(const size of [[390,844],[820,1180],[1280,800]])await compare(browser,...size)}
  finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
