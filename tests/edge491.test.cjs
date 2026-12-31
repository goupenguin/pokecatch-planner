'use strict';
// node tests/edge491.test.cjs [previous checkout] to compare with 4.0.73.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function load(root){
  const p={};
  new Function('PCP',fs.readFileSync(path.join(root,'chrome/push425.js'),'utf8'))(p);
  return p;
}
const current=load('.'),base=process.argv[2]?load(process.argv[2]):null;
const gem='it:gem:water.2',other='it:fire-stone';
const board=(x,y,t=8,extra=[],z=0)=>({board474:{t,items:[[x,y,gem,z],...extra]}});
const cases=[];
let skipped=0,scanned=0;
for(const d of [1,-1])for(let i=0;i<=1359;i++){
  const x=d===1?i/10:272-i/10;
  for(const y of [0,125.5,150.9,151,203.9,204,249])for(const drift of [0,-8*d,15*d]){
    const near=board(x,y,8,[],i%4);
    const prev=current.pushAim474(board(x-drift,y,4));
    const now=current.pushAim474(near,prev);
    const before=base?.pushAim474(near,prev);
    const eligible=y<204||x>=24&&x<104||x>=168&&x<248;
    if(!eligible){assert.equal(now,null);continue}
    cases.push([near,prev]);
    assert(Math.abs(now.drift-(prev?drift:0))<1e-9);
    assert.equal(now.left,d===1);
    const edge=Math.min(x,272-x),delta=Math.min(10,Math.max(0,-d*(prev?x-prev.x:0)));
    if(y<151&&i<870){
      skipped++;
      const outside=56+.60*(87-edge+2*delta);
      assert.equal(now.target,Math.round(136-d*Math.min(outside,80)));
      assert(now.edge491);
      assert(now.target>=56&&now.target<=216);
    }else if(y>=151&&y<204&&(edge<38||edge<45&&delta>=2)){
      skipped++;
      const outside=Math.min(56,46+Math.max(0,40-edge)*.60+delta);
      assert.equal(now.target,Math.round(136-d*outside));
      assert(now.edge491);
      assert(now.target>=80&&now.target<=192);
    }else{
      scanned++;
      assert(!now.edge491);
      assert.equal(now.target,current.lane474([now]));
      if(base)assert.deepEqual(now,before);
    }
  }
}
const prev=current.pushAim474(board(76,120,4));
const get=(x,t=8,extra=[])=>current.pushAim474(board(x,120,t,extra),prev);
assert(get(68).target<get(68,12).target);
assert.equal(get(68,4).drift,0);
assert.equal(get(68,3).drift,0);
assert.equal(get(68,10).drift,0);
assert.equal(get(68,8,[[64,100,gem,0]]).drift,0);
assert.equal(get(68,8,[[147,144,other,0]]).drift,-8);
assert.equal(get(35).drift,0);
assert.equal(current.pushAim474(board(70,120,12),get(70)).drift,0);
const blocked={board474:{t:3,items:[[90,60,'it:mega:alakazite',1],[132,245,other,0]]}};
assert.equal(current.pushAim474(blocked),null);
const mix={board474:{t:10,items:[[70,130,gem,0],[206,170,other,2],[170,165,other,0]]}};
assert.equal(current.pushAim474(mix).id,gem);
assert.equal(current.pushAim474(mix).target,get(70,12).target);
const filter=[{aim:152.3,weight:100}];
const a=current.lane474(filter);
assert.equal(current.lane474([...filter,{aim:181,weight:1}]),null);
assert.equal(current.lane474(filter),a);
console.log('PASS',cases.length,'reachable boards, side correction',skipped,'ordinary',scanned);
if(base){
  function bench(p){
    let sum=0;
    const start=performance.now();
    for(const [q,prev] of cases)sum+=p.pushAim474(q,prev).target;
    return [performance.now()-start,sum];
  }
  const expected=[bench(base)[1],bench(current)[1]],timings=[[],[]];
  for(let i=0;i<9;i++)for(const j of i%2?[1,0]:[0,1]){
    const [ms,sum]=bench(j?current:base);assert.equal(sum,expected[j]);timings[j].push(ms);
  }
  console.log('median ms',timings.map(t=>t.sort((a,b)=>a-b)[4].toFixed(2)),'ordinary boards',scanned);
}
