'use strict';
// Old selection and 67-point scorer, same inputs, deliberately changed side targets.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const lowerRules=require('./push-edge-fixture.cjs');
const base={},current={},file='chrome/push425.js';
const prev=process.argv[2]?fs.readFileSync(path.join(process.argv[2],file),'utf8'):
  require('node:child_process').execFileSync('git',['show','85fe784:'+file],{encoding:'utf8'});
new Function('PCP',prev)(base);
new Function('PCP',fs.readFileSync(file,'utf8'))(current);
let state=321497;
const int=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0)%n;
const types=['it:gem:water.0','it:gem:water.2','it:gem:fire.3','it:rare-candy','it:fire-stone','it:moon-stone','it:mega:alakazite'];
const boards=[];
let side=0,lowerSide=0,lowerAim=0,normal=0,skips=0,tracked=0;
for(let t=0;t<12000;t++){
 const list=Array.from({length:t%79===0?32:t%8},()=>[int(2721)/10,int(2541)/10,types[int(types.length)],int(4)]);
 const moved=list.map(([x,y,id,z])=>[Math.min(272,Math.max(0,x+int(81)-40)),Math.min(254,y+int(30)),id,z]);
 const prev=base.pushAim474({board474:{t:0,items:list}});
 const q={board474:{t:t%6===0?8:4,items:moved}};
 const want=base.pushAim474(q,prev),got=current.pushAim474(q,prev);
 if(want){
   const d=want.left?1:-1,k=Math.min(10,Math.max(0,-d*want.drift));
   const edge=Math.min(want.x,272-want.x);
   if(want.edge491){
     want.target=Math.round(136-d*Math.min(80,56+(.60*(87-edge+2*k))));
     side++;
   }else{
     const rule=lowerRules(want,moved);
     if(rule==='side')lowerSide++;
     else{if(rule==='green')lowerAim++;normal++}
   }
 }else skips++;
 if(got?.drift)tracked++;
 assert.deepEqual(got,want,'board '+t);
 boards.push([q,prev]);
}
assert(side>1000&&lowerSide>500&&lowerAim>20&&normal>1000&&skips>1000&&tracked>300);
const times=[[],[]],expected=[];
for(let round=0;round<13;round++)for(const i of round%2?[1,0]:[0,1]){
 const p=i?current:base,start=performance.now();
 let sum=0;
 for(const [q,v] of boards)sum+=p.pushAim474(q,v)?.target||0;
 if(round>=4)times[i].push(performance.now()-start);
 if(!round)expected[i]=sum;
 assert.equal(expected[i],sum);
}
console.log('PASS edge497', {side,lowerSide,lowerAim,normal,skips,tracked},'paired median ms',times.map(t=>t.sort((a,b)=>a-b)[4].toFixed(3)));
