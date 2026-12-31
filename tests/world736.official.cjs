'use strict';
// The official VM's local source hook supplies only calendar / roster fixtures.
// Its state machine, type chart, auto team, power and plan are unmodified.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
const dir=process.env.PCP_DIST633||path.join(__dirname,'../dist');
const file=path.join(dir,'public-0640-app.js');
assert.equal(client(file).id,'0640');
const A=loadOfficialBundle(file).win,G=A.Game,W=A.WorldBoss;
G.load();A.location.hostname='localhost';
global.self=global.window=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f);
const D=Object.fromEntries(['species','moves','bloc','boss','wbstats'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const day=864e5,first=Date.parse('2026-12-25T17:00:00Z');
let now=first,cache;
assert(W.useSource({get:()=>cache,now:()=>now}));
const base=[493,49301,49317,289,308,184,660,6,70061,70062,150,71501,71502,382,383,384,131,212,212,473,359,460,248,376,534,143,130,437,149,65,445,468,591,153,298,680,318,241,475,448,56,689];
const mons=base.map((id,i)=>({uid:'q'+i,id,level:i<20?100:60+i%41,rank:i<10?5:i%6,shiny:i%2===0}));
const slim=mon=>({u:mon.uid,i:mon.id,l:mon.level,r:mon.rank,s:+mon.shiny,w:'box'});
Object.assign(G.S,{mons,adv:{badges:['Maître Sinnoh']},wb:{},under:{slots:[]}});
const snap=(normal=0)=>({client640:true,mons:mons.map(slim),world736:PCP.worldState736(G.S,cache,now,normal)});
let calendars=0,teams=0,checks=0,powers=0,extraApart=0;
function clock(){
  const w=snap().world736,official=W.state(),two=W.second();
  assert.equal(w.stage,official.phase);assert.equal(w.n,official.n);
  if(official.phase==='shield')assert.equal(w.day,official.day);
  if(official.captureEnd)assert.equal(w.captureEnd,official.captureEnd);
  if(two?.phase==='shield'){assert(w.two);assert.equal(w.day,two.day);assert.equal(w.type,two.type)}
  calendars++;
}
for(const dt of ['2026-03-27T17:00:00Z','2026-10-23T16:00:00Z','2026-12-25T17:00:00Z']){
  const start=Date.parse(dt);
  for(let h=-2;h<=24*15;h++)for(const delta of [-1,0,1]){
    now=start+h*36e5+delta;
    cache={first:start,at:now,ed:{n:Math.max(1,W.editionAt(start,now)),boost:{1:2}}};
    clock();
  }
}
function check(){
  const s=snap(),w=s.world736,phase=w.two?W.second():W.state(),calc=PCC.worldShield736(s,D.wbstats);
  assert.equal(calc.issue,'');assert.equal(w.left,W.left(phase));assert.equal(w.boost,phase.boost);
  const all=new Set();
  for(const run of calc.runs){
    const native=Array.from(W.autoTeam(phase));
    // The planner also honours the user's restriction against fielding a
    // Mega alongside its base. The public auto-picker itself allows that pair.
    const conflict=(x,y)=>[[x,y],[y,x]].some(([a,b])=>G.isMegaMon(a)&&A.FORMS.baseOf(a.id)===b.id);
    const chosen=[],score=m=>W.power(m)*W.typeMul(m,phase);
    for(const m of mons.filter(m=>!W.resting(m.uid,phase)&&!G.isArceus(m.id)).sort((a,b)=>score(b)-score(a))){
      if(chosen.some(x=>G.beingOf(m)===G.beingOf(x)||G.teamApart(m,x)||conflict(m,x)))continue;
      chosen.push(m);if(chosen.length===6)break;
    }
    const ids=chosen.map(x=>x.uid);
    if(native.some(m=>native.some(x=>conflict(m,x))))extraApart++;
    else assert.deepEqual(ids,native.map(x=>x.uid));
    assert.deepEqual(run.team.map(x=>x.m.u),ids,'team '+w.type);
    for(const x of run.team){
      assert(!all.has(x.m.u));all.add(x.m.u);assert(!PCP.isGod736(x.m.i));
      assert.equal(x.mul,W.typeMul(mons.find(y=>y.uid===x.m.u),phase));
    }
    for(const roll of [0,.001,.25,.5,.99,1]){
      const expected=W.plan(chosen,phase.boost,roll,phase),mine=calc.estimate(run.team.map(x=>x.m),roll);
      assert.equal(mine.dur,expected.dur);assert.equal(mine.dmg,expected.dmg);checks++;
    }
    const counter=W.mine(phase);
    for(const id of ids)counter.used[id]=1;
    counter.n++;teams++;
  }
  assert.equal(snap().world736.left,0);
  assert.deepEqual(PCC.worldShield736(snap(),D.wbstats).runs,[]);
}
for(const d of [0,1,2]){
  now=first+d*day+500;
  cache={first,ed:{n:1,boost:{1:2,2:1.5}}};
  G.S.wb={ed:1,day:d,n:d,used:{q3:1,q4:1}};
  check();
}
const fallAt=first+day+500,allTypes=Object.keys(A.TYPE_CHART);
for(const type of allTypes){
  const s2={at:fallAt,hp:900,dealt:0,types:[type,null,null],hpx:[1.28,1.64,1.18,1.27]};
  cache={first,ed:{n:1,fallAt,s2,boost:{1:2}}};now=fallAt+500;
  G.S.wb={ed:1,day:1,n:3,used:{q4:1}};
  const locked=snap();assert.equal(locked.world736.left,0);assert.equal(snap(18).world736.left,3);
  assert.equal(PCC.worldBattle736(locked,now).issue,'');
  assert.match(PCC.worldShield736(locked,D.wbstats).issue,/先完成/);
  for(const dealt of [0,299,300,301,599,600,700]){
    s2.dealt=dealt;
    s2.types=[type,dealt>=300?'water':null,dealt>=600?'ground':null];
    G.S.wb={caught:1,ed:1,day:1,n:3,used:{q4:1},s2:{ed:1,day:0,n:3,used:{q7:1}}};
    clock();check();
  }
  s2.fallAt=now;clock();assert(snap().world736.second);
  assert.equal(PCC.worldBattle736(snap(),now).tier,1);
  for(const off of [day-1,day,2*day-1,2*day,2*day+1]){now=fallAt+off;clock()}
}
now=first+300;
cache={first,ed:{n:1,boost:{0:1.5}}};
const normal=PCC.worldShield736(snap(),D.wbstats);
for(const id of Object.keys(D.species.sp).map(Number))for(const level of [1,53,100])for(const rank of [0,1,5]){
  const mon={id,rank,level,shiny:!!(id%2)};
  assert.equal(normal.power(slim(mon)),W.power(mon),'power '+id+' level '+level+' rank '+rank);powers++;
}
now=first+7*day;assert(snap().world736.stale);assert.equal(snap().world736.left,0);
assert.equal(PCC.worldShield736(snap(),D.wbstats).runs.length,0);
assert.equal(PCC.worldBattle736(snap(),now).elite,false);
console.log('PASS world calendar',calendars,'teams',teams,'damage',checks,'power',powers,'additional mega exclusions',extraApart);
