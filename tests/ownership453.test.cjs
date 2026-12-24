'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../chrome');
const events=[],calls=[];
const ctx=vm.createContext({
  postMessage:m=>events.push(m),
  fetch:async name=>({ok:true,json:()=>require(path.join(root,'data',name))}),
  importScripts:(...files)=>{
    for(const file of files)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
  }
});
ctx.self=ctx;
ctx.importScripts('evtworker.js','graduation403.js');
const {PCF:F,PCB:B,PCGraduate:G}=ctx;
const mon=(u,i,w,l=40)=>({u,i,w,l,r:1,s:0});
// The lender keeps the original UID. Only underground copies get f: IDs.
const original=mon('mine',25,'box'),team=mon(42,6,'team');
const friend=mon('f:other:mine',25,'under0',100),foreign=mon('f:other:only',150,'box',100);
const link={...mon('linked',9,'box'),link89:true};
const pen=mon('pen',3,'pension'),away=mon('away',94,'under1',95),candy=mon('running',149,'candy');
const mons=[original,team,friend,foreign,link,pen,away,candy],before=structuredClone(mons);
const ids=rows=>Array.from(rows,m=>m.u);
const back=['mine',42,'pen','away','running'];
assert.deepEqual(ids(mons.filter(F.own453)),back);
assert.equal(F.own453(null),false);
// Keep worker filtering and comparison real. A leaked friend always wins.
function pick(pool){
  calls.push(ids(pool));
  return pool.reduce((a,b)=>a.l>=b.l?a:b);
}
F.best=pool=>{
  const m=pick(pool);
  return {team:[m.u],avg:m.l,top:[m],payout:{mean:m.l}};
};
F.tasteGain=F.estimateTime=null;
B.best=(_boss,_taste,pool)=>({team:[pick(pool)],res:{medStep:1}});
async function run(kind,rows){
  calls.length=events.length=0;
  await ctx.onmessage({data:{t:'run',base:'',kind,arg:kind==='bloc'?217:'dragon',
    snap:{mons:rows,dexShiny:[],dexCaught:[],items:{}}}});
  const last=events.at(-1);
  assert.equal(last?.t,'done',last?.err);
  return last.res;
}
(async()=>{
  for(const kind of ['candy','bloc']){
    const bloc=kind==='bloc',allowed=bloc?B.available453:F.available141;
    const expected=bloc?['mine',42,'running']:['mine',42];
    const box=mons.filter(allowed);
    assert.deepEqual(ids(box),expected);
    if(bloc)assert.deepEqual(ids(B.pool(mons)),expected);
    const full=F.returning453(mons,box);
    assert.deepEqual(ids(full),back);
    assert.ok(full.every(m=>m.w==='box'));
    const result=await run(kind,mons);
    assert.deepEqual(calls,[expected,back]);
    assert.deepEqual(Array.from(result.team),['mine']);
    assert.deepEqual(Array.from(result.full.team),['away']);

    const sp=require('../chrome/data/bloc.json').sp;
    const eligible=G.owned({mons},m=>allowed(m)&&(bloc?!!sp[m.i]:F.supports140(m)));
    assert.deepEqual(ids(eligible.available),expected);
    assert.deepEqual(Array.from(eligible.byId.keys()),expected.map(String));
    assert.equal(eligible.byKey.has(G.key(foreign)),false);
    assert.equal(eligible.byKey.get(G.key(original)).m,original);
    for(const m of [link,pen,away,candy])assert.equal(eligible.byKey.get(G.key(m)).can,expected.includes(m.u),m.u);
    assert.equal(G.owned({mons:[friend,foreign]},()=>true).byKey.size,0);

    for(const extras of [[friend],[friend,foreign,link]]){
      const rows=[...box,...extras];
      assert.equal(F.returning453(rows,box),null);
      const single=await run(kind,rows);
      assert.deepEqual(calls,[expected]);
      assert.equal(single.full,undefined);
    }
  }
  assert.deepEqual(mons,before);
  console.log('ownership453 OK: candy + bloc, graduate ownership, worker pools and call counts');
})().catch(e=>{console.error(e);process.exitCode=1});
