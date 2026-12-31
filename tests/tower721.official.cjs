'use strict';
// Compare the saved, ordered tower roster with the unmodified native selector.
// The fixtures never enter a player's profile or contact the game.
const assert=require('node:assert/strict');
const {official}=require('./boss677.official.cjs');
const {A,build}=official(),{Game:G,Tower:T}=A;
global.self=global;
for(const file of ['core','tower-engine','tower'])require('../chrome/'+file+'.js');
const plain=v=>JSON.parse(JSON.stringify(v)),clock=Date.parse('2026-12-30T16:00Z');
G.setClock(clock);
const week=T.weekKey();
assert.equal(A.CONFIG.TEAM_SIZE,6);assert.equal(T.levelOf(1),50);
let checks=0;
function sample(name,spec,extra=()=>{}){
  const s=G.freshState();
  s.trainer={id:721,since:1};s.lastTick=clock;
  s.mons=spec.map((x,i)=>{
    const [id,level=50,shiny=false,rank=0,props]=Array.isArray(x)?x:[x];
    if(shiny)s.dex[id]={caught:1,shiny:true};
    return {uid:'u'+i,id,level,shiny,rank,...props};
  });
  extra(s);
  G.sandbox(s,()=>{
    s.adv={tower:{},chapter:83,unlocked:100};
    const run=T.newRun(),snap=PCP.slim(plain(s),{client640:build.id==='0640'});
    function verify(){
      snap.tower.runFloor=run.floor;
      const before=JSON.stringify(run),expected=Array.from(T.team(),id=>T.runMon(id));
      const result=PCT.lineup721(snap,run,week);
      assert.deepEqual(result.team,expected.map(m=>({i:m.id,l:m.level,s:!!m.shiny})),name+' floor '+run.floor);
      assert.equal(result.reserve,T.left()-expected.length);
      assert.equal(result.knocked,T.fit()-T.left());
      assert.equal(result.level,T.levelOf(run.floor));assert.equal(result.floor,run.floor);
      assert.equal(JSON.stringify(run),before,'must not write stats, sort, or transform the saved team');
      checks++;
      return result;
    }
    if(name==='seven'){
      // Squirtle is the seventh. A favourable fire matchup cannot move it
      // into the six before an actual knockout frees a slot.
      let r=verify();assert.equal(r.reserve,1);assert.equal(r.next.i,7);
      assert(!r.team.some(m=>m.i===7));T.runMon(T.team()[0]).hp=0;
      r=verify();assert.equal(r.team.at(-1).i,7);assert.equal(r.next,null);
      for(const m of run.mons)delete m.hp;
      assert.equal(PCT.lineup721(snap,{...run,week:'2026-12-21'},week),null);
      assert.equal(PCT.lineup721(snap,{...run,floor:2},week),null);
      assert.equal(PCT.lineup721(snap,{...run,mons:[{...run.mons[0],hp:NaN}]},week),null);
      assert.equal(PCT.lineup721(snap,{...run,mons:[run.mons[0],run.mons[0]]},week),null);
    }
    if(name==='locations'){
      const r=verify();assert.ok(r.unavailable>=2);
      assert(r.team.some(m=>m.i===9)&&!r.team.some(m=>[25,52].includes(m.i)));
    }
    if(name==='levels'){
      const r=verify();assert.equal(r.low,1);assert(r.team.some(m=>m.l===40));assert(r.team.some(m=>m.l===60));
      assert(r.team.every(m=>m.l>=40));assert.equal(r.team.at(-1).l,61);
    }
    if(name==='species')assert.ok(verify().same>=2);
    const plate=run.mons.find(m=>m.forms?.length>1);
    if(name==='plates')assert(plate);
    for(const floor of [1,2,7,14,25,35,50,105]){
      run.floor=floor;
      for(const m of run.mons)delete m.hp;
      if(plate)plate.id=plate.forms[floor%plate.forms.length];
      verify();
      for(const m of run.mons){m.hp=0;verify()}
    }
  });
}
sample('seven',[1,2,3,5,6,7,8]);
sample('species',[25,[25,50,true],[6,55],[6,60,true],17201,90025,150]);
sample('mega',[6,70061,70062,70031,3,[70061,52,true]]);
sample('forms',[386,38601,38602,38603,479,47901,47905]);
sample('plates',[49317,493,49302,[49316,60,true],150,151]);
sample('levels',[[1,39],[2,40],[3,60],[4,61],[5,61],[6,62],[7,100],[8,55],[9,65],[10,61]]);
sample('locations',[1,2,[25,50,false,0,{reg:'kanto2'}]],s=>{
  s.link={side:'from',to:'johto'};
  s.pension={mons:[{mon:{id:52,uid:'care',level:50}}]};
  s.under={slots:[{mons:[{id:9,uid:'under',level:50}]}]};
});
sample('same-overlevel',[[25,45],[25,100,true],[6,60],[6,61],1,2,3,4,5,7,8,9]);
sample('taste',Array.from({length:18},(_,i)=>[i+1,80,i%3===0,i%2,{taste:{h:'spa',up:{spe:i,atk:9},sw:{}}}]));
G.setClock(null);
console.log('PASS',build.version,'tower selection',checks,'states, 9 fixtures');
