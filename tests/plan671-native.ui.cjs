'use strict';
// Real regional editor, asynchronous planner and six-slot save in a local client.
// Only browser storage/runtime transport and unlocked progression are fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const bg=fs.readFileSync('chrome/bg.js','utf8');
const start=bg.indexOf(bg.includes('function writeCalc884(')?'// Single writer for the derived results':'async function bossPlan(m,req){');
const end=bg.indexOf('try{B.runtime.onMessage.addListener',start);
assert(start>=0&&end>start);
const transport=`(()=>{
 const B=window.browser,BG_REV=1,BG_PAUSED=false,BG_W_CALC={},bgActive=async()=>true;
 const P=async()=>({pcpSnap:test633.snapshot()});
 const bgSwallow588=(tag,e)=>{throw e};
 let data;
 async function calcData(){
   if(!data){
     data=await Promise.all(['species','boss','xp','taste','evo','live','bloc','moves'].map(async f=>[f,await (await fetch('/data/'+f+'.json')).json()]));
     PCJ.setData(Object.fromEntries(data));
   }
 }
 const Worker=window.direct671?undefined:window.Worker;
 const runWorker588=async(_,req,m)=>new Promise((resolve,reject)=>{
   const w=new Worker('/worker.js');
   w.onmessage=({data})=>{
     if(data.t!=='done'&&data.t!=='fail')return;
     w.terminate();resolve(data.res);
   };
   w.onerror=e=>{w.terminate();reject(Error(e.message))};
   w.postMessage({...m,gen:1});
 });
 ${bg.slice(start,end)}
 window.calls671=[];
 B.runtime.sendMessage=async m=>{
   if(m.pcp!=='bossPlan')return {};
   const res=await bossPlan(m,{deadline:Date.now()+28000});
   // The general planner publishes to its tagged cache, while a request
   // for currently available members returns the team in the response.
   // Observe the same source as the picker, never copy its eventual slots.
   let team=res.team;
   if(res.ok&&!m.available88){
     const cache=window.store633.pcpCalcCache026,tag=PCJ.tagOf({k:'boss',bid:+m.bid,size:+m.size||6,elite:m.elite});
     const entry=cache?.byKey?.[cache.byTag?.[tag]];
     if(entry?.tag!==tag||!PCC.bossMatches(tag,test633.snapshot(),entry.res))throw Error('missing or stale boss result');
     team=entry.res.team;
   }
   calls671.push({bid:m.bid,avail:m.available88,err:res.err,team});
   return res;
 };
})();`;
async function run(b,c){
 const p=await open(b,390,844);
 try{
  p.setDefaultTimeout(14000);
  await p.evaluate(({bid,zone,to,side,direct})=>{
    const a=client633,s=a.Game.S;
    window.direct671=direct;
    s.mons=s.mons.slice(0,12).map((m,i)=>({...m,level:100,rank:5,id:[248,473,461,464,471,131][i%6],reg:i>=6?to:'kanto'}));
    const src=s.mons[bid===150?1:7];
    s.link={side,to};
    // The raid screen also redraws the active factory's type chip on sync.
    // Exercise it explicitly so a malformed copy cannot hide behind a fast test.
    s.candy={...a.CandyRun.state(),run:{day:a.CandyRun.dayKey(),type:'ice',mons:[{...src,uid:'c:'+src.uid,src:src.uid}]}};
    if(!a.Screens.candy.bannerChips().includes('data-type="ice"'))throw Error('missing factory type chip');
    s.eventTeams={['zone:'+zone]:[]};a.Game.save();
  },c);
  await inject(p,src=>src.replace('async function doSetEventTeam(',`
    window.test633.apply671=(key,uids,ids)=>doSetEventTeam(key,6,uids,ids,[],()=>{},{picker:document.querySelector('#evt-pick'),check(){}});
    async function doSetEventTeam(`).replace('window.test633={','window.test633={bossTeamStable582,friendView507,'));
  await p.addScriptTag({url:'https://pokecatch-online.app/compute.js'});
  await p.addScriptTag({content:transport});
  await p.evaluate(({zone,bid,attr})=>{
    const pane=document.createElement('div'),edit=document.createElement('button');
    pane.append(edit);document.querySelector('#screen-raid').append(pane);
    edit.setAttribute('data-'+attr,zone);edit.innerText='Edit';
    edit.onclick=()=>client633.EventTeam.open(bid,{key:'zone:'+zone,zone,size:6,cap:100,label:'Raid'});
    test633.beginEdit447(edit,pane);edit.click();
  },c);
  await p.waitForFunction(()=>test633.status().done&&!test633.status().running);
  const r=await p.evaluate(({zone})=>({
    calls:calls671,slots:[...document.querySelectorAll('#evt-team > .slot')].map(n=>n.dataset.uid),
    saved:saved633().eventTeams['zone:'+zone],actual:client633.Game.zoneTeam(zone).slice(),
    result:test633.status().message,copy:client633.Game.S.candy.run.mons[0].src
  }),c);
  assert.match(r.result,/已核对出战队伍/);
  assert.deepEqual(r.slots,r.saved);
  assert.deepEqual(r.actual,r.saved);
  assert.deepEqual(r.calls.at(-1).team,r.saved);
  assert.deepEqual(r.saved.slice().sort(),Array.from({length:6},(_,i)=>'m'+(c.bid===150?i:i+6)).sort());
  assert(r.saved.includes(r.copy));
  if(c.bid===249||c.bid===71301){
    const checks=await p.evaluate(async({bid,zone})=>{
      const key='zone:'+zone,api=test633,snap=api.snapshot();
      const ids=saved633().eventTeams[key],owner=PCP.ugOwner(snap),day=PCP.ugDate();
      const stable=s=>api.bossTeamStable582(s,snap,key,ids,ids,owner,day,{k:'boss',bid});
      const editOne=patch=>({...snap,mons:snap.mons.map(v=>v.u===ids[0]?{...v,...patch}:v)});
      const result=[stable(editOne({x:7})),stable(editOne({r:4})),stable(editOne({b:['surf']})),
        stable({...snap,seed:{id:'other',since:2}}),stable({...snap,under:{slots:[{mons:[ids[0]]}]}}),
        stable({...snap,league89:{link:'hoenn'}}),stable({...snap,eventTeams:{[key]:ids.slice().reverse()}})];
      const view=api.friendView507({...snap,league89:null,towerInput:{to:'johto',unrelated:'unused'}},u=>u);
      const wrong=client633.Game.S.mons.slice(0,6);
      let error='';
      try{await api.apply671(key,wrong.map(m=>m.uid),wrong.map(m=>m.id))}catch(e){error=e.message}
      return {result,view:view.towerInput,error,saved:saved633().eventTeams[key],slots:[...document.querySelectorAll('#evt-team > .slot')].map(n=>n.dataset.uid)};
    },c);
    assert.deepEqual(checks.result,[true,false,false,false,false,false,false]);
    assert.deepEqual(checks.view,{to:'johto'});
    assert.match(checks.error,/地区/);
    assert.deepEqual(checks.saved,r.saved);
    assert.deepEqual(checks.slots,r.saved);
  }
  if(c.bid===71301){
    // Exercise the general cache response even if this run's first request
    // was the explicit editor shortcut. Its calculation is independent.
    await p.waitForFunction(()=>test633.snapshot()?.mons?.length===12);
    const check=await p.evaluate(async({bid,zone})=>{
      const res=await browser.runtime.sendMessage({pcp:'bossPlan',bid,mega:true,size:6});
      return {ok:res.ok,cached:calls671.at(-1).team,saved:saved633().eventTeams['zone:'+zone]};
    },c);
    assert(check.ok);
    assert.deepEqual(check.cached,r.saved);
    assert.deepEqual(check.saved,r.saved);
  }
  assert.deepEqual(p.errors,[]);
  console.log('PASS PLAN671',b.browserType().name(),c.bid,c.side,c.direct?'direct':'worker',r.saved.join(' '));
 }catch(e){
  console.error(c,p.errors,await p.evaluate(()=>[window.calls671,window.test633?.status(),document.querySelector('.pm-chip')?.textContent]));
  throw e;
 }finally{await p.close()}
}
(async()=>{
 for(const name of ['chromium','firefox']){
  const b=await pw[name].launch({headless:true});
  try{
   for(const [bid,zone,to,side,attr] of [[249,249,'johto','from','lz-team'],[150,150,'johto','to','lz-team'],
     [71301,9071301,'johto','from','lz-team'],[71501,71501,'kalos','to','mr-team']]){
     await run(b,{bid,zone,to,side,attr,direct:name==='chromium'});
   }
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
