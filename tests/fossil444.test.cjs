'use strict';
// #75. Synthetic training profiles only. Supply a local 0.6.313, 0.6.351, 0.6.353, 0.6.354, 0.6.40 or 0.6.401 bundle for
// the full in-memory differential test. No profile, game page or network.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const D=require('../chrome/data/rewards.json');
const kanto=D.by.kanto.ids;
const pair=[[138,'kanto'],[140,'kanto']],other=[[345,'hoenn']];
const dex=(ids,except=[])=>Object.fromEntries(ids.filter(i=>!except.includes(i)).map(i=>[i,{caught:1}]));
const fixture=(ids=[],start=633)=>({trainer:{id:1,since:2},adv:{chapter:101,unlocked:101},mons:[],
  dex:dex(ids),under:{opened:[0,0,0,0,0],slots:[]},fossilN:start});
function forecast(s,batches=[],meta){
  const snapshot=PCP.slim(s,meta),packet={fossil:s.fossilN??0,trips:batches.map((rows,i)=>[i,rows])};
  const before=JSON.stringify([snapshot,packet]);
  const value=PCP.rewards174(snapshot,packet,D);
  assert.equal(JSON.stringify([snapshot,packet]),before);
  return value;
}
// In the official fixture, draw #635 is shiny only at the completed-dex rate.
const almost=fixture(kanto.filter(i=>i!==138));
const expected=[[138,false],[140,true]];
const before=forecast(almost,[pair,[...pair].reverse(),[pair[0],...other]]);
assert.deepEqual(before.active[0].first,expected,'the preceding fossil completes the regional dex');
assert.deepEqual(before.active[1].first,[[140,false],[138,false]],'each bay is previewed as first claim');
assert.deepEqual(before.active[2].first,[[138,false],[345,false]],'only that region doubles');
assert.deepEqual(before.double,[]);
assert.equal(before.fossil.boost,2);assert.equal(before.fossil.normal,269);
const draws=PCP.rewardStats174.draws;
assert.deepEqual(forecast(almost,[pair]).active[0].first,expected);
assert.equal(PCP.rewardStats174.draws,draws);
assert.equal(almost.fossilN,633);
assert.equal(forecast(fixture(kanto,634),[[pair[0]],other]).active[0].first[0][1],true);
assert.equal(forecast(fixture([],634),[[pair[0]]]).active[0].first[0][1],false);
assert.equal(forecast(fixture(kanto,634),[other]).active[0].first[0][1],false);
assert.deepEqual(forecast(fixture([],901),[other]).active[0].first,[[345,true]]);
assert.equal(forecast(fixture([],0),[Array(9).fill(pair[0])]).active[0].first.length,9);
for(const n of [NaN,-1,1.2,Number.MAX_SAFE_INTEGER])assert.equal(forecast(fixture([],n)).fossil,null);
assert.deepEqual(forecast(almost,[]).active,[]);
const sample=Array.from({length:4},()=>Array.from({length:8},(_,i)=>pair[i%2]));
// The second roll is guaranteed in this fixture. A new species breaks a tie on shiny count.
for(const owned of [138,140]){
  const entry=fixture([owned],900);entry.dex[owned].shiny=true;
  const queue=forecast(entry,[[pair[0]],[pair[1]]]).fossilQueue;
  assert(queue.orders.every(row=>row.shinies===1));
  assert.deepEqual(queue.best.order,owned===138?[0,1]:[1,0]);
  assert.equal(queue.best.newShinies,1);
}
const reference=forecast(almost,sample),warm=PCP.rewardStats174.draws;
assert.equal(reference.fossilQueue.orders.length,24);
for(let i=0;i<25;i++)assert.deepEqual(forecast(almost,sample),reference);
assert.equal(PCP.rewardStats174.draws,warm);
console.log('PASS #75 cross-fossil, per-bay isolation, regional completion, non-claim, count boundaries and cache');
const file=process.argv[2];
if(!file){console.log('SKIP optional official differential: pass a local game440.js');process.exit(0)}
// Reuse the already pinned 0.6.313 no-op storage, offline VM and synthetic
// reset fixture without running its unrelated geode/plate tests.
const harness=fs.readFileSync(require.resolve('./rewards441.official.cjs'),'utf8');
const end=harness.indexOf('// Check the two planner paths independently');
assert(end>0);
const {source,ctx,G,config,L,setup,regionList,current,modern}=new Function('require','process',harness.slice(0,end)+
  'return {source,ctx,G,config,L,setup,regionList,current,modern}')(require,process);
