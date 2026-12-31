'use strict';
// Real calculator, worker-facing data and local synthetic snapshots only.
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const name of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+name);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;
C.setData(D);
const mons=[248,473,461,464,471,131].map((i,j)=>({i,u:'test'+j,l:100,r:5,s:1,w:'box'}));
const slots=mons.map(({i,u,l,r,s})=>({species:i,uid:u,level:l,rank:r,shiny:!!s}));
const world={types:['fire','fairy','water'],hpx:[2,3,1.45,1.65],second:true,n:4,caught:true};
const base={client640:true,mons,team:mons.map(m=>m.u),dexCaught:[493],dexShiny:[],elite:{493:{t:4,ed:4}},world736:world,seed:{since:1,id:'fixture736'}};
const snap=w=>({...base,world736:w}),old={...base,client640:false};
const name=i=>D.species.sp[i].n;
const list=s=>BC.listBosses(D,C,s,name);
const get=s=>list(s).find(x=>x.bid===493);
const original=JSON.stringify(base);
const modes=['normal','elite1','elite2','elite3','elite4','elite5','chroma'];
const options=(s,mode,team=slots)=>({bid:493,entry:get(s),slots:team,snap:s,mode,C,D,samples:64,trialSeed:426});
const run=(s,mode,team)=>BC.simulateTeam(options(s,mode,team));
assert.equal(get(old),undefined);
assert.equal(run(old,'normal').ok,false);
assert.deepEqual(get(base).modes,modes);
assert.equal(list(base).filter(x=>x.bid===493).length,1);
assert.equal(get(base).defaultMode,'elite5');
assert.equal(C.is640(),true);
assert.equal(get(snap({...world,n:5})).defaultMode,'elite1');
assert.equal(get({...base,elite:{493:{t:5,ed:4}}}).defaultMode,'chroma');
assert.equal(get(snap({...world,caught:false})).defaultMode,'normal');
assert.equal(get(snap({...world,second:false})).defaultMode,'normal');
const partial=snap({...world,types:['fire',null,null],type:'fire',second:false});
assert(run(partial,'normal').ok);
const fight=C.bossTrials661;
let calls=0;
C.bossTrials661=(...args)=>{calls++;return fight(...args)};
try{
  for(const mode of modes.slice(1))for(const s of [partial,snap(null)]){
    const denied=run(s,mode);
    assert.equal(denied.ok,false);
    assert.match(denied.err,/未.*揭晓/);
    assert.equal(denied.win,undefined);
  }
  for(const id of [493,...Array.from({length:17},(_,i)=>49301+i)]){
    const withSelf=[{...slots[0],species:id},...slots.slice(1)];
    for(const mode of ['normal','elite3','chroma']){
      const result=run(base,mode,withSelf);
      assert.equal(result.ok,false);
      assert.match(result.err,/不能挑战自己/);
    }
    const rejected=BC.rankLoans({...options(base,'elite3',withSelf),offers:[{i:68}]});
    assert.equal(rejected.stats.screened,0);
    assert.match(rejected.err,/不能挑战自己/);
  }
  const rejected=BC.rankLoans({...options(partial,'elite1'),offers:[{i:68}]});
  assert.equal(rejected.stats.verified,0);
  assert.equal(calls,0,'no simulations for self fights or hidden types');
}finally{C.bossTrials661=fight}
for(const mode of modes){
  const result=run(base,mode);
  assert.equal(result.ok,true,mode+' '+result.err);
  assert.equal(result.samples,64);
  assert(result.hp>0);
  if(mode!=='normal')assert.match(result.note,/火、妖精、水.*随机/);
  assert.equal(C.zoneInfo(493).tier,5,'restore the current tier after a preview');
}
const live=snap({...world,live:['fairy','fire','water'],phase:1});
assert.match(run(live,'chroma').note,/妖精 → 火 → 水/);
const oldRow=list(old).find(x=>x.bid===150);
assert.equal(C.is640(),false);
assert(BC.simulateTeam({...options(base,'normal'),bid:150,snap:old,entry:oldRow}).ok);
assert.equal(C.is640(),false);
const r1=run(base,'elite5'),r2=run(snap({...world,hpx:[2,4]}),'elite5'),r3=run(base,'elite5');
assert(r2.hp>r1.hp);
assert.equal(r1.hp,r3.hp);
assert.equal(r1.wins,r3.wins);
const ranked=BC.rankLoans({...options(base,'elite1'),offers:[{i:68,l:100,r:5,s:1},{i:49301,l:100,r:5}]});
assert.deepEqual(ranked.ranked,[],'no friend loans against the world boss, even non-legendaries');
assert.equal(ranked.stats.screened,0);
const ctx={C,D,PCP,SH:C.shinyCtx(base),SNAP:base,nm:name};
BC.openWith(ctx,493,null,mons);
assert.equal(BC._state.bid,493);
assert.equal(BC._state.mode,'elite5');
const html=BC.renderPage(ctx);
assert.match(html,/<option value="493" selected>阿尔宙斯<\/option>/);
assert.match(html,/火、妖精、水.*随机/);
assert.equal(JSON.stringify(base),original,'snapshots remain read-only');
console.log('PASS ARC736 real calculator: both clients, seven modes, 18 self forms, no invalid combat calls, live order, dynamic hp, loans, render');
