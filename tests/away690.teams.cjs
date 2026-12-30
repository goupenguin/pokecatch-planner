'use strict';
// Reuse the public battle harness. Every trainer and guest is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const {official,worker,verify}=require('./boss677.official.cjs');
const {make,cold,A}=official(true),predict=worker();
function loan(s,slot,bonus,used=false){
  const m=s.mons.splice(slot,1)[0],id=m.uid;
  s.team=s.team.filter(x=>x!==id);
  m.uid='f:synthetic:guest';m.lent={from:'synthetic',u:'guest'};m.sb=bonus;
  s.road[slot]=m.uid;
  s.eventTeams['zone:'+s.adv.zone.id]=s.road.filter(x=>!used||x!==m.uid);
  s.fl={copies:{[m.uid]:m},used:used?{[m.uid]:1}:{},day:PCP.ugDate(s.lastTick)};
  return m;
}
let samples=0,events=0,hits=0;
for(const id of [150,144,483])for(const chroma of [false,true])for(const slot of [0,4,5]){
  const s=make({id,chroma,tries:slot===4?820:0,variant:slot%2});
  const m=loan(s,slot,[0,8,20][slot%3],slot===4);
  const raw=JSON.stringify(s),anchor=s.lastTick-85;
  const ref=cold(raw,300000,true,anchor),sim=predict(raw,5,false,true,true,anchor);
  verify(ref,sim,'guest '+[id,slot,chroma].join('/'));
  samples++;events+=ref.events.length;hits+=+(sim.elapsed!=null);
  assert.equal(raw,JSON.stringify(s));
  delete s.fl.copies[m.uid];
  assert.throws(()=>predict(JSON.stringify(s),5,false,false,true,anchor),/借用队员信息不全/);
}
for(const id of [150,144,483])for(const chroma of [false,true]){
  const s=make({id,chroma}),raw=JSON.stringify(s),a=s.lastTick-30;
  const ref=cold(raw,1800000,true,a),sim=predict(raw,30,false,true,true,a);
  verify(ref,sim,'timed shots '+id);
  assert.equal(sim.shots.length,ref.balls);
  assert.equal(JSON.stringify(sim.shots),JSON.stringify(ref.events.filter(e=>e[1]==='capture'&&e[2]===id).map(e=>[e[0],e[6]])));
  samples++;events+=ref.events.length;hits+=+(sim.elapsed!=null);
}
const sample=make({id:150,step:5});
const team=sample.team;
const x=JSON.stringify(sample),pick=predict.message({raw:x,speed:true,teams690:[team.slice().reverse(),['missing',...team.slice(1)]]});
assert.equal(pick.speed.size,6);
assert.equal(pick.speed.extras,1);
assert.equal(pick.speed.current.team.length,6);
assert(pick.speed.best.rate>=pick.speed.current.rate);
assert.equal(JSON.stringify(sample),x);
const source=fs.readFileSync('chrome/worker.js','utf8');
const start=source.indexOf("  if(m.t==='awayTeams690')"),end=source.indexOf("  if(m.t==='bossSizes667')",start);
const data={};
for(const f of ['species','boss','xp','taste','evo','live','bloc','moves'])data[f]=require('../chrome/data/'+f+'.json');
PCC.setData(data);
let out;
const screen=vm.runInNewContext('(async m=>{'+source.slice(start,end)+'})',
  {PCC,PCP,self:{},ensure:async()=>{},postMessage:r=>{out=r},swallowWorker:(key,e)=>{throw e}});
(async()=>{
  for(const shiny of [false,true]){
    const active=make({id:150,chroma:shiny});
    A.Game.sandbox(active,()=>{
      for(const id of [248,289,620,461,94,149,382,383,717,658,445,6,297,635,488,130,3,9]){
        active.mons.push({...A.Game.makeMon(id,100,{shiny:false}),uid:'extra-'+id,rank:5});
      }
    });
    const r=active.mons.map(m=>({i:m.id,u:m.uid,l:m.level,r:m.rank,s:+!!m.shiny,w:m.id===717?'under0':'box'}));
    const snap={seed:{id:1,since:1},mons:r,dexCaught:[],dexShiny:[],cur:{foe:150},team:active.team,under:{slots:[{mons:['extra-717']}]},items:{}};
    await screen({t:'awayTeams690',snap,bid:150,ids:snap.team,shiny});
    assert(out?.teams.length>=1&&out.teams.length<=2);
    for(const team of out.teams){
      assert.equal(team.length,6);assert(!team.includes('extra-717'));
      assert(PCC.teamLegal(team.map(u=>r.find(m=>m.u===u)),shiny?PCC.BOSSRULE.elite:PCC.BOSSRULE.legend));
    }
    const d=predict.message({raw:JSON.stringify(active),speed:true,teams690:out.teams,chroma685:shiny?PCC.awayChroma685(150,150):null});
    assert(d.speed&&!d.speed.partial,d.error);
    assert(d.speed.extras>=1);
    console.log('lineup',shiny?'shiny':'normal',d.speed.extras,'alternatives',d.speed.current.rate.toFixed(1),d.speed.best.rate.toFixed(1));
  }
  console.log('PASS AWAY690 loans + extended windows',samples,'cases',events,'events',hits,'hits');
})().catch(e=>{console.error(e);process.exitCode=1});
