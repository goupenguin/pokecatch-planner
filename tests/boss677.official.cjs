'use strict';
// Use an unmodified, locally fetched public client as the oracle. Only the
// in-memory test copy has a reset for its page clock and an event observer.
// No network access, browser profile, login, real save or real account.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client,selected}=require('./client673.cjs');
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
const file=process.env.PCP_OFFICIAL677||path.join(process.env.PCP_DIST633||'dist/boss677','public-'+(selected?.id||'06354')+'-app.js');
// Every hook below is pinned to the unchanged bundle hash in client673.
// The observer runs after the step cost has been subtracted. As in the
// native loop, a battle step is possible only if at least 1 ms remains.
const hooks={
  '06354':{offline:'offline:dr,zonePool',clock:'jr',event:'g(Be)&&h++,Be.type==="victory"',observe:'Rs.observe677?.(Be,u-fs-v+1)',admin:'a'},
  '0640':{offline:'offline:$i,zonePool',clock:'Ki',event:'Oo(Mo)&&Ka++,Mo.type==="victory"',observe:'hs.observe677?.(Mo,R-Cn-xs+1)',admin:'n'}
};
const day=Date.parse('2026-12-29T10:21:02+08:00');
function official(withFriend=false){
  const build=client(file),hook=build.version==='0.6.401'?
    {offline:'offline:Ti,zonePool',clock:'Ki',event:'Mo(go)&&Xa++,go.type==="victory"',observe:'ds.observe677?.(go,R-Tn-ms+1)',admin:'s'}:
    build.hash.startsWith('279cf4dacc')?
    {...hooks['0640'],offline:'offline:Ti,zonePool',event:'Po(Mo)&&Ka++,Mo.type==="victory"'}:hooks[build.id];
  assert(hook,'unsupported battle fixture '+build.id);
  if(selected)assert.equal(build.id,selected.id,'selected battle fixture');
  const {win:A,storage}=loadOfficialBundle(file,{instrument(src){
    for(const marker of [hook.offline,hook.event])assert.equal(src.split(marker).length,2);
    if(withFriend){
      // The shared harness normally truncates the UI section before FriendLend.
      // Include the client's own copy resolver for active guest comparisons.
      const a=src.indexOf(build.name+'.FriendLend=function()'),b=src.indexOf(',function(){const '+hook.admin+'='+build.name+'.ADMIN_FILES',a);
      assert(a>0&&b>a);
      const cut=','+build.name+'.Sfx=new Proxy';
      assert.equal(src.split(cut).length,2);
      src=src.replace(cut,()=>','+src.slice(a,b)+cut);
    }
    return src.replace(hook.offline,()=>'newPage677:(anchor=null)=>{'+hook.clock+'=anchor},'+hook.offline)
      .replace(hook.event,()=>hook.observe+','+hook.event);
  }});
  const {Game:G,Adventure:B,LegendZones:L}=A;
  A.UI={fmt:String};
  function make({id=150,rank=5,speed=4,step=0,size=6,shiny=true,at=day,variant=0,tries=0,berry=false,chroma=false}={}){
    let start=at;
    // Find an open day/night and moon phase before generating a trail.
    for(let k=0;k<68;k++){
      G.setClock(start);if(!L.shut(id))break;
      start+=12*3600000;
    }
    assert(!L.shut(id),'closed zone '+id);
    const x=G.freshState();x.trainer={id:123+variant,since:1};x.lastTick=start;
    G.sandbox(x,()=>{
      B.ensure();x.adv.unlocked=101;x.adv.chapter=83;
      const ids=[248,461,430,94,609,635].slice(0,size);
      x.mons=ids.map((id,k)=>({...G.makeMon(id,100,{shiny}),uid:'m'+k,rank}));
      x.team=x.mons.map(m=>m.uid);x.legTries={[id]:tries};x.autoSwitch=variant%2===0;
      if(berry)x.buffs.capture={key:'golden-razz-berry',until:start+340000};
      // Only grant access to enter a zone on the synthetic trainer.
      const original=L.state,stage=L.chromaStage,open=L.eliteOpen;
      try{L.state=()=>'open';if(chroma){L.eliteOpen=()=>true;L.chromaStage=()=>2}assert.ok(B.startZone(id,chroma?6:0),'zone '+id)}finally{L.state=original;L.chromaStage=stage;L.eliteOpen=open}
      x.adv.speed=speed;
      G.setDice(G.awayDice(103+variant));
      try{for(let k=0;k<step&&x.adv.zone;k++)B.step()}finally{G.setDice(null)}
    });
    G.setClock(null);assert(x.adv.zone,'already out '+id);
    return x;
  }
  function cold(raw,ms,trace=false,anchor){
    const data=JSON.parse(raw),id=data.adv.zone.foe??data.adv.zone.id;
    B.newPage677(anchor);G.time=()=>data.lastTick+ms;
    storage.clear();storage.setItem(A.CONFIG.SAVE_KEY,raw);
    G.load();B.ensure();
    const events=[];let balls=0,elapsed=null;
    A.observe677=(e,at)=>{
      if(elapsed!==null)return;
      if(trace)events.push([at,e.type,e.enemy?.id,e.damage,e.move?.key,e.success,e.prob]);
      if(e.type==='capture'&&e.zone&&e.enemy.id===id){
        balls++;if(e.success)elapsed=at;
      }
    };
    const o=B.offline(ms);
    try{o.run()}finally{A.observe677=null}
    assert.equal(o.failed,false);
    assert.equal(!!o.sum.legend?.caught,elapsed!==null,'capture vs native summary');
    if(elapsed!==null)assert(o.sum.captures.some(e=>e.id===id),'official capture absent');
    return {id,balls,elapsed,events,steps:o.sum.steps};
  }
  return {A,make,cold,build,ids:L.ZONES.filter(z=>!z.mega&&!z.mch&&!z.wb&&!z.roam).map(z=>z.id)};
}
function worker({meter=false}={}){
  const modern=(selected||client(file)).id==='0640';
  if(modern&&!global.PCC){
    global.self=global;
    for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
  }
  const c=vm.createContext({performance,console,structuredClone,location:{hostname:'pokecatch-online.app'}});
  c.self=c;let output;
  c.postMessage=m=>{output=m};
  const run=code=>vm.runInContext(code,c);
  run(read('combat-core569.js'));run(read('engine-data570.js'));run(read('giant-engine.js'));
  c.importScripts=()=>{};
  run(read('away306.js'));
  // Count actual battle clock advances in a test worker, including a step
  // interrupted by capture. Do not infer step counts from the time window.
  if(meter)run('const originalClock699=Game.setClock;self.ticks699=0;Game.setClock=function(t){if(t!=null)self.ticks699++;return originalClock699.call(this,t)}');
  run('const observe677=Adventure.observeAway;Adventure.observeAway=(e,at)=>{if(self.trace)trace.push([at-self.start,e.type,e.enemy?.id,e.damage,e.move?.key,e.success,e.prob]);observe677(e,at)}');
  const versioned=(data,z)=>{
    if(!modern||'client640' in data)return data;
    z??=JSON.parse(data.raw).adv.zone;
    return {...data,client640:true,knobs736:global.PCC.awayKnobs736(z.id,z.foe??z.id,z.chroma===2,true)};
  };
  const predict=(raw,minutes,first=false,trace=false,safe685=false,anchor690)=>{
    output=null;c.trace=trace?[]:null;c.start=JSON.parse(raw).lastTick;
    const z=JSON.parse(raw).adv.zone;
    c.onmessage({data:versioned({raw,window310:minutes,first,safe685,anchor690,chroma685:z.chroma===2?global.PCC.awayChroma685(z.id,z.foe??z.id):null},z)});
    assert(output&&!output.error,output?.error||'no response');
    return {id:output.target,balls:output.balls,elapsed:output.elapsed,events:c.trace,...(output.shots?{shots:output.shots}:{})};
  };
  predict.message=data=>{output=null;c.trace=null;c.onmessage({data:versioned(data)});return JSON.parse(JSON.stringify(output))};
  if(meter)predict.ticks=()=>c.ticks699;
  return predict;
}
function verify(ref,sim,detail){
  assert.equal(sim.id,ref.id);assert.equal(sim.balls,ref.balls,detail+' throws');
  assert.equal(sim.elapsed,ref.elapsed,detail+' capture');
  if(sim.events){
    const at=ref.events.findIndex((e,k)=>JSON.stringify(e)!==JSON.stringify(sim.events[k]));
    assert.equal(at,-1,detail+' event '+at+' '+JSON.stringify([ref.events[at],sim.events[at]]));
    assert.equal(sim.events.length,ref.events.length,detail+' event count');
  }
}
function audit(){
  const {make,cold,ids}=official(),predict=worker();
  let pass=0,events=0;const issues=[];
  for(const id of ids){
    for(let k=0;k<4;k++)try{
      const x=make({id,step:[0,1,6,0][k],size:k===3?4:6,speed:k%2?1:4,rank:k===1?2:5,shiny:k!==3,variant:k,tries:k===2?251:0,berry:k===2});
      const raw=JSON.stringify(x),ref=cold(raw,300000,true),sim=predict(raw,5,false,true);
      verify(ref,sim,id+' case '+k);events+=ref.events.length;pass++;
    }catch(e){issues.push([id,k,e.message.slice(0,145)])}
  }
  console.log(JSON.stringify({zones:ids.length,pass,events,failed:issues.length,issues:issues.slice(0,18)}));
  assert.equal(issues.length,0);
}
module.exports={worker,official,verify,day};
if(require.main===module)audit();
