'use strict';
// Every page runs in a new, intercepted test profile. Only the official
// client creates/saves this synthetic trainer. No account or external server.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
process.env.PCP_CLIENT??='0640';
process.env.REF515='working';process.env.BOX515='8';
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',width=+(process.env.WIDTH742||390);
const dir=path.resolve(process.env.CHROME515||'chrome');
global.self=global;require(path.join(dir,'core.js'));require(path.join(dir,'tower.js'));
async function seed(p,kind){
  await p.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body:
    fs.readFileSync(path.join(dir,'planner.html'),'utf8').replace('<head>','<head><script>window.browser=parent.browser</script>')}));
  await p.evaluate(kind=>{
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    const a=real440,g=a.Game,s=g.S,t=a.Tower,week=t.weekKey();
    const panel=kind.startsWith('panel'),held=['fast','manual','account','race'].includes(kind);
    const count=kind==='loss'?310:10;
    s.adv.badges.push('Maître Hoenn');s.adv.chapter=83;s.adv.unlocked=101;
    s.tower={best:{week,floor:count,ms:90000},top:count,paid:{[week]:count}};
    s.autoSwitch=panel||kind==='enabled';
    const ids=[10,13,150,384,382,383];
    if(kind==='occupied'||kind==='partial'||panel)ids.push(25,6,149,94,493,49301);
    s.mons=ids.map((id,j)=>({...g.makeMon(id,kind==='partial'&&j>1?25:100,{shiny:!!(j%2)}),uid:j+1,
      rank:panel&&j>6?3:5,taste:{up:{spa:12},h:'atk'}}));
    if(kind==='occupied'){
      const [child,under]=s.mons.splice(8,2);
      s.pension={mons:[{mon:child}],eggs:[]};
      s.under.slots=[{bay:0,from:1,mons:[under,{...under,id:249,uid:'f:test',lent:{from:1,u:'test'}}]}];
    }
    s.team=s.mons.slice(0,6).map(m=>m.uid);
    s.dex={};for(const m of s.mons)if(m.shiny)s.dex[m.id]={shiny:true,caught:1};
    s.lastTick=Date.now();
    const audit=window.audit742={options:0,toggles:0,start:0,writes:0,asked:0,done:0,holds:[],held,pairs:[],panel:0,
      ordinary:s.team.slice(),owner:s.trainer.id};
    if(kind==='active'||kind==='panel-live'){
      t.newRun().floor=201;
      if(!a.Adventure.startTower(true))throw Error('official fixture did not start');
      a.Adventure.tick();
    }
    g.save();
    document.querySelector('#options-btn').onclick=()=>{audit.options++;a.Options.open()};
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-sw="autoswitch"]'))audit.toggles++;
      if(e.target.closest('[data-tw-go]'))audit.start++;
    },true);
    const original=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...args){
      if(m.kind==='tower'&&m.pairedOnly706){
        audit.asked++;
        const facts={week:m.arg,seed:m.snap.seed,lastDay:Math.floor(m.snap.lastTick/86400000),
          dex:m.snap.dexShiny,input:m.snap.towerInput,mons:m.snap.mons.map(x=>[x.u,x.i,x.l,x.r,x.s,x.b,x.taste,x.towerRegion,x.w])};
        if(audit.facts)audit.delta=Object.keys(facts).filter(k=>JSON.stringify(facts[k])!==JSON.stringify(audit.facts[k]));
        audit.facts=facts;
        const reply=this.onmessage;
        this.onmessage=e=>{
          if(e.data.t==='progress')return reply.call(this,e);
          audit.done++;
          audit.pairs.push(e.data.res?.pairedFloors);
          if(audit.held)audit.holds.push(()=>reply.call(this,e));else return reply.call(this,e);
        };
      }
      return original.call(this,m,...args);
    };
    window.release742=async()=>{audit.held=false;for(const deliver of audit.holds.splice(0))await deliver()};
    const send=browser.runtime.sendMessage;
    window.plan742=async(m,idle=false)=>{
      const snap=PCP.slim(g.S,{client640:true}),ver=browser.runtime.getManifest().version;
      const key=PCT.key418(snap,m.week,ver);
      if(!idle)audit.panel++;
      const res=await new Promise((resolve,reject)=>{
        const worker=new Worker('/evtworker.js');
        worker.onmessage=({data})=>{if(data.t==='progress')return;worker.terminate();if(data.err)reject(Error(data.err));else resolve(data.res)};
        worker.onerror=e=>{worker.terminate();reject(Error(e.message))};
        worker.postMessage({t:'run',kind:'tower',arg:m.week,snap,deadline:m.deadline});
      });
      audit.opening=res.team;audit.work=(audit.work||0)+1;
      await browser.storage.local.set(idle?{pcpTower418:{key,res}}:{pcpEvtPlan:{[key]:{res},['last|tower|'+m.week]:{key}}});
      return {ok:1,key,res};
    };
    browser.runtime.sendMessage=m=>m?.pcp==='evtPlan'&&m.kind==='tower'?plan742(m):send(m);
    window.visit742=()=>{
      a.Screens.team.leave?.();window.current515='tower';a.App.refresh=()=>a.Screens.tower.render();
      document.querySelectorAll('.screen').forEach(n=>n.classList.toggle('active',n.id==='screen-tower'));
      a.Screens.tower.init?.();a.Screens.tower.enter?.();a.Screens.tower.render();
    };
  },kind);
}
async function verify(p,label,expectedSize){
  const r=await p.evaluate(()=>{
    const {Game:g,Tower:t,Adventure:a}=real440,s=g.S,run=t.run();
    if(!s.adv.tower||!run)throw Error('official game has no tower battle');
    if(!s.adv.battle)a.tick();
    const snap=PCP.slim(s,{client640:true});
    const week=t.weekKey();
    return {team:g.teamMons().map(m=>m.uid),native:t.team(),allies:s.adv.battle?.allies,
      snap,run,week,actual:g.teamMons().map(m=>({i:m.id,l:m.level,s:!!m.shiny})),
      ordinary:s.team,original:audit742.ordinary,owner:s.trainer.id,auto:s.autoSwitch,floor:run.floor,
      sources:run.mons.map(m=>m.src),taps:audit742.start};
  });
  assert.deepEqual(r.team,r.native,label+' selected the wrong battle team');
  assert.deepEqual(r.actual,PCT.lineup721(r.snap,r.run,r.week)?.team,label+' view mismatch');
  assert.deepEqual(r.ordinary,r.original,label+' wrote the ordinary team');
  assert(r.allies?.length&&r.allies.every(id=>r.native.includes(id)),label+' active fighter was not on the roster');
  if(expectedSize!==undefined)assert.equal(r.team.length,expectedSize);
  console.log('deployed',label,r.floor,r.team.join(','),'active',r.allies.join(','),'auto',r.auto);
  return r;
}
async function native(p,kind){
  p.setDefaultTimeout(12000);
  const loc=q=>p.locator(q).first();
  await p.evaluate(()=>visit742());
  await loc('[data-pcp=tower-advice]').waitFor();
  if(kind==='active'){
    await loc('[data-tw-follow]').waitFor();
    const before=await verify(p,kind,6);
    await loc('[data-floor721]>summary').tap();
    await p.waitForFunction(()=>document.querySelector('[data-floor721]>summary')?.textContent.includes('后备'));
    assert.equal(await p.evaluate(()=>audit742.asked),0);
    const after=await verify(p,'active-after-expand',6);
    assert.deepEqual(after.team,before.team);assert.deepEqual(after.allies,before.allies);
    assert.equal(before.auto,false);assert.equal(after.auto,false);return;
  }
  await loc('[data-tw-go]:enabled').waitFor();
  const held=['fast','manual','account','race'].includes(kind);
  if(kind!=='enabled')await p.waitForFunction(()=>audit742.done&&audit742.pairs.at(-1)?.[0]?.length===11);
  if(kind==='fast'){
    for(let i=0;i<3;i++){
      await loc('[data-tw-tab=shop]').tap();await loc('[data-tw-go]').waitFor({state:'detached'});
      await loc('[data-tw-tab=tower]').tap();await loc('[data-tw-go]').waitFor();
    }
    await loc('[data-tw-tab=shop]').tap();await p.evaluate(()=>release742());
    assert.equal(await p.evaluate(()=>real440.Game.S.autoSwitch),false);
    await loc('[data-tw-tab=tower]').tap();
  }
  if(kind==='manual'){
    await loc('#options-btn').tap();
    if(!await loc('[data-sw=autoswitch]').isVisible())await loc('[data-p=general]').tap();
    await loc('[data-sw=autoswitch]').tap();await loc('[data-sw=autoswitch]').tap();
    await loc('#modal-root .dc-x').tap();
  }
  if(kind==='account'){
    await p.evaluate(()=>{const a=real440;a.Game.S.trainer.id++;a.Game.S.tower.best.floor=310;a.Game.S.tower.top=310;
      a.Game.S.tower.paid[a.Tower.weekKey()]=310;a.Game.save();a.Screens.tower.render()});
    await p.waitForFunction(()=>audit742.facts?.seed?.id===real440.Game.S.trainer.id);
  }
  if(kind==='race')await loc('[data-tw-go]').tap();
  if(held)await p.evaluate(()=>release742());
  if(kind==='ready')await p.waitForFunction(()=>real440.Game.S.autoSwitch===true&&!document.querySelector('#modal-root.open'));
  if(kind!=='race'){
    await p.waitForFunction(()=>!document.querySelector('#modal-root.open'));
    await loc('[data-tw-go]').tap();
  }
  const r=await verify(p,kind,kind==='partial'?2:6);
  const meta=await p.evaluate(()=>{const x=audit742;return {asked:x.asked,done:x.done,toggles:x.toggles,options:x.options,owner:x.owner,delta:x.delta}});
  assert.equal(r.taps,1,'planner clicked start');
  if(kind==='occupied'){
    assert(!r.sources.includes(9)&&r.sources.includes(10)&&!r.sources.includes('f:test'));
  }
  if(kind==='enabled')assert.equal(meta.asked,0);
  if(kind==='account')assert.notEqual(r.owner,meta.owner);
  if(['race','manual','account','loss'].includes(kind))assert.equal(r.auto,false,kind+' switched despite invalidation');
  if(kind==='manual')assert.equal(meta.toggles,2);
  if(kind==='ready'){
    assert(r.auto);assert.equal(meta.toggles,1);
    await p.evaluate(()=>{const a=real440;a.Adventure.leaveTower(true);a.Game.save();visit742()});
    await loc('[data-tw-quit]').waitFor();await loc('[data-tw-go]').tap();
    const again=await verify(p,'resume',6);assert.deepEqual(again.team,r.team);
    assert.equal(again.taps,2);assert.equal(again.auto,true);
  }
  console.log('PASS',kind,meta);
}
async function panel(p,kind){
  p.setDefaultTimeout(15000);
  const snap=await p.evaluate(async()=>{
    const s=PCP.slim(real440.Game.S,{client640:true});s.program8={day:PCP.ugDate()};
    await browser.storage.local.set({pcpSnap:s});return s;
  });
  const hit=kind==='panel-idle';
  if(hit)await p.evaluate(()=>plan742({week:real440.Tower.weekKey(),deadline:Date.now()+24000},true));
  const steps=[];
  const tap=async(locator,name)=>{await locator.first().tap({timeout:14000});steps.push(name)};
  await tap(p.locator('[data-pcp=hud-tl][title="展开规划器"]:visible,[data-pcp=btn]:visible'),'打开规划器');
  const f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  const loc=q=>f.locator(q).first();
  await f.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await f.evaluate(s=>PCP_APP.setSnap(s,'manual'),snap);
  if(!await loc('#towercard').isVisible())await tap(loc('[data-t=tower]:visible'),'对战塔');
  await loc('[data-tower-goal635]').waitFor();
  if(kind==='panel-live'){
    const control=loc('[data-compare184]');
    if(!await control.isVisible())await tap(loc('[data-fold=tower-current]>summary'),'展开续算');
    await tap(control,'按最新战况续算');
    await loc('[data-lineup721]').waitFor({timeout:15000});
    await f.waitForFunction(()=>document.querySelector('#towercard')?.innerText.includes('自动换人关'),null,{timeout:30000});
    console.log('path',kind,steps.length,steps);return;
  }
  if(!hit)await tap(loc('[data-evt-retry=tower]'),'计算详细战报');
  await loc('[data-target721]').waitFor({timeout:24000});
  await loc('[data-opening721]').waitFor();
  assert.equal(await loc('[data-fold=tower-sim]').evaluate(el=>el.open),false);
  assert.equal(await f.locator('[data-opening721] button:visible').count(),6);
  const opening=loc('[data-opening721]');
  const shown=await opening.locator('button').evaluateAll(ls=>ls.map(b=>b.dataset.ugMember));
  assert.deepEqual(shown,await p.evaluate(()=>audit742.opening.map(String)));
  assert.equal(steps.length,hit?2:3);
  assert.equal(await f.locator('[data-roster721] [data-ug-member]').count(),0);
  const position=()=>opening.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,height:innerHeight,first:el.closest('#towercard').nextElementSibling?.dataset.pcp};
  });
  const initial=await position();
  assert.equal(initial.first,'goals635');
  await f.waitForFunction(()=>{
    const el=document.querySelector('[data-pcp=training140] [aria-live]');
    return el?.textContent.includes('重打平均');
  },null,{timeout:22000});
  const complete=await position();
  assert(complete.top>=0&&complete.bottom<=complete.height+1,'opening off screen '+JSON.stringify(complete));
  assert(Math.abs(complete.top-initial.top)<=1,'training moved opening '+JSON.stringify({initial,complete}));
  const layout=await opening.evaluate(el=>{
    const rects=[...el.querySelectorAll('button')].map(n=>n.getBoundingClientRect());
    return [el.scrollWidth-el.clientWidth,rects.every((a,i)=>a.left>=0&&a.right<=innerWidth+1&&a.height>0&&
      rects.slice(i+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))];
  });
  assert.deepEqual(layout,[0,true]);
  if(process.env.PCP_SHOTS)await p.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,kind,'tower742.png'].join('-'))});
  console.log('path',kind,steps.length,steps);
  await tap(loc('[data-fold=tower-sim]>summary'),'看完整战报');
  await tap(loc('[data-fold=tower-roster]>summary'),'查看全名单');
  await loc('[data-roster721] [data-ug-member]').waitFor();
  console.log('path full roster',steps.length);
  const field=loc('[data-tower-goal635]'),prior=Number(await field.inputValue());
  await tap(loc('button[aria-label="目标增加十层"]'),'加十层');
  await f.waitForFunction(goal=>document.querySelector('[data-target721]')?.textContent.includes(goal+' 层'),prior+10);
  assert.deepEqual(await p.evaluate(()=>[audit742.panel,audit742.work]),[hit?0:1,1]);
  const real=await p.evaluate(()=>{
    const t=real440.Tower,run=t.newRun();
    return t.team().map(u=>String(run.mons.find(m=>m.uid===u)?.src));
  });
  assert.deepEqual(shown,real,'opening was inconsistent with native tower selection');
  console.log('path training target',steps.length,steps.at(-1));
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  const modes=(process.env.MODE742||'ready,fast,occupied,partial,active,enabled,manual,account,race,loss,panel,panel-idle,panel-live').split(',');
  const errors=[];
  try{for(const kind of modes){
    try{await setup(b,width,async p=>{
      try{await (kind.startsWith('panel')?panel(p,kind):native(p,kind))}
      catch(e){
        const f=p.frames().find(x=>x.url().includes('planner.html'))||p;
        console.error(kind,await f.evaluate(()=>[document.body.innerText.slice(0,300),[...document.querySelectorAll('[data-t]')].map(x=>x.dataset.t).slice(0,20),document.querySelector('#towercard')?.textContent.slice(0,300)]).catch(()=>''));throw e
      }
    },p=>seed(p,kind))}
    catch(e){errors.push(kind);console.error(kind,e.stack.slice(0,620))}
  }}finally{await b.close()}
  assert.deepEqual(errors,[]);console.log('PASS tower',engine,width,modes.length,'scenarios');
})().catch(e=>{console.error(e);process.exitCode=1});
