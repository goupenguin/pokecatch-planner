'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584; C.setData(D);
const team=[248,473,461,464,471,131].map((i,k)=>({u:'own'+k,i,l:100,r:5,w:'box',s:0}));
const snap={seed:{id:'sim661',since:1},mons:team,dexCaught:[],dexShiny:[],elite:{},team:team.map(x=>x.u)};
const sh=C.shinyCtx(snap),ctx={C,D,PCP,SNAP:snap,SH:sh,nm:String,monBy:u=>team.find(m=>m.u===u)};
const slots=team.map(m=>({uid:m.u,species:m.i,level:100,rank:5}));
const args={C,D,slots,bid:145,snap,sh,samples:4000};
const offers=[6,9,17,65,67,68,71,76,80,91,94,142].map((i,k)=>({key:'p'+k,i,l:100,r:5,s:0,tier:4,bonus:15}));
const sim=(n,steps,wins=n,dealt=1)=>({win:wins/n,dealt,samples:n,trial:{n,wins,meanWinSteps:steps,meanTurns:20,aura:1,hp:6000}});
const real=C.bossWin;
test.afterEach(()=>{C.bossWin=real;C.ensureTiers(snap)});
test('full wins: fastest in position 12 makes the shortlist, one loss never wins the tie',()=>{
  const counts=[];
  C.bossWin=(id,t,sh,n,opt)=>{
    const g=t.find(x=>x.borrowed),k=offers.findIndex(o=>o.i===g?.i);
    counts.push(n);
    return k<0?sim(n,55):k===10?sim(n,1,opt?.trialSeed===9713291?n-1:n):sim(n,k===11?20:50+k,n,k===11?.98:1);
  };
  const r=BC.rankLoans({...args,offers});
  assert.equal(r.ranked[0].offer.i,142);
  assert.equal(r.ranked[0].samples,4000);
  assert.equal(r.ranked[0].wins,4000);
  assert.equal(r.base.samples,4000);
  assert.equal(r.ranked[0].trial.meanWinSteps,20);
  assert(C.bossUpgrade514(r.ranked[0],r.base));
  assert.ok(counts.filter(n=>n===2000).length<=18);
  assert.equal(counts.filter(n=>n===128).length,12);
  const risk=BC.rankLoans({...args,offers:offers.slice(-2)});
  assert.equal(risk.ranked[1].wins,3999);
  assert.equal(risk.ranked[1].offer.i,94);
  assert.ok(!C.bossUpgrade514(risk.ranked[1],risk.base));
});
test('a reliable improvement outranks a lower average that lost one of the speed comparisons',()=>{
  C.bossWin=(id,t,sh,n,opt)=>{
    const g=t.find(m=>m.borrowed);
    if(!g)return sim(n,40);
    if(g.i===6)return sim(n,opt?.trialSeed===9713291?43:15);
    return sim(n,35);
  };
  const r=BC.rankLoans({...args,offers:offers.slice(0,2)});
  assert.equal(r.ranked[0].offer.i,9);
  assert.equal(r.ranked[0].confirmed,true);
  assert.equal(r.ranked[1].confirmed,false);
  assert.equal(r.ranked[1].trial.meanWinSteps,29);
});
test('do not promote missing or contradictory timing evidence',()=>{
  const r=(steps,a,b)=>({...sim(4000,steps),streams:[1,1],stepStreams:a==null?undefined:[a,b]});
  assert.equal(C.bossUpgrade514(r(20),r(25)),false);
  assert.equal(C.bossUpgrade514(r(20,14,26),r(25,25,25)),false);
  assert.equal(C.bossUpgrade514(r(20,20,20),r(25,25,25)),true);
  assert.equal(C.bossUpgrade514(r(20,18,19),r(25,25,25)),false);
  assert.equal(C.bossUpgrade514(r(20,0,40),r(50,50,50)),false);
  assert.equal(C.bossUpgrade514({...r(20,20,20),streams:[1,.999999]},r(25,25,25)),false);
});
test('truncated samples and inconsistent wins do not appear as a completed estimate',()=>{
  for(const samples of [400,2000,4000]){
    for(const change of [r=>({...r,cut:true}),r=>({...r,trial:null}),r=>({...r,win:.25}),r=>({...r,trial:{...r.trial,n:5}}),r=>({...r,samples:2})]){
      C.bossWin=(id,t,sh,n,opt)=>opt?.trialSeed===7353323?sim(n,40):change(sim(n,26));
      assert.equal(BC.simulateTeam({...args,samples}).ok,false);
      assert.equal(BC.rankLoans({...args,offers,samples}).ranked.length,0);
    }
  }
});
test('one missed win stays visible in both views and does not look like the reference team',()=>{
  BC._state.samples=4000;
  C.bossWin=(id,t,sh,n,opt)=>sim(n,40);
  BC.openWith(ctx,145,'normal',team);
  assert.equal(BC._state.baseline.wins,4000);
  C.bossWin=(id,t,sh,n,opt)=>sim(n,32,opt?.trialSeed===9713291?n-1:n);
  BC._state.lastResult=BC.simulateTeam(args);
  BC._state.loanRank=BC.rankLoans({...args,offers:offers.slice(0,2)});
  const html=BC.renderPage(ctx);
  assert.match(html,/3999\s*\/\s*4000/);
  assert.match(html,/少赢 1 场/);
  assert.doesNotMatch(html,/和对照队一样|4×约|<b>100(?:\.0+)?%/);
  assert.doesNotMatch(PCP.simPct575(.999999,4000),/^100/);
  BC._state.loanRank=null;
});
test('same slot order, daily mode on both streams, typed tastes and move exclusions survive ranking',()=>{
  const got=[];
  C.bossWin=(id,t,sh,n,opt)=>{
    if(t[1].borrowed)got.push({t,n,opt});
    return sim(n,31);
  };
  const cards=[{...offers[0],taste:{up:{spd:2}}},{...offers[0],taste:{up:{spa:2}}},{...offers[0],taste:{up:{spa:2}},b:[2]}];
  const pair=slots.map(x=>({...x}));pair[3].borrowed=true;
  const rank=BC.rankLoans({...args,slots:pair,mode:'daily',loanSlotIdx:1,offers:cards});
  assert.equal(rank.stats.unique,3);
  assert.equal(rank.ranked.length,3);
  assert.equal(got.length,9);
  assert(got.every(v=>v.opt?.daily472&&v.t.length===6&&v.t[3].borrowed&&v.t[1].i===6));
  assert(got.some(v=>v.t[1].b?.[0]===2));
  assert.equal(BC.rankLoans({...args,slots:pair,loanSlotIdx:1,offers:cards}).ranked.length,0);
});
test('real calculator matches the planner with the same team at each sample size',()=>{
  const untouched=JSON.stringify(snap);
  for(const samples of [400,2000,4000]){
    const r=BC.simulateTeam({...args,samples});
    const q=samples===4000?C.raidReplay91(145,team,sh):C.bossWin(145,team,sh,samples);
    assert.equal(r.ok,true);assert.equal(r.samples,samples);
    assert.equal(r.wins,q.trial.wins);assert.equal(r.trial.meanWinSteps,q.trial.meanWinSteps);
    assert.equal(C.bossTime514(r,4),C.bossTime514(q,4));
    const ranked=BC.rankLoans({...args,samples,offers:offers.slice(-2)});
    for(const row of ranked.ranked){
      const o=row.offer;
      const after=BC.simulateTeam({...args,samples,slots:slots.slice(0,5).concat({uid:o.key,species:o.i,level:o.l,rank:o.r,borrowed:true,tier:o.tier,bonus:o.bonus})});
      assert.equal(row.samples,samples);assert.equal(row.wins,after.wins);assert.equal(row.trial.meanWinSteps,after.trial.meanWinSteps);
    }
  }
  assert.equal(JSON.stringify(snap),untouched);
});
