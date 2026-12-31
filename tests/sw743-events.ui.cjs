'use strict';
// Isolated, offline official client. Only the local event feed and the desired
// lineup are synthetic. Use the real drawer, picker, saved team and start.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {open,inject,receipt,close}=require('./vx633-all-teamswitch-matrix.test.cjs');
const config={candy:{size:6,attr:'cr-team',go:'cr-go'},bloc:{size:10,attr:'bb-team',go:'bb-go'}};
const team=(size,start)=>Array.from({length:size},(_,i)=>'m'+(i+start));
const proposal=(key,start=20)=>({key,...config[key],own:team(config[key].size,start),loans:[]});
async function init(p){
  await p.evaluate(async()=>{
    const a=client633,g=a.Game,s=g.S,day=a.Raids.dateKey();
    const candy={day,type:'fire'},bloc={day,boss:71,taste:'atk'};
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({day,candy:candy.type,bloc}));
    a.Cloud={...a.Cloud,user:{},candy:{day:async()=>({data:candy})},bloc:{day:async()=>({data:bloc})}};
    Object.assign(s,{autoSwitch:true,bloc:{filled:1,ignoreLock:true},candy:{v:3,ignoreLock:true,best:0,total:{}}});
    s.eventTeams.candy=s.mons.slice(6,12).map(m=>m.uid);
    s.eventTeams.bloc=s.mons.slice(6,16).map(m=>m.uid);
    s.adv.badges.push(a.CONFIG.RAID.UNLOCK);
    Object.assign(s.mons[20],{id:49317,rank:5,shiny:true});
    const away=s.mons.splice(38,1)[0];
    s.under.slots=[{bay:0,mons:[away],theme:'dark',from:1,res:{at:[1],floors:1},start:Date.now(),end:Date.now()+3600000}];
    g.save();
    await Promise.all([a.CandyRun.loadDay(),a.BlocBoss.loadDay()]);
    if(!a.CandyRun.today()||!a.BlocBoss.today())throw Error('offline day missing');
    a.Raids.ready=()=>true;
    a.Raids.bossOn=()=>true;
    a.App.show=name=>{window.screen633=name};
    window.trace743={go:[],edits:[],saves:[]};
    document.addEventListener('click',e=>{
      const go=e.target.closest('[data-cr-go],[data-bb-go],#evt-go,[data-evt-go]');
      if(go)trace743.go.push([go.hasAttribute('data-bb-go')?'bloc':'candy',e.isTrusted]);
      const edit=e.target.closest('[data-cr-team],[data-bb-team]');
      if(edit)trace743.edits.push(edit.hasAttribute('data-bb-team')?'bloc':'candy');
    },true);
    const save=g.save;
    g.save=function(...args){
      // Negative control. The picker holds the intended order but the
      // simulated storage receipt belongs to a different permutation.
      const r=trace743.reject,live=r&&g.S.eventTeams[r.key];
      const reject=r&&live.join()===r.own.join();
      if(reject){trace743.rejected=true;g.S.eventTeams[r.key]=live.slice().reverse()}
      let result;
      try{result=save.apply(g,args)}finally{if(reject)g.S.eventTeams[r.key]=live}
      if(document.querySelector('#evt-pick.open'))trace743.saves.push(structuredClone(saved633().eventTeams));
      return result;
    };
    const root=document.querySelector('#raid-root');
    a.Screens.raid.render();
    if(!root.querySelector('[data-raid-page=candy]')||!root.querySelector('[data-raid-page=bloc]'))throw Error('missing raid home '+root.innerText.slice(0,120));
  });
  await inject(p);
}
const state=p=>p.evaluate(()=>({status:window.test633?.status(),page:client633.Screens.raid.page(),
  trace:window.trace743&&{...trace743,saves:trace743.saves.length},chip:document.querySelector('.pm-chip')?.innerText.slice(0,130),
  slots:[...document.querySelectorAll('#evt-team>.slot')].map(n=>n.dataset.uid),
  saved:saved633().eventTeams,why:[client633.CandyRun.why(),client633.BlocBoss.why()]}));
