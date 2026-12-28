'use strict';
// Run the pre-change and integrated engines on identical synthetic snapshots.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const read=(file,old)=>old?execFileSync('git',['show','bc8b424:chrome/'+file+'.js'],{encoding:'utf8',maxBuffer:8<<20}):
 fs.readFileSync('chrome/'+file+'.js','utf8');
const data={boss:require('../chrome/data/boss.json')};
const zones=Object.keys(JSON.parse(read('calc').match(/const LZT=(.+?);/)[1])).map(Number);
function load(old){
 const ctx={};
 // Compare uncached setTiers(s) vs cached ensureTiers(s) on current boss tables; Part 2 keeps bc8b424 game.js baseline.
 new Function('globalThis','window','self',read('calc',false))(ctx,ctx,ctx);
 const C=ctx.PCC;
 C.setData(data);
 let calls=0;
 const set=C.setTiers;
 C.setTiers=s=>{calls++;set(s)};
 return {C,draw:s=>old?C.setTiers(s):C.ensureTiers(s),count:()=>calls};
}
const a=load(true),b=load(false),id=73831,zone=a.C.bossZone(id);
const s={seed:{id:7,since:1},dexCaught:Array.from({length:721},(_,i)=>i+1),elite:{[zone]:{r:{t:4}}}};
function compare(snap,expectRebuild=true){
 const baseline=b.count();
 a.draw(snap);b.draw(snap);
 assert.equal(b.count()-baseline,+expectRebuild);
 assert.equal(a.C.tierKey(),b.C.tierKey());
 assert.deepEqual(zones.map(i=>b.C.zoneInfo(i)),zones.map(i=>a.C.zoneInfo(i)));
}
compare(s);compare(s,false);
for(const [tier,shiny] of [[5,false],[5,true],[0,false],[2,false]]){
 for(const {C} of [a,b]){
  assert(C.setBattleMode(id,tier,shiny));
  assert(C.zoneInfo(id).active);
 }
 compare(s);assert(!b.C.zoneInfo(id).active);compare(s,false);
}
s.elite[zone].r.t=5;compare(s);
s.dexCaught.splice(143,1);compare(s);
s.seed.id++;compare(s);
compare(structuredClone(s));compare(s);
b.C.setTiers(null);compare(s);
b.C.setTiers(s);compare(s);
for(const {C} of [a,b])C.setData({boss:{...data.boss,bosses:data.boss.bosses.slice().reverse()}});
compare(s);compare(null);compare(s);
const app=read('app');
assert(app.includes('if(SNAP)C.ensureTiers(SNAP)')&&app.includes('SH=nextShiny;try{C.ensureTiers(s)}'));
const times=[[],[]];
for(let round=0;round<9;round++)for(const i of round%2?[1,0]:[0,1]){
 const engine=i?b:a;
 const start=performance.now(),count=engine.count();
 for(let j=0;j<500;j++)engine.draw(s);
 const ms=performance.now()-start;
 assert.equal(engine.count()-count,i?0:500);
 if(round>=2)times[i].push(ms);
}
console.log('PASS same snapshot, owner, mutable fields, null, restore, boss data, battle modes, 500 -> 0 rebuilds, ms',times.map(x=>x.sort((a,b)=>a-b)[3].toFixed(2)));

function match(old){
 const text=read('game',old),begin=text.indexOf('const targets=new Map(saveLv.list'),end=text.indexOf('const eta=(t,done)',begin);
 assert(begin>0&&end>begin);
 // The legacy lookup uses the yellow line. Its mode lives outside this extracted block since VX648.
 return Function('saveLv','ids','saveSnapshot','red648=false',text.slice(begin,end)+';return ids.slice(1).map(id=>targets.get(id)||capped.get(id))');
}
const [previous,current]=[true,false].map(match);
function team(leader,missing){
 const ids=[leader,2,3,4,5,6].map(String);
 const rows=ids.slice(1).filter(id=>!missing.includes(+id)).map(uid=>({uid,l:75}));
 const all=Array.from({length:900},(_,i)=>({u:i+1,l:100}));
 let visits=0;
 const snapshot={mons:{*[Symbol.iterator](){for(const m of all){visits++;yield m}}}};
 const left=previous({list:rows},ids,snapshot),count=visits;
 visits=0;
 assert.deepEqual(current({list:rows},ids,snapshot),left);
 return [count,visits];
}
assert.deepEqual(team(900,[]),[900,0]);
assert.deepEqual(team(900,[2]),[900,2]);
assert.deepEqual(team(1,[2,3,4,5,6]),[6,6]);
assert.deepEqual(team(903,[2,5]),[900,5]);
console.log('PASS ETA lookup excludes leader, 900 -> 0 or 2, passenger data unchanged');
