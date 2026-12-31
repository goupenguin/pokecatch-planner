'use strict';
// Public clients, isolated synthetic battles. No live game or player data.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const {official,worker,verify}=require('./boss677.official.cjs');
const {make,cold,A,build}=official(true),replay=worker({meter:true});
const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync('chrome/game.js','utf8');
const choose=vm.runInNewContext(source.slice(source.indexOf('  function choose699('),source.indexOf('  function observe699('))+'\nchoose699');
const decision=d=>{const r=choose({turn:2,round:1,cost:1500,model:{shift:.125}},d);return [r.pick.anchor,r.wait,r.covered,r.backup?.balls]};
let single=0,full=0,cut=0,probes=0;
const input=(s,anchor,mode=5)=>({raw:JSON.stringify(s),window310:mode,safe685:true,first:false,anchor690:anchor,
  chroma685:s.adv.zone.chroma===2?PCC.awayChroma685(s.adv.zone.id,s.adv.zone.foe??s.adv.zone.id):null});
const shot=(r)=>[r.elapsed,r.balls,r.target];
const ref=(s,t,ms)=>{const r=cold(JSON.stringify(s),ms,true,t);return [r.elapsed,r.balls,r.id]};
// Both fixtures have a first ball hit at the primary clock, a later first
// throw at +1 ms, and no hit inside the adjacent short settlement.
const edge=build.id==='0640'?{tries:590,elapsed:42561,balls:1}:{tries:0,elapsed:57121,balls:4};
const x=make({id:150,tries:edge.tries}),at=x.lastTick-802;
const msg=input(x,at);
const d=replay.message({...msg,clock699:{upper:at+1}});
assert.equal(d.elapsed,edge.elapsed);
assert.deepEqual(shot(d),ref(x,at,d.ms));
assert(d.adjacent,'the earlier implementation trusted one clock reading');
assert.deepEqual(shot(d.adjacent),ref(x,at+1,d.adjacent.ms));
assert.equal(d.adjacent.elapsed,null);
assert.equal(d.adjacent.anchor,at+1);
assert.equal(cold(msg.raw,edge.elapsed+1600,false,at+1).balls,0);
assert.equal(cold(msg.raw,300000,false,at+1).balls,edge.balls);
assert.equal(replay.message({...msg,clock699:{upper:at}}).adjacent,undefined);
assert.equal(replay.message({...msg,clock699:{upper:x.lastTick+1}}).target,undefined);
let pairs=0,forecasts=0,landings=0;
for(const id of [150,144,483])for(const chroma of [false,true])for(const step of [0,1,5]){
  const s=make({id,chroma,step,tries:step===1?820:0,variant:step%2});
  if(step)s.buffs.capture={key:'golden-razz-berry',until:s.lastTick+61000};
  const start=s.lastTick-140-step,req=input(s,start,step===5?10:5);
  const snapshot=req.raw;
  const t0=replay.ticks();
  const a=replay.message({...req,clock699:{upper:start+3}});
  cut+=replay.ticks()-t0;
  const t1=replay.ticks();
  const both=replay.message({...req,clock699:{upper:start+3,prefer:1}});
  full+=replay.ticks()-t1;
  assert.equal(both.adjacent.ms,both.ms);
  assert.deepEqual(decision(a),decision(both),'same wait and backup as full replay');
  const t2=replay.ticks();
  assert.deepEqual(shot(a),ref(s,start,req.window310*60000));
  assert(a.adjacent);
  assert.deepEqual(shot(a.adjacent),ref(s,start+1,a.adjacent.ms));
  assert.deepEqual(shot(replay.message(req)),shot(a));
  single+=replay.ticks()-t2;
  assert.equal(snapshot,JSON.stringify(s));pairs++;
  const cfg={lag:14,spread:2,gap:96,limit:103000,upper:start+3,scan:true,prefer:0};
  const t3=replay.ticks();
  const next=replay.message({...req,ahead699:cfg});
  probes+=replay.ticks()-t3;
  assert(!next.error,next.error);
  assert(next.ahead);const p=next.ahead;
  assert(p.count>=0&&p.count<=8);
  forecasts+=p.count;
  if(p.delay){
    assert(p.delay>=1300&&p.delay<=1970);
    assert.equal(p.anchor,s.lastTick+p.delay+cfg.lag);
    cold(req.raw,p.delay+cfg.lag,true,start);
    const after=JSON.parse(JSON.stringify(A.Game.S));
    after.lastTick=p.anchor+cfg.gap;
    const match=ref(after,p.anchor,cfg.limit);
    assert.deepEqual([p.elapsed,p.balls,id],match);
    landings++;
  }
}
assert(landings>=1);
assert(single>0&&full>cut&&cut>single);
console.log('AWAY699 worker battle steps',JSON.stringify({single,full,cut,probes}));
assert.equal(replay.message({...msg,ahead699:{lag:-1,spread:2,gap:0,limit:1,scan:true}}).target,undefined);
const saved=replay(msg.raw,5,false,true,true,at);
verify(cold(msg.raw,300000,true,at),saved,'reused after candidates');
console.log('PASS AWAY699 ±clock, first missed at +1ms,',pairs,'paired windows,',forecasts,'future probes,',landings,'chosen future starts');
