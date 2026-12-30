'use strict';
// Public 0.6.354 client, isolated synthetic battles. No live game or player data.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const {official,worker,verify}=require('./boss677.official.cjs');
const {make,cold,A}=official(true),replay=worker();
const input=(s,anchor,mode=5)=>({raw:JSON.stringify(s),window310:mode,safe685:true,first:false,anchor690:anchor,
  chroma685:s.adv.zone.chroma===2?PCC.awayChroma685(s.adv.zone.id,s.adv.zone.foe??s.adv.zone.id):null});
const shot=(r)=>[r.elapsed,r.balls,r.target];
const ref=(s,t,ms)=>{const r=cold(JSON.stringify(s),ms,true,t);return [r.elapsed,r.balls,r.id]};
const x=make({id:150,tries:0}),at=x.lastTick-802;
const msg=input(x,at);
const d=replay.message({...msg,clock699:{upper:at+1}});
assert.equal(d.elapsed,57121);
assert(d.adjacent,'the earlier implementation trusted one clock reading');
assert.deepEqual(shot(d.adjacent),ref(x,at+1,d.adjacent.ms));
assert.equal(d.adjacent.elapsed,null);
assert.equal(d.adjacent.anchor,at+1);
assert.equal(cold(msg.raw,58721,false,at+1).balls,0);
assert.equal(cold(msg.raw,300000,false,at+1).balls,4);
assert.equal(replay.message({...msg,clock699:{upper:at}}).adjacent,undefined);
assert.equal(replay.message({...msg,clock699:{upper:x.lastTick+1}}).target,undefined);
let pairs=0,forecasts=0,landings=0;
for(const id of [150,144,483])for(const chroma of [false,true])for(const step of [0,1,5]){
  const s=make({id,chroma,step,tries:step===1?820:0,variant:step%2});
  if(step)s.buffs.capture={key:'golden-razz-berry',until:s.lastTick+61000};
  const start=s.lastTick-140-step,req=input(s,start,step===5?10:5);
  const snapshot=req.raw;
  const a=replay.message({...req,clock699:{upper:start+3}});
  assert.deepEqual(shot(a),ref(s,start,req.window310*60000));
  assert(a.adjacent);
  assert.deepEqual(shot(a.adjacent),ref(s,start+1,a.adjacent.ms));
  assert.deepEqual(shot(replay.message(req)),shot(a));
  assert.equal(snapshot,JSON.stringify(s));pairs++;
  const cfg={lag:14,spread:2,gap:96,limit:103000,upper:start+3,scan:true,prefer:0};
  const next=replay.message({...req,ahead699:cfg});
  assert(!next.error,next.error);
  assert(next.ahead);const p=next.ahead;
  assert(p.count>=0&&p.count<=10);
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
assert.equal(replay.message({...msg,ahead699:{lag:-1,spread:2,gap:0,limit:1,scan:true}}).target,undefined);
const saved=replay(msg.raw,5,false,true,true,at);
verify(cold(msg.raw,300000,true,at),saved,'reused after candidates');
console.log('PASS AWAY699 ±clock, first missed at +1ms,',pairs,'paired windows,',forecasts,'future probes,',landings,'chosen future starts');
