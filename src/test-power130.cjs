// Run from repo root. Optional second path for the extracted 1.2.2 baseline.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
if(process.argv[2]!=='child'){
 const run=d=>JSON.parse(execFileSync(process.execPath,[__filename,'child',path.resolve(d)],{timeout:400000}));
 const baseline=process.argv[3]?run(process.argv[3]):null;
 const candidate=run(process.argv[2]||'chrome');
 if(baseline)assert.equal(baseline.digest,candidate.digest);
 assert(candidate.sent<candidate.n*721*.1);
 assert(candidate.writes<=candidate.n*.1);
 console.log({baseline,candidate});
 return;
}
const dir=process.argv[3];
global.self=global;
global.fetch=async url=>({json:async()=>require(path.join(dir,url))});
for(const k of ['core','calc','save-worker'])require(path.join(dir,k+'.js'));
let now=Date.parse('2026-12-15T14:00:00Z');
Date.now=()=>now;
const state={trainer:{id:42,since:123},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},team:[1,2,3,4,5,6],
 travel:{to:['kanto']},mons:Array.from({length:721},(_,i)=>({id:i+1,uid:i+1,level:50,xp:0,rank:1,ban:['tackle'],shiny:i%2===0})),dex:{},stats:{},mega:{},under:{slots:[]},elite:{}};
let reply,latest,ack=0,writes=0,sent=0;
global.postMessage=m=>{reply=structuredClone(m)};
const processSave=__pcpCreateSaveProcessor(global),batch=PCP.panelGate123?.();
const sha=require('node:crypto').createHash('sha256');
const n=Number(process.env.SAVE_ROUNDS)||360;
(async()=>{
 const start=process.cpuUsage();
 for(let i=1;i<=n;i++){
  now+=3000;state.stats.battles=i;state.wildN=200+i;state.mons[0].xp=i+.25;
  if(i===51)state.mons[50].level++;
  if(i===83)state.trainer.id++;
  if(i===99)state.mega.g={charizardite:1};
  if(i===118)state.mons[666].ban=['ember'];
  if(i===124)state.mons[77].taste={atk:1};
  if(i===152)state.mons.reverse();
  if(i===196)state.items={'rare-candy':7};
  if(i===220)state.adv.battle={kind:'wild',enemies:[{id:25,shiny:true}]};
  if(i===221)delete state.adv.battle;
  const stale=i===67;
  await processSave({data:{type:'save',id:i,active:true,quiet110:true,patch123:true,ack123:stale?-1:ack,raw:JSON.stringify(state)}});
  assert.equal(reply.type,'result',reply.message);
  const {snapshot:s,delta,calcSignature,signature}=reply;
  if(delta){
    assert(!stale&&i!==83);assert.equal(delta.ref,ack);
    s.mons=latest.mons.slice();
    for(const [k,m] of delta.changes)s.mons[k]=m;
    sent+=delta.changes.length;
  }else sent+=s.mons.length;
  latest=s;ack=i;
  assert.equal(s.mons[0].x,state.mons[0].xp);
  sha.update(signature);sha.update(calcSignature);sha.update(JSON.stringify(reply.wild));
  if(i%17===0||i<=225)sha.update(JSON.stringify(s));
  const skip=batch?.(s,calcSignature,'',now,true);
  if([1,51,83,99,118,124,152,196,220].includes(i))assert(!skip,'unsafe skip '+i);
  if(!skip){JSON.stringify(s);structuredClone(s);writes++}
 }
 const cpu=process.cpuUsage(start);
 console.log(JSON.stringify({n,cpuMs:Math.round((cpu.user+cpu.system)/1000),digest:sha.digest('hex'),sent,writes}));
})().catch(e=>{console.error(e);process.exitCode=1});
