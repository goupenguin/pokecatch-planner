'use strict';
global.self=global; const fs=require('node:fs'); const assert=require('node:assert/strict');
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const mon=(i,j=0)=>({u:'slot-'+i+'-'+j,i,l:100,r:5,s:j%2,w:'box',taste:{n:0,h:'atk',up:{spa:25},sw:{}}});
const team=[483,716,6,365,382,639,647,144,638,94].map(mon);const day='2026-12-24';
const run=(boss=473,taste='spa',t=team,used=0,other=day)=>{
 const a=G.blocArena({B,day:{day:other,boss,taste},shb:()=>.14,used,left:2-used});
 const base=a.evaluate(t);const time=performance.now(),audit=G.compareMoves433(base,boss,a);
 return {ms:performance.now()-time,calls:a.count,audit,base,a}
};
const ty=Object.keys(D.bloc.bosses).map(Number);
const locked=[...team.map(m=>({...m,b:['sky-attack','close-combat']}))];
// Keep one legal damage move, and open it before disabling another.
let reaches=0;
for(const i of Object.keys(D.moves.learn)){
  const t=mon(+i),boss=ty[+i%ty.length],vs=D.bloc.bosses[boss].t;
  for(const lv of [40,100]){
    const first=B.pick(t.i,lv,[],vs);
    for(const b of [[],[first.key]]){
      const m={...t,l:lv,b},o=B.options433(m,boss,P.plan98(m)?.target);
      assert.ok(o&&o.open>=0&&o.general>=0,i+' slot');
      const keys=new Set();
      for(const v of o.choices){
        const off=b.filter(k=>!v.restore.includes(k)).concat(v.disable);
        assert.equal(B.pick(m.i,lv,off,vs).key,v.key);
        assert(!keys.has(v.key));keys.add(v.key);
        if(!v.disable.length)continue;
        for(const k of v.disable)assert.notEqual(B.pick(m.i,lv,off.filter(t=>t!==k),vs).key,v.key);
        reaches++;
      }
    }
  }
}
function rebuilt(t,res){
  const changed=structuredClone(t);
  let cost=0;
  for(const c of res.changes){
    const m=changed[c.i];
    m.b=(m.b||[]).filter(k=>!c.restore.includes(k)).concat(c.disable);
    cost+=c.on.length+c.off.length;
  }
  assert.equal(cost,res.cost);return changed;
}
function check(b,t,lineup,u=0,date=day){
  const before=JSON.stringify(lineup);
  const r=run(b,t,lineup,u,date),res=r.audit;
  assert.equal(JSON.stringify(lineup),before);
  assert.equal(res.n,2-u);
  assert.ok(res.tried>0&&res.tried<800);
  assert(res.best.got>=res.current.got&&res.best.rb>=res.current.rb);
  assert.equal(res.paid,res.best.got+res.best.rb>res.current.got+res.current.rb);
  const options=[lineup,lineup.map(m=>({...m,b:[]})),lineup.map(m=>({...m,b:P.plan98(m)?.target})),rebuilt(lineup,res)];
  for(const [i,key] of ['current','open','general','best'].entries()){
    const out=Array.from({length:2-u},(_,j)=>B.plan(options[i],{day:date,taste:t,boss:b,attempt:j+u+1},()=>.14));
    assert.deepEqual(res[key].steps,out.map(v=>v.step));
    for(const x of ['got','rb'])assert.equal(res[key][x],out.reduce((s,r)=>s+r[x],0));
    assert(Math.abs(res[key].score-out.reduce((s,v)=>s+Math.min(r.base.cap,v.step+1-v.pct),0)/out.length)<1e-9);
  }
  return res;
}
const fixed=check(279,'spd',team);
assert(fixed.paid);assert.deepEqual(fixed.current.steps,[7,7]);assert.deepEqual(fixed.best.steps,[8,8]);
assert.equal(fixed.best.rb-fixed.current.rb,6);
assert.deepEqual(check(279,'spd',team),fixed);
const small=check(473,'spa',[mon(150)],1);
assert(small.complete);
const same=check(473,'spa',[mon(132)],1);
assert.equal(same.tried,1);assert.equal(same.cost,0);
const shiny=[mon(94,1),mon(94,2)];check(473,'spa',shiny);
const sig={kind:'bloc',arg:279,taste:'spd',day,used:0,left:2,snap:{seed:{id:1,since:2},mons:team}};
assert.notEqual(V.signature(sig),V.signature({...sig,snap:{...sig.snap,mons:locked}}));
assert.notEqual(V.signature(sig),V.signature({...sig,used:1,left:1}));
let paid=0,checks=0,trials=0;
for(const boss of ty)for(const flavor of ['atk','def','spa','spd','spe','all']){
  const result=check(boss,flavor,team);
  checks++;trials+=result.tried;paid+=+result.paid;
  const l=check(boss,flavor,locked,1);
  checks++;trials+=l.tried;paid+=+l.paid;
}
assert(paid>0);
console.log('PASS moves433',reaches,'reachable hits,',checks,'encounters,',paid,'extra payouts,',trials,'tested, full replay');
