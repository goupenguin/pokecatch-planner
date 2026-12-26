'use strict';
// Compare against the released calculator. No network, accounts or live saves.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),base='bc8b4241c5209b03e24688922ecf5aba0a17fe33';
const sources=[require('node:child_process').execFileSync('git',['show',base+':chrome/calc.js'],{cwd:root,encoding:'utf8'}),
  fs.readFileSync(path.join(root,'chrome/calc.js'),'utf8')];
global.self=global;
require('../chrome/core.js');
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const bid=73831;
function load(src,engine){
  const page={PCP};
  new Function('window','globalThis','self',src)(page,page,page);
  page.PCC.setData(engine?data:{species:data.species,boss:data.boss});
  return page.PCC;
}
function counters(team,cand,win){
  let reads=0;
  return {plan:{team,win,get cand(){reads++;return cand}},reads:()=>reads};
}
function fixture(C,seats,kind,n){
  const all=Array.from({length:40},(_,i)=>({u:i+1,i:i+1,r:3,l:i%2?85:100,s:i%3===0}));
  const team=all.slice(0,seats),cand=kind==='missing'?undefined:all.slice();
  if(cand)cand.splice(8,0,{...all[0]},{...all[7]});
  all.push({...all[1],u:90,s:true});
  const {plan,reads}=counters(team,cand,kind==='skip'?1:0);
  const calls=[];
  C.tasteOf=()=>null;
  C.bossPower=()=>1;
  C.teamLegal=(t,rule)=>{
    calls.push(['legal',t,rule]);
    return kind!=='deny'&&!t.some(m=>m.u===14);
  };
  C.bossWin=(...args)=>{
    calls.push(['sim',...args]);
    if(args[1]===team)return {win:kind==='won'?1:kind==='low'?0:.3,dealt:.99};
    return {win:.5,dealt:.94,cut:args[1].some(m=>m.u===17)};
  };
  const out=C.bossUps(bid,plan,all,{},C.BOSSRULE.plain,n);
  return {calls,out,reads:reads()};
}
let count=0;
for(const engine of [false,true]){
  const pair=sources.map(src=>load(src,engine));
  for(const seats of [0,1,2,5,6])for(const kind of ['normal','missing','skip','won','deny','low'])for(const n of [120,1200]){
    const [old,now]=pair.map(c=>fixture(c,seats,kind,n));
    assert.deepEqual(now.calls,old.calls);
    assert.deepEqual(now.out,old.out);
    assert.equal(old.reads,['skip','won'].includes(kind)?0:seats);
    assert.equal(now.reads,Number(old.reads>0));
    if(kind==='normal'&&seats===6){
      const candidates=now.calls.filter(([k])=>k==='legal').filter(([,team])=>team.some(m=>m.u>6&&m.u!==90));
      assert.equal(candidates.length,6*(engine?12:24));
      assert(now.out.length>0);
    }
    count++;
  }
}
console.log('PASS',count,'exact candidate order, rule checks, simulation arguments, cuts and upgrade results. Six seats: 6 -> 1 candidate reads.');
const species=[9,25,365,154,389,382,70801,134,423,272,465,186,149,184,130,464,503,254,349,383,382];
const saved=PCP.slim({trainer:{id:'fixture443',since:1},adv:{unlocked:101},
  mons:species.map((i,k)=>({uid:'m'+k,id:i,shiny:k%3===0,level:k%2?90:100,rank:k%3+3})),
  team:species.slice(0,6).map((_,k)=>'m'+k)});
function replay(source){
  const C=load(source,true),s=structuredClone(saved);
  C.setTiers(s);
  const sh=C.shinyCtx(s),team=s.mons.slice(0,6),calls=[];
  const {plan,reads}=counters(team,s.mons,0);
  for(const key of ['teamLegal','bossWin']){
    const original=C[key];
    C[key]=(...args)=>{
      const result=original(...args);
      const clean=key==='bossWin'&&result?.trial?{...result,trial:Object.fromEntries(Object.entries(result.trial).filter(([k])=>k!=='meanWinSteps'))}:result;
      calls.push([key,key==='teamLegal'?args:[args[0],args[1],...args.slice(3)],clean]);
      return result;
    };
  }
  const out=C.bossUps(bid,plan,s.mons,sh,C.BOSSRULE.mega,800);
  return {calls,out,reads:reads()};
}
const oldUpsMatch=sources[0].match(/C\.bossUps=\(bid,plan,all[\s\S]*?return res\};/);
const curUpsMatch=sources[1].match(/C\.bossUps=\(bid,plan,all[\s\S]*?return res\};/);
assert(oldUpsMatch&&curUpsMatch);
const replaySources=[sources[1].replace(curUpsMatch[0],oldUpsMatch[0]),sources[1]];
const [a,b]=replaySources.map(replay);
assert.equal(a.reads,6);assert.equal(b.reads,1);
assert.deepEqual(b.calls,a.calls);
assert.deepEqual(b.out,a.out);
const wins=b.calls.filter(c=>c[0]==='bossWin').length;
assert(wins>1&&b.calls.length>wins);
console.log('PASS offline battle engine, 800 requested trials,',wins,'win calls,',b.calls.length-wins,'legal checks,',b.out.length,'recommendations');
