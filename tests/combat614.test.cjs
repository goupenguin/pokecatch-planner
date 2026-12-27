'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute','tower-engine','tower','bloc','raid417'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);
const ids=[6,9,134,130,149,376,445,248,373,384,637,635,65,94,184,272];
const mons=ids.map((i,j)=>({u:'a'+i,i,l:100,r:5,s:0,w:'box'}));
const snap={seed:{id:'audit614',since:17},autoSwitch:true,mons,dexShiny:[],lastTick:new Date(2026,11,23,12).getTime()};
const p=PCT.plan(snap),t=performance.now();
const q=PCT.plan({...snap,lastTick:snap.lastTick+1000});
assert.equal(q.first418,p.first418);
assert.deepEqual(q.floors,p.floors);
console.log('tower warm ms',performance.now()-t);
for(const change of [{seed:{id:'other'}},{mons:mons.slice(1)},{lastTick:new Date(2026,11,24,12).getTime()}]){
 const s={...snap,...change};assert.notEqual(PCT.signature(s),p.signature);
 assert.notEqual(PCT.plan(s,undefined,2.5,1).first418,p.first418);
}
const old=PCC.bossWin,sh=PCC.shinyCtx(snap),start=mons.slice(0,6),challenger=mons[6];
let checked=0;
PCC.bossWin=(id,team,sh,n,opt,threshold)=>{
 const alt=team.includes(challenger)&&!team.includes(start[0]);
 if(alt&&n>64){checked++;assert.equal(threshold,null)}
 const win=alt?(n>64?.75:31/64):team.includes(challenger)?.25:.5;
 return {win,dealt:1,trial:{n,wins:win*n},samples:n};
};
const result=PCC.bossPlan(145,mons.slice(0,7),sh,6,PCC.BOSSRULE.plain,{team:start});
assert(checked>0&&result.team.includes(challenger)&&result.win===.75);
let refined=0;
PCC.bossWin=(id,team,sh,n)=>{
 if(n===1024)refined++;
 const win=team.some(m=>m.borrowed)?(n===1024?.65:.49):.5;
 return {win,dealt:1,samples:n,trial:{n,meanTurns:4}};
};
const guest={...mons[3],borrowed:true,statMult:1.1};
const daily=PCMega417.friends472(snap,6,mons.slice(1,3),[guest],{npcs:mons.slice(4,8)});
assert.equal(refined,2);assert.equal(daily.samples,1024);assert.equal(daily.team[0],guest.u);
PCC.bossWin=old;
PCB.set(D.bloc);PCB.setMoves(D.moves);
const today=PCB.todayResult,seen=new Set();
PCB.todayResult=(team,...args)=>{
 const key=team.map(m=>m.u).join(',');
 assert(!seen.has(key));seen.add(key);return today(team,...args);
};
const bid=Object.keys(D.bloc.bosses)[0],day='2026-12-23';
const b=PCB.best(bid,'spe',mons,()=>0,{today:day,attempt:1,cand:14});
assert.deepEqual(b.res,today(b.team,bid,'spe',()=>0,day,1));
console.log('PASS tower isolation, one-win challenger, daily refinement, bloc trials',seen.size);