const [mark,ending,params]=current?.version==='0.6.401'
  ?['for(const Ca of G.fossils){const fn=s.nextFossil()','return bt}','(s,x,G,bt)']
  :current?.version==='0.6.40'
  ?['for(const Na of q.fossils){const fn=n.nextFossil()','return yt}','(n,x,q,yt)']
  :current?.version==='0.6.354'
  ?['for(const Bt of wt.fossils){const fa=a.nextFossil()','return ze}','(a,i,wt,ze)']
  :current?.version==='0.6.353'
  ?['for(const zt of bt.fossils){const fa=a.nextFossil()','return _e}','(a,r,bt,_e)']
  :current?['for(const zt of wt.fossils){const pa=a.nextFossil()','return Fe}','(a,r,wt,Fe)']
  :['for(const Xs of _t.fossils){const Gs=t.nextFossil()','return Zs}','(t,r,_t,Zs)'];
const start=source.indexOf(mark);
const stop=source.indexOf(ending,start);
assert(start>0&&stop>start);
const settle=vm.runInNewContext(params+'=>{'+source.slice(start,stop)+ending,ctx);
const regions=Object.keys(L.FOSSILS);
assert.deepEqual(regions,['kanto','hoenn','sinnoh','unova','kalos']);
let paid=0,claims=0;
function check(s,rows){
  const index=s.fossilN??0;
  const pred=forecast(s,[rows],{client640:modern});
  for(const k of regions)assert.equal(pred.double.includes(k),G.shinyRate(k)===1/1024);
  assert.equal(s.fossilN??0,index);
  const fossils=rows.map(([id,reg])=>({id,reg,lv:L.FOSSILS[reg].find(([i])=>i===id)[1]}));
  const result=settle(G,()=>config,{fossils},{fossils:[]});
  const actual=result.fossils.map(({mon})=>[mon.id,!!mon.shiny]);
  assert.deepEqual(pred.active[0].first,actual);
  assert.equal(s.fossilN??0,index+rows.length);
  paid+=rows.length;claims++;
  return actual;
}
for(const reg of regions){
  const ids=D.by[reg].ids,entries=L.FOSSILS[reg].map(([i])=>[i,reg]);
  assert.deepEqual(Array.from(G.regionDexIds(regionList.find(r=>r.key===reg))),ids);
  for(const m of entries){
    for(const complete of [false,true]){
      const s=setup();s.dex=complete?dex(ids):{};s.fossilN=634;
      assert.equal(check(s,[m])[0][1],complete);
      s.fossilN=901;
      assert(check(s,[m])[0][1]);
    }
    const prepare=()=>{const s=setup();s.dex=dex(ids,[m[0]]);s.fossilN=633;return s};
    const second=entries.find(e=>e[0]!==m[0]);
    const batch=check(prepare(),[m,second]);
    assert.deepEqual(batch,[[m[0],false],[second[0],true]]);
    const s=prepare();
    assert.deepEqual([...check(s,[m]),...check(s,[second])],batch);
    const reverse=check(prepare(),[second,m]);
    assert(!reverse[1][1]);
  }
}
const s=setup();s.fossilN=632;s.dex=dex(kanto,[138,140]);
check(s,[]);
const multi=check(s,[...pair,pair[0],...other,...pair,...other,...pair]);
assert(multi[2][1],'two earlier receipts complete the region before the third fossil');
check(s,other);
const changed=setup();changed.fossilN=634;changed.dex=dex(kanto,[25]);changed.dex[25]={caught:0,seen:1};
assert(check(changed,[pair[1]])[0][1]);
const forms=setup();forms.fossilN=634;forms.dex=dex(D.by.hoenn.ids,[351]);
forms.dex[D.forms[351][0]]={caught:1};assert(check(forms,other)[0][1]);
const fresh=setup();delete fresh.fossilN;check(fresh,[]);check(fresh,other);
console.log('PASS',current?.version||'0.6.313','official receipt loop',regions.length,'regions',claims,'claims',paid,'fossils');
