'use strict';
// Validate the read-only split built into the public client. No rankUp/save.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP||path.join(process.env.PCP_OFFICIAL,'game440.js');
const {win:A,src}=require('../scripts/audit-official569.cjs').loadOfficialBundle(file);
const hash=require('node:crypto').createHash('sha256').update(src).digest('hex');
const {selected,byHash}=require('./client673.cjs'),client=byHash(hash);
// An explicit file wins. The paired environment must agree when it selects the fixture.
if(!process.argv[2]&&selected)assert.equal(client?.id,selected.id,'unexpected offline client');
const snap={client640:client?.id==='0640'};
const root=path.resolve(process.env.PCP_ROOT726||'chrome');
global.self=global;
require(path.join(root,'calc.js'));
const species=require(path.join(root,'data','species.json'));
PCC.setData({species});
const s=A.Game.freshState(),unavailable=[];
let kinds=0,checked=0,manual=0,teams=0,rankChecks=0;
A.Game.sandbox(s,()=>{
  s.under={gems:{}};
  for(const i of Object.keys(species.sp).map(Number)){
    if(!A.Game.DEX[i]){unavailable.push(i);continue}
    const m={id:i,level:100,rank:4,uid:1};
    s.mons=[m];
    assert.deepEqual(Array.from(A.Underground.rankOf(m).kinds,x=>x.key),PCC.gemKeys(i,undefined,snap),'kinds '+i);
    kinds++;
  }
  // Reproduce each rank separately. The client deducts exactly the proposed
  // amounts. Advance only the isolated synthetic balance, never the game.
  function verify(ids,ranks,gems){
    const team=ids.map((i,j)=>({i,r:ranks[j],u:j+1}));
    const result=PCC.rankPlan726(team,gems,undefined,snap);
    if(result.missing)return;
    s.mons=team.map(m=>({id:m.i,rank:m.r,uid:m.u,level:100}));
    s.under.gems={...gems};teams++;
    for(const [i,row] of result.rows.entries()){
      const m=s.mons[i],paid={};
      for(let rank=m.rank+1;rank<=5;rank++){
        const step=row.steps?.find(x=>x.rank===rank);
        assert.equal(A.Underground.rankOf(m).why,null);
        const native=A.Underground.rankSplit(m,step?.manual?step.split:undefined);
        assert(native);rankChecks++;
        if(step)assert.deepEqual({...native},step.split);
        if(step?.manual){
          manual++;
          assert.match(row.manual,new RegExp(rank+' 阶手选'));
          assert.notDeepEqual({...A.Underground.rankSplit(m)},step.split);
        }
        for(const [k,n] of Object.entries(native)){
          assert(n>0&&n<=s.under.gems[k]);s.under.gems[k]-=n;paid[k]=(paid[k]||0)+n;
        }
        checked++;m.rank=rank;
      }
      assert.deepEqual(paid,row.paid);
    }
    for(const [key,n] of Object.entries(result.left))assert.equal(s.under.gems[key]||0,n);
  }
  for(const r of [0,1,2,3,4]){
    const n=15-r*(r+1)/2;
    for(let x=0;x<=n;x++)for(const extra of [0,1,5]){
      const gems={'dragon:2':5+x,'flying:2':n-x+extra,'water:2':5};
      verify([149,147],[r,4],gems);
      verify([147,149],[4,r],gems);
      verify([130,149,147],[4,r,4],gems);
      verify([149,130,147],[r,4,4],gems);
    }
  }
  for(const id of [287,288,289,493,...Array.from({length:17},(_,i)=>49301+i)]){
    if(A.Game.DEX[id])verify([id],[0],{[A.Underground.gemKeys(id)[0]]:15});
  }
  // The second allocation forces two different flexible members to move.
  for(const r of [0,1,2,3,4])for(const r2 of [0,1,2,3,4]){
    const n=15-r*(r+1)/2,j=15-r2*(r2+1)/2;
    for(let x=0;x<=n;x++)verify([149,130,147],[r,r2,4],{'dragon:2':5+x,'flying:2':n-x,'water:2':j});
  }
});
assert(kinds>=909&&manual>50&&teams>750&&checked===rankChecks);
if(client?.id==='0640'||client?.id==='06354')assert.deepEqual(unavailable,[]);
console.log('PASS BAG726 client',client?.version||'legacy fixture',{kinds,unavailable,teams,rankChecks,manual});
