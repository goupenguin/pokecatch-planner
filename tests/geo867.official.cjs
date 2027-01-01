'use strict';
// Run the unchanged public game offline. Every profile here is synthetic.
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP GEO867 needs the public app bundle');process.exit(0)}
const version=require('./client673.cjs').client(file);
assert.equal(version.id,'0640');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,U=A.Underground,X=A.CONFIG.UNDERGROUND;
global.self=global;require('../chrome/core');
const d=require('../chrome/data/rewards.json');
const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
const slim=s=>({...PCP.slim(s,{client640:true}),ugGoal:'mega',localUnder689:true});
let checks=0,drops=0,upgrades=0;
for(const [i,unlocked] of [14,31,48,66,84,101].entries()){
  const s=G.reset();
  for(const r of regions)r.open=true;
  Object.assign(s,{trainer:{...s.trainer,id:50+i,since:74+i},adv:{chapter:unlocked,unlocked,badges:[X.OPEN_BADGE]},
    travel:{to:regions.slice(0,i+1).map(r=>r.key)},mega:{g:{},s:{}},mons:[],
    under:{day:PCP.ugDate(),used:{},sent:0,n:2,extra:0,slots:[],gems:{},opened:[0,63,43,117*i,13*i],
      geodes:[500,500,500,500,500]}});
  const snap=slim(s),types=U.gemKinds(),pred=[];
  for(const t of [3,4]){
    const p=PCP.geodePlan867(snap,d,t,null);
    assert(!p.issue,p.issue);
    assert.deepEqual(p.rows.filter(r=>r.available).map(r=>r.type+':'+t).sort(),Array.from(types[t]).sort());
    assert.equal(p.next.length,10);
    pred[t]=p;
  }
  const actual=[[],[],[],[],[]];
  for(let j=0;j<240;j++){
    for(const t of [4,2,3,1,0]){
      const g=U.openGeode(t,true);
      if(t<3&&g.key.endsWith(':3'))upgrades++;
      actual[t].push(g.key.split(':')[0]);drops++;
    }
    if(j===9||j===71){
      for(const t of [3,4]){
        const live=slim(s);
        const p=PCP.geodePlan867(live,d,t,null);
        assert.equal(p.opened,snap.under['opened'+t]+j+1);
        assert.equal(p.stock,500-j-1);
        const order=PCP.geodePlan867({...live,ugGoal:'legend',ugGem745:'rock',ugStart:150},d,t,null);
        assert.deepEqual(p.next,order.next);
      }
    }
  }
  for(const t of [3,4]){
    const p=pred[t];
    assert.deepEqual(p.next,actual[t].slice(0,10),'ten openings '+unlocked+' tier '+t);
    for(const r of p.rows){
      const hits=actual[t].flatMap((v,n)=>v===r.type?[n+1]:[]).slice(0,3);
      assert.deepEqual(r.hits.map(h=>h.at),hits,unlocked+' tier '+t+' '+r.type);
      checks+=hits.length;
    }
    const same=PCP.geodePlan867(snap,d,t,null);
    assert.deepEqual(same.next,p.next);
  }
}
assert(upgrades>0);
console.log('PASS GEO867',version.version,'6 region stages,',drops,'interleaved official openings,',upgrades,'upgrades to legendary,',checks,'target positions');
