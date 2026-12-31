'use strict';
// Switch the same account in both directions with unchanged inventory.
// An optional hash-verified official bundle is read without starting the game.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.env.PCP_ROOT735||'chrome');
global.self=global;
for(const file of ['combat-core569','core','calc','grad-view403','vx570-ui'])require(path.join(root,file+'.js'));
const data=Object.fromEntries(['live','species','xp','ug'].map(k=>[k,require(path.join(root,'data',k+'.json'))]));
const C=PCC,ui=PCP_UI570;
C.setData(data);
const ids=[287,288,493,...Array.from({length:17},(_,j)=>49301+j)];
const mon=i=>({i,u:'copy-'+i,l:100,r:4,s:0,fav:0,x:0,w:'box'});
const snapshot=(m,gems,client640,owner=1)=>({
  seed:{id:owner,since:10},mons:[m],client640,team:[],story:{unlocked:100,badges:['Maître Kalos']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],items:{'exp-candy-big':99999},under:{gems}
});
const sample=mon(149),stock={'dragon:2':15,'flying:2':0};
const original=C.gemKeys;let reads=0;
C.gemKeys=(...args)=>{reads++;return original(...args)};
for(let j=0;j<100;j++){
  const paid=C.reserveRanks({...sample,r:0},{...stock});
  assert.deepEqual(paid.paid,{'dragon:2':15});
}
C.gemKeys=original;
console.log('100 five-rank estimates, key lookups',reads);
if(process.argv.includes('--baseline'))process.exit(0);
let checked=0;
if(process.env.PCP_PUBLIC_APP){
  const file=process.env.PCP_PUBLIC_APP,version=require('./client673.cjs').client(file).id;
  assert(['06354','0640'].includes(version));
  const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
  const snap={client640:version==='0640'};
  const bad=[];
  for(const id of Object.keys(A.Game.DEX).map(Number)){
    const engine=Array.from(A.Underground.gemKeys(id));
    if(JSON.stringify(engine)!==JSON.stringify(C.gemKeys(id,data,snap)))bad.push(id);
    checked++;
  }
  assert.deepEqual(bad,[],'rank gem mismatch');
  assert.equal(checked,910);
  const state=A.Game.freshState();
  A.Game.sandbox(state,()=>{
    const m={uid:'pending',id:493,level:100,shiny:true,wbt:['normal','fire','fairy']};
    state.mons=[m];state.under={gems:{'normal:3':15,'normal:4':15}};
    assert.equal(!!A.Underground.rankOf(m).why,snap.client640);
    delete m.wbt;
    assert.equal(A.Underground.rankOf(m).why,null);
  });
}
for(const id of [...ids,289]){
  const m=mon(id),type=data.species.sp[id].t[0].toLowerCase();
  const old=id<490?2:3,modern=id===289?2:id<490?1:4;
  const target={m,i:id,s:0,plus:'spa',fill:0,rainbow:0,goal642:'t-'+m.u,total:4,candy:['water'],bloc:[71]};
  const summary={todo:[target]},proof={plans:[{kind:'candy',targets:[target],note:'gain'}],stamp:'fixture'};
  for(const tier of new Set([old,modern])){
    const gems={[type+':'+tier]:5},cache=C.smartCandyCache();
    for(const [flag,owner] of [[false,1],[true,1],[false,1],[true,2],[false,1]]){
      const snap=snapshot(m,gems,flag,owner),expected=flag?modern:old,key=type+':'+expected;
      const ok=tier===expected,gap=ok?0:5;
      const before=JSON.stringify(snap);
      assert.equal(C.gemTier(id,snap),expected);
      assert.deepEqual(C.gemKeys(id,data,snap),[key]);
      assert.equal(C.trainingPrice172([m],snap).missing,gap);
      assert.equal(C.rankPlan726([m],gems,data,snap).missing,gap);
      assert.equal(C.reserveRanks(m,{...gems},data,snap).missing,gap);
      const estimate=cache(snap,data);
      assert.equal(estimate.promote[0].ready,ok);
      assert.equal(cache({...snap,readAt:99},data),estimate);
      const budget=C.ugBudget106(snap,[{kind:'rank',u:m.u,bay:0,before:{direct:0},after:{direct:1}}],'direct');
      assert.equal(budget.picks.length,Number(ok));
      const detail=PCGraduateView.stock406({input:{gems:5},gemUsers:[m]},snap,C,()=>String(id))[0];
      assert(detail.includes(['普通','少见','稀有','传说','至尊'][expected]+'宝石'),detail);
      assert.equal(detail.includes('够了'),ok,detail);
      const q=ui.trainingQueue641(summary,snap,0,ui.queuePrefs641(snap),proof);
      assert.equal(q.rows[0].readyNow,ok);
      if(ok)assert.deepEqual(q.rows[0].paid,{[key]:5});
      assert.equal(JSON.stringify(snap),before);
    }
  }
}
assert.equal(reads,100);
assert.equal(C.gemTier(49318,{client640:true}),undefined);
// Choosing Normal can leave both the ID and the inventory unchanged.
const raw={trainer:{id:12,since:20},team:[],mons:[{uid:'pending',id:493,level:100,shiny:true,wbt:['normal','fire','fairy']}]};
const read=()=>PCP.slim(raw,{client640:true}).mons[0];
const locked=read(),gems={'normal:4':15,'fire:4':15};
assert.equal(locked.pickType735,true);
assert.equal(locked.wbt,undefined);
assert.equal(PCP.slim(raw,{client640:false}).mons[0].pickType735,undefined);
delete raw.mons[0].wbt;
const normal=read();
raw.mons[0].id=49301;
const fire=read();
const cache=C.smartCandyCache();
for(const m of [locked,normal,fire,locked]){
  const s=snapshot(m,gems,true),lockedNow=m===locked;
  const budget=C.ugBudget106(s,[{kind:'rank',u:m.u,bay:0,before:{direct:0},after:{direct:1}}],'direct');
  const price=C.trainingPrice172([m],s);
  const bag={...gems};
  const receipt=C.reserveRanks(m,bag,data,s);
  const q=C.rankPlan726([m],gems,data,s);
  assert.equal(price.missing,lockedNow?null:0);
  assert.equal(budget.picks.length,lockedNow?0:1);
  if(lockedNow){
    assert.equal(q,null);
    assert.deepEqual(bag,gems);
    assert.deepEqual(receipt.paid,{});
    assert.match(budget.pending[0].cost,/先选属性/);
    assert.match(PCGraduateView.stock406({input:{gems:15},gemUsers:[m]},s,C,()=>String(m.i))[0],/先选属性/);
  }else{
    assert.deepEqual(q.rows[0].paid,{[m===normal?'normal:4':'fire:4']:15});
  }
  const sample=snapshot({...m,r:4},gems,true);
  assert.equal(cache(sample,data).promote.length,lockedNow?0:1);
}
console.log('PASS STAT735 gem tiers',ids.length,'changed + 289 unchanged, official forms',checked);
