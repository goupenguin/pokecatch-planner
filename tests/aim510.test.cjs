'use strict';
// Independent long-run scoring oracle. Reuse the release's full pressure search
// and compare the complete point, including drift and all duplicate-item cases.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const file='chrome/push425.js',load=s=>{const p={};new Function('PCP',s)(p);return p};
const src=cp.execFileSync('git',['show','cc2e04e:'+file],{encoding:'utf8'});
const old=load(src),live=load(fs.readFileSync(file,'utf8'));
const ref=load(src.replace('if(value>best){',`const score=value+Math.max(0,Math.min(1,(push.left-64)/100))*((py<151&&Math.min(px,272-px)<87?120:0)-(py>=204?150:0)+(py<204&&rare497.test(tag)?120:0));
    if(score>best){`).replace('lead=n;best=value;', 'lead=n;best=score;'));
const mid='it:fire-stone',near='it:moon-stone',mega='it:mega:alakazite';
const board=(items,t=4)=>({board474:{t,items}});
const pair=board([[51,105,mid,0],[177,227,near,0],[36,127,mega,0]]);
assert.equal(old.pushAim474(pair).id,near);
assert.equal(ref.pushAim474({...pair,left:400}).id,mid);
for(const x of [0,10,200,339,340,399])assert.deepEqual(live.pushAim474(pair,null,x,x),old.pushAim474(pair));
for(const x of [400,450,600,10000])assert.equal(live.pushAim474(pair,null,x,x).id,mid);
assert.equal(live.pushAim474(pair,null,64,600).id,near);
assert.equal(live.pushAim474(board([[51,105,mega,0]]),null,380,600),null);
const tags=[mid,near,mega,'it:gem:water.2','it:gem:fire.3','it:rare-candy','it:gem:water.0','it:gem:bug.1'];
let seed=112510,changed=0,unique=0;
const int=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
const boards=[],lowerRules=require('./push-edge-fixture.cjs');
let lowerSide=0,lowerAim=0,expectedShort=0,expectedLong=0,original=0;
for(let i=0;i<12000;i++){
 const items=Array.from({length:i%83===0?32:i%9},()=>[int(2721)/10,int(2541)/10,tags[int(8)],int(4)]);
 const prior=old.pushAim474(board(items,0));
 const next=board(items.map(([x,y,id,z])=>[Math.min(272,Math.max(0,x+int(67)-33)),Math.min(254,y+int(25)),id,z]),i%6?4:8);
 const left=1+int(600);
 const a=old.pushAim474(next,prior),b=ref.pushAim474({...next,left},prior);
 original+=a?.target||0;
 const rule=lowerRules(a,next.board474.items);
 if(rule==='side')lowerSide++;
 if(rule==='green')lowerAim++;
 lowerRules(b,next.board474.items);
 expectedShort+=a?.target||0;
 expectedLong+=b?.target||0;
 assert.deepEqual(live.pushAim474(next,prior,Math.min(left,399),399),a,'short '+i);
 assert.deepEqual(live.pushAim474(next,prior,left,600),b);
 if(a?.id!==b?.id)changed++;
 if(b?.drift)unique++;
 boards.push([next,prior,left]);
}
assert(changed>500&&unique>500);
const times=[[],[],[]],sums=[];
for(let j=0;j<17;j++)for(const k of (j%2?[2,1,0]:[0,1,2])){
 const run=k?live:old,begin=performance.now();let sum=0;
 for(const [p,q,n] of boards)sum+=run.pushAim474(p,q,n,k===2?600:0)?.target||0;
 if(j>=4)times[k].push(performance.now()-begin);
 if(!j)sums[k]=sum;
 assert.equal(sums[k],sum);
}
assert.deepEqual(sums,[original,expectedShort,expectedLong]);
assert(lowerSide>300&&lowerAim>10);
console.log('PASS',boards.length,{changed,unique,lowerSide,lowerAim},'4.0.77 / short / long medians',times.map(t=>t.sort((a,b)=>a-b)[6].toFixed(3)));
