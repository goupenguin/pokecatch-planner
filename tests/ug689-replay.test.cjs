'use strict';
// Replay every shortlisted league team twice, with and without reuse. Verify
// each round before the solver combines its win rate, margin and turn count.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','combat-core569','engine-data570','bloc'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
let replay=true,normal=false,checks=0,executed=0,full=0;
global.count689=()=>{if(!normal)executed++};
global.verify689=(z,direct)=>{
  if(!replay)return;
  normal=true;
  try{const expected=direct();assert.deepEqual(z,expected);checks++;full+=expected.n}
  finally{normal=false}
};
const marker='const z=storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt);',run='const r=run(allyU,foeU,na,nf,autoSw,nextRand,elite);';
const source=fs.readFileSync(path.resolve(__dirname,'../chrome/calc.js'),'utf8');
assert(source.includes(marker)&&source.includes(run));
vm.runInThisContext(source.replace(run,'globalThis.count689();'+run).replace(marker,marker+
  'globalThis.verify689(z,()=>storyWinUnits(units,r.enemies,n,-1,new Map(),{...r.opt,leagueTape:null}));'),{filename:'calc.js'});
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);
const ids=[248,473,461,464,471,131,132,445,130,65,149,143,68,94,59,34,18,3,6,9,25,150,644,64602,15,64601,643,70061,70031,71501,25,386,38601,201,289,409,142,376,286];
const mons=ids.map((i,j)=>({i,u:'x'+j,l:j<8?100:88+j%13,r:5-j%3,s:+(j%3===0),w:'box',x:8,b:[]}));
const guests=[409,142,376,65].map((i,j)=>({u:'g'+j,i,l:100,r:5,borrowed:true,s:1,sb:12,bonus:10,statMult:1.1,b:[]}));
const team=mons.slice(0,6).map(m=>m.u);
const base={mons,team,dexCaught:[],dexShiny:[],elite:{},seed:{id:'synthetic',since:4},bossNight:false,story:{unlocked:101,badges:[]}};
const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
for(const [i,region] of regions.entries()){
  const gyms=D.story.chapters.filter(row=>row.league&&row.reg===region).flatMap(row=>row.gyms);
  const s={...structuredClone(base),autoSwitch:i%3!==1,bossNight:!!(i%2),eventTeams:{['league:'+region]:team}};
  const tier=1+i%5,go=(state,rows=guests)=>PCC.league89(state,gyms,tier,region,rows);
  const before=JSON.stringify([s,guests]),prev=executed;
  const first=go(s);
  assert.equal(first.team.length,6);assert(executed>prev);
  assert.equal(JSON.stringify([s,guests]),before);
  const warmed=executed;replay=false;
  const tick=structuredClone(s);tick.mons[0].x++;tick.wildN=81;tick.gold=123;
  assert.deepEqual(go(tick),first);assert.equal(executed,warmed);
  // A different owner or a changed battle rule cannot reuse the old series.
  assert.deepEqual(go({...s,seed:{id:'next',since:2}}),first);
  assert(executed>warmed);replay=true;
  const next=structuredClone(s);next.mons[0].w='pension';next.mons[2].b.push('ice-beam');
  next.mons[1].taste={up:{atk:25},h:'spe'};
  next.mons[5].l=60;next.mons[4].r=0;
  const changed=go(next,guests.slice(1));
  assert(!changed.team.includes('x0')&&!changed.team.includes('g0'));
  console.log('PASS',region,'tier',tier,'auto',s.autoSwitch,'round comparisons',checks);
}
const one=D.story.chapters.find(c=>c.league&&c.reg==='kanto').gyms[0];
const gym={...one,double:true};
const test=(s,rows=guests)=>PCC.league89(s,[gym],3,'kanto',rows);
const fixed=structuredClone(base);
test(fixed);fixed.mons[0].b.push('stone-edge');fixed.mons[0].l=96;test(fixed);
fixed.autoSwitch=false;test(fixed,[]);
console.log('PASS singles and doubles, exact per-round means, wins and turns',checks,'comparisons',full,'reference trials');
let replays=0;
const orig=PCB.todayResult;
PCB.todayResult=(...args)=>{replays++;return orig(...args)};
const today=PCP.ugDate();
let box=structuredClone(mons),bonus=.08;
const best=(opt={},cached=true)=>{
  const {bid=71,taste='atk',...o}=opt;
  return PCB.best(bid,taste,PCB.pool(box),m=>m.s?bonus:0,{today,cand:14,attempt:1,...o,...(cached?{owner:o.owner||'one'}:{owner:null})});
};
function compare(options,miss=true){
  const initial=replays;
  const cached=best(options);
  if(miss)assert(replays>initial);
  assert(cached.team.every(m=>box.includes(m)));
  assert.deepEqual(cached,best(options,false));
  const before=replays;
  const snapshot=structuredClone(cached);
  cached.res.dmg=-1;cached.team.reverse();
  assert.deepEqual(best(options),snapshot);
  assert.equal(replays,before);
  return snapshot;
}
const seed=compare({}),winners=seed.team.map(m=>m.u);
box=structuredClone(box);box[0].x++;
compare({},false);
box.find(m=>m.u===winners[0]).w='under0';
const free=compare({});assert(!free.team.some(m=>m.u===winners[0]));
const chosen=box.find(m=>m.u===free.team[0].u);
chosen.taste={up:{spa:25,atk:25},h:'def'};chosen.l=40;chosen.r=1;compare({});
bonus=.18;compare({},false);
for(const opt of [{attempt:2},{owner:'other'},{today:'2024-04-30'},{bid:89,taste:'spd'},{cand:18}])compare(opt);
assert.throws(()=>best({cand:18,deadline:Date.now()}),/timeout/);
PCB.setMoves(D.moves);compare({cand:18});
const original=PCB.todayResult;
replays=0;
PCB.todayResult=(...args)=>{if(replays===225)throw Error('timeout');return original(...args)};
best({owner:'interrupted'});assert.equal(replays,225);
PCB.todayResult=original;compare({owner:'interrupted'});
console.log('PASS bloc owner/day/attempt/taste/rank/availability, live objects, deadline recovery and data reload');