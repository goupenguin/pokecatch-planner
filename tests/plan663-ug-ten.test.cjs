'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','bloc','cf','endgame-view565'])require('../chrome/'+f+'.js');
const {PCC:C,PCF:F,PCEndgameView565:V,PCP:P}=global;
const D={};
for(const k of ['species','bloc','moves','evo','whole403','boss','live','taste','xp','ug','endgame565','rewards','mega','meta'])D[k]=require('../chrome/data/'+k+'.json');
C.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
const eg=D.endgame565,client={client640:true,client641:true},ids=Object.keys(D.species.sp).map(Number);
C.setTiers(client);
const mon=([i,s])=>({i,s,u:i+':'+s,l:100,r:5,w:'box',taste:{h:eg.tastes[i][1],up:{[eg.tastes[i][0]]:25}}});
const faces=ids.filter(P.isGod736).map(i=>mon([i,1]));
assert.equal(faces.length,18);
const sh=C.shinyCtx({...client,dexShiny:ids,god736:{faces,mastered:faces.map(m=>m.i),count:18,bonus:.2}});
function oracle(table,route,pool){
  let dp=new Map([[0,0]]);
  for(const b of route){
    const next=new Map();
    for(const [used,score] of dp)for(const j of pool){
      if(used&(1<<j))continue;
      const mask=used|(1<<j);
      next.set(mask,Math.max(next.get(mask)??0,score+table[b][j]));
    }
    dp=next;
  }
  return Math.max(...dp.values());
}
let seed=1472;
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>4)%n;
for(const scope of ['open','allMega']){
  const tier=scope==='open'?eg:eg.allMega,k=Object.keys(tier.ug),all=k.map((_,i)=>i);
  const {ugTrips:table}=tier;
  assert.ok(table,'cross-theme scores are required for repeated themes');
  const mons=Object.values(tier.ug).flat().map(mon);
  const snap={mons,items:{}};
  const read=s=>V.ugPool663(V.summarize(s,D,C,{scope}));
  const plan=read(snap);
  assert.deepEqual(plan.keys,k);
  assert.equal(new Set(plan.order).size,12);
  for(let i=0;i<12;i++){
    const lineup=tier.ug[k[i]].map(mon);
    assert.equal(tier.ugSamples,64);
    assert(C.teamLegal(lineup,C.BOSSRULE.ug)&&F.legal(lineup));
    for(const b of k)assert.equal(table[b][i],Math.round(64*C.ugDepth(b,lineup,sh,1,64,7)),b+' x '+i);
  }
  const stale=structuredClone(tier);
  [stale.ug[k[0]],stale.ug[k[1]]]=[stale.ug[k[1]],stale.ug[k[0]]];
  assert.equal(V.ugPool663({...V.summarize(snap,D,C,{scope}),eg:stale}),null);
  for(const v of [[],[1],null,[NaN,...table[k[1]].slice(1)]]){
    const bad={...tier,ugTrips:{...table,[k[1]]:v}};
    assert.equal(V.ugPool663({...V.summarize(snap,D,C,{scope}),eg:bad}),null);
  }
  // Among all 66 ten-team selections, prefer fewer missing and unfinished members.
  for(let x=0;x<11;x++)for(let y=x+1;y<12;y++){
    const p=read({mons:mons.filter((_,i)=>i!==3*x&&i!==3*y)});
    assert.deepEqual(new Set(p.order.slice(10)),new Set([x,y]));
  }
  const partial=read({mons:mons.map((m,i)=>i===5||i===9?{...m,l:40}:m)});
  assert.deepEqual(new Set(partial.order.slice(10)),new Set([1,3]));
  let n=0;
  for(const route of [...k.map(b=>Array(10).fill(b)),k.slice(1,11),...Array.from({length:48},()=>Array.from({length:rand(10)+1},()=>k[rand(12)]))]){
    let last=0;
    for(const size of [10,11,12]){
      const pool=plan.order.slice(0,size);
      const assignment=V.ugAssign663(plan,route,size);
      const roster=assignment.map(j=>tier.ug[k[j]]).flat().map(x=>x.join(':'));
      assert.equal(assignment.length,route.length);
      assert.equal(new Set(roster).size,3*route.length);
      assert(assignment.every(j=>pool.includes(j)));
      const score=assignment.reduce((s,j,i)=>s+table[route[i]][j],0);
      assert.equal(score,oracle(table,route,pool));
      assert.deepEqual(assignment,V.ugAssign663(plan,route,size));
      assert(score>=last);last=score;n++;
    }
  }
  for(const route of [[],['unknown'],Array(11).fill(k[0])])assert.deepEqual(V.ugAssign663(plan,route,12),[]);
  const a={...snap,seed:{since:12},under:{day:P.ugDate(),sent:6,extra:3,next:k.slice(0,4),regionBlocked:[],used:{},slots:[{bay:2,mons:[mons[0].u]}]}};
  assert.deepEqual(V.ugShown663(a,k),[k[0],k[1],k[3]]);
  assert.deepEqual(V.ugShown663({...a,under:{...a.under,sent:9}},k),[k[0]]);
  assert.deepEqual(V.ugShown663({...a,under:{...a.under,day:'stale'}},k),[]);
  assert.deepEqual(V.ugShown663({...a,under:{...a.under,sent:10}},k),[]);
  assert.deepEqual(V.ugShown663({...a,under:{...a.under,next:['bad',null,k[1],k[0]]}},k),[k[0]]);
  const then=performance.now();
  for(let i=0;i<10000;i++)V.ugAssign663(plan,Array.from({length:10},()=>k[rand(12)]),12);
  console.log('PASS',scope,'144 replays, 66 training pools,',n,'assignments checked by independent DP. 10k assignments ms',Math.round(performance.now()-then));
}