async function click(p,sel){
  const node=p.locator(sel).first();
  if(p.viewportSize().width<1000)await node.tap();else await node.click();
}
async function enter(p,c){
  await p.evaluate(c=>{window.case633=c},c);
  await click(p,'#raid-root [data-raid-page='+c.key+']');
  await p.waitForSelector('#evt-pick.open,#modal-root.open .gd-ok');
  if(await p.locator('#modal-root.open .gd-ok').count()){
    assert.equal((await state(p)).trace.edits.length,0);
    await click(p,'#modal-root.open .gd-ok');
    await click(p,'#raid-root [data-raid-close]');
    await p.waitForSelector('#raid-root > .rh-pn',{state:'detached'});
    await click(p,'#raid-root [data-raid-page='+c.key+']');
  }
  await p.waitForSelector('#evt-pick.open');
}
async function edit(p,c){
  await p.evaluate(c=>{window.case633=c},c);
  await click(p,'#'+c.key+'-root [data-'+c.attr+']');
  await p.waitForSelector('#evt-pick.open');
}
async function stable(p){
  await p.waitForFunction(()=>{const s=test633.status();return s.done&&!s.running&&s.message});
  return state(p);
}
async function run(browser,w,h){
 for(const key of ['candy','bloc']){
  const p=await open(browser,w,h);
  try{
    await init(p);
    const c=proposal(key),expected=c.own;
    await enter(p,c);
    const first=await receipt(p,c);
    assert.deepEqual(first.saved[key],expected);
    assert.deepEqual((await state(p)).trace.edits,[key]);
    await close(p);
    // Close in the first frame and immediately reopen. A stale target can
    // never complete against another native editor.
    await p.evaluate(c=>{
      window.case633=c;
      const pk=document.querySelector('#evt-pick'),mo=new MutationObserver(()=>{
        if(!pk.classList.contains('open'))return;
        mo.disconnect();pk.querySelector('[data-evt-close]').click();trace743.fast=true;
      });
      mo.observe(pk,{attributes:true,attributeFilter:['class']});
    },proposal(key,27));
    await click(p,'#'+key+'-root [data-'+c.attr+']');
    await p.waitForFunction(()=>trace743.fast&&!document.querySelector('#evt-pick.open')&&!test633.status().target);
    assert.deepEqual((await state(p)).saved[key],expected);
    await edit(p,c);await receipt(p,c);await close(p);
    // A missing/away member, duplicate UID or incomplete proposal must
    // never be mistaken for a verified lineup or edit an existing team.
    for(const own of [expected.with(0,'m38'),expected.with(0,'m39-not-found'),expected.with(2,expected[0]),expected.slice(1)]){
      const before=await state(p);
      await edit(p,{...c,own});
      const v=await stable(p);
      assert.match(v.status.message,/换队暂停/);
      assert.deepEqual(v.saved[key],expected);assert.deepEqual(v.slots,expected);
      assert.equal(v.trace.saves,before.trace.saves);
      await close(p);
    }
    const next={...c,own:[...expected.slice(1),expected[0]]};
    await p.evaluate(c=>{trace743.reject=c},next);
    await edit(p,next);
    const bad=await stable(p);
    assert(bad.trace.rejected);assert.notDeepEqual(bad.saved[key],next.own);
    assert.doesNotMatch(bad.status.message,/已核对出战队伍/);
    await close(p);
    await p.evaluate(key=>{
      const g=client633.Game;
      trace743.reject=null;
      g.S.eventTeams[key]=saved633().eventTeams[key].slice();
      g.save();test633.refresh();
    },key);
    await p.waitForFunction(key=>test633.snapshot()?.eventTeams?.[key]?.join()===saved633().eventTeams[key].join(),key);
    await edit(p,next);await receipt(p,next);await close(p);
    const before=await state(p);
    assert.deepEqual(before.trace.go,[]);assert.deepEqual(before.saved[key],next.own);
    assert.deepEqual(await p.evaluate(key=>(key==='bloc'?client633.BlocBoss:client633.CandyRun).picked().map(m=>m.uid),key),next.own);
    await click(p,'[data-'+c.go+']');
    const actual=await p.evaluate(key=>{
      const a=client633,s=saved633();
      return {live:key==='candy'?a.CandyRun.run()?.mons.map(m=>m.src):a.BlocBoss.last()?.team,
        saved:key==='candy'?s.candy.run?.mons.map(m=>m.src):s.bloc.last?.team,go:trace743.go,
        runs:key==='candy'?s.candy.runs:s.bloc.runs};
    },key);
    assert.deepEqual(actual.live,next.own);assert.deepEqual(actual.saved,next.own);
    assert.deepEqual(actual.go,[[key,true]]);assert.equal(actual.runs,1);
    const blocked=await p.evaluate(c=>{
      client633.Screens.raid.render();
      return document.querySelectorAll('#'+c.key+'-root [data-'+c.attr+']:not(:disabled)').length;
    },c);
    assert.equal(blocked,0,'editor unavailable during the actual run');
    assert.deepEqual(p.errors,[]);
    console.log('PASS',process.env.PCP_CLIENT,browser.browserType().name(),w,key,'native entry, fast close, 4 unavailable, mismatched receipt, actual start',actual.live.length);
  }catch(e){console.error(key,await state(p));throw e}
  finally{await p.close()}
 }
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await play[engine].launch({headless:true});
    try{for(const w of (process.env.WIDTH743||'390,820,1280').split(',').map(Number))await run(b,w,w===390?844:w===820?1180:800)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
