'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821].flatMap(i=>[0,1].map(s=>({u:'unit-'+i+'-'+s,i,s,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const day=P.ugDate(),wh=D.whole403;
// Same synthetic box as list408. Check the actual filter before truncation.
const pool=[73831,73841,493,382,73821,460,74601,382].map(i=>[i,'spa',1]);
const eligible=G.collect(pool,wh),all=G.collect(pool,wh,()=>true,true);
// Both colors of Primal Groudon are eligible (AUDIT677, PLAN679).
assert.deepEqual(eligible.map(G.key),['73831:1','73831:0','493:0','382:1','382:0','73821:1','73821:0','460:1','460:0','74601:1','74601:0']);
assert.deepEqual(all.filter(m=>m.future).map(G.key),['73841:1','73841:0','493:1']);
for(const kind of ['candy','bloc']){
  const legal=kind==='bloc'?B.legal:F.legal;
  for(const [i,j] of [[382,73821],[460,74601]]){
    const pair=eligible.filter(m=>m.i===i);
    assert(legal(pair));
    for(const a of pair)for(const b of eligible.filter(m=>m.i===j))assert(!legal([a,b]));
  }
  const [a,b,c]=[483,716,382].map(i=>mons.find(m=>m.i===i&&!m.s));
  assert.equal(V.changes406([a,b],[b,c],[G.key(b),G.key(c)],G.key,legal),
    '716:0 第 2 → 1 位 · 382:0 换下 483:0');
  const job={kind,day,arg:kind==='bloc'?217:'dragon',boss:217,taste:'atk',used:0,left:2,snap};
  const r=G[kind](job,D),future=G[kind]({...job,includeFuture:true},D);
  assert.deepEqual(r.now,future.now);
  assert(future.rows.some(x=>!G.open408(x,wh)));
  assert(r.rows.length>=10);
  let rows=r.rows;
  if(kind==='candy'){
    // daily405 synthetic floors, passed through the real paired comparison.
    const plan=G.compare405(r,snap);
    for(const t of plan.targets){
      const score=t.team.some(m=>m.r===5)?100:82,floors=Array(12).fill(score);
      Object.assign(t,{score,floors,pay:G.candyPay(F,floors),reward:F.rewardScore(floors).mean});
    }
    const out=plan.finish(),baseline=out.rows[0];
    rows=r.rows.map(x=>{
      const after=out.rows.find(y=>y.keys?.join()===x.keys.join());
      assert(after&&after.team.some(m=>G.key(m)===x.key));
      return {...x,baseline,after:{...after,gain:after.score-baseline.score}};
    });
  }
  const {top,rest}=V.ranked419(rows,kind==='candy');
  assert.deepEqual([...top,...rest].map(x=>x.key).sort(),r.rows.map(x=>x.key).sort());
  assert.equal(new Set(r.rows.map(x=>x.key)).size,r.rows.length);
  for(const x of r.rows){
    assert(G.open408(x,wh)&&x.after.team.every(m=>G.open408(m,wh)));
    assert(legal(x.after.team)&&x.after.team.some(m=>G.key(m)===x.key));
  }
  const picks=r.reference.team.slice(0,2).map(G.key);
  assert.equal(new Set(picks).size,2);
  const joint=G[kind]({...job,picks},D).chosen;
  assert.deepEqual(joint.keys,picks);
  assert(legal(joint.after.team)&&picks.every(k=>joint.after.team.some(m=>G.key(m)===k)));
  assert(!G[kind]({...job,picks:[picks[0],'49317:1']},D).chosen);
  console.log('PASS',kind,r.rows.length,'rows, joint',picks);
}
