'use strict';
// Alternate the two source trees in one Node process. No disk storage or game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const old=path.resolve(process.argv[2]),next=path.resolve(process.argv[3]||'chrome');
const targets=[149,147].map((i,j)=>({m:{u:'case-'+j,i,r:4,l:93,x:0,w:'box'},i,s:0,plus:'spa',fill:2,rainbow:1,goal642:'t'+j}));
const evidence={stamp:'tested',plans:[{kind:'candy',targets},{kind:'bloc',targets:[targets[0]]}]};
const summary={todo:targets},base={story:{unlocked:100,badges:['Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
  items:{'exp-candy-big':99999,'taste-dry':10,'mystery-candy':2},under:{gems:{'dragon:2':10,'flying:2':1}}};
function load(root){
  const env={};
  for(const f of ['core','calc','vx570-ui'])new Function('globalThis','self','window',fs.readFileSync(path.join(root,f+'.js'),'utf8'))(env,env,env);
  env.PCC.setData(Object.fromEntries(['live','xp','species'].map(k=>[k,require(path.join(root,'data',k+'.json'))])));
  const U=env.PCP_UI570,prefs=U.queuePrefs641(base);
  return s=>U.trainingQueue641(summary,s,0,prefs,evidence);
}
const builds=[load(old),load(next)];
const values=q=>[q.rows.map(r=>[r.x.i,r.readyNow,r.price,r.paid]),q.used,q.left,q.gems,q.gains?.map(g=>g.kind)];
for(const i of [1,2,3,4,5]){
  const stock={...base,items:{...base.items,'taste-dry':4+i}};
  assert.deepEqual(values(builds[0](stock)),values(builds[1](stock)));
}
for(const mode of ['fresh','same','idle','changed']){
  const data=[[],[]],cpu=[[],[]],n=['fresh','changed'].includes(mode)?4000:40000;
  for(let round=0;round<13;round++)for(const k of round%2?[1,0]:[0,1]){
    const go=builds[k],s=structuredClone(base);
    const initial=go(s);
    let sum=0;
    const usage=process.cpuUsage(),start=performance.now();
    for(let i=0;i<n;i++){
      if(mode==='idle')s.money=i;
      if(mode==='changed')s.items['taste-dry']=5+i%2;
      const q=go(mode==='fresh'?{...s}:s);
      if(mode==='idle'||mode==='same')assert.equal(q,initial);
      sum+=q.used['taste-dry'];
    }
    const ms=performance.now()-start,spent=process.cpuUsage(usage);
    assert.equal(sum,n*4);
    if(round>=4){data[k].push(ms*1000/n);cpu[k].push((spent.user+spent.system)/n)}
  }
  const stats=arr=>arr.map(a=>+(a.sort((x,y)=>x-y)[4]).toFixed(2));
  console.log(mode,'median us per queue',stats(data),'CPU us',cpu.map(a=>+(a.reduce((n,v)=>n+v,0)/a.length).toFixed(2)));
}
