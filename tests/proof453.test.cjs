'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','calc','bloc','cf','graduation403','grad-view403','idle416','view140'])require('../chrome/'+file+'.js');
const {PCP:P,PCC:C,PCF:F,PCB:B,PCGraduate:G,PCGraduateView:V}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const day=P.ugDate(),mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821]
  .flatMap(i=>[0,1].map(s=>({u:'test-'+i+'-'+s,i,s,l:84,r:3,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{},
  program8:{day,bloc:{boss:217,taste:'atk'},candy:'dragon'}};
const {test}=require('node:test');
const game=require('node:fs').readFileSync(require.resolve('../chrome/game.js'),'utf8');
const start=game.indexOf('function recOf(f,eligible)'),end=game.indexOf('  // 描边层',start);
assert(start>=0&&end>start);
const picker=new Function('SNAP','verified403','EVTP',game.slice(start,end)+'\nreturn recOf;');
for(const m of mons){
  const learn=D.moves.learn[m.i]||[];
  const move=learn.find((id,j)=>j%2&&learn[j-1]<=m.l&&D.moves.mv[id]?.[3]>0);
  m.b=move==null?[]:[D.moves.mv[move][0]];
}
for(const kind of ['bloc','candy'])test(kind+' current recommendation to picker',async()=>{
  const candy=kind==='candy',size=candy?6:10;
  const s=structuredClone(snap),data={},key='pcpChecked403_'+kind;
  if(!candy)s.bloc={played:day,runs:1};
  const job=PCInvestView.request(kind,s);
  const store={
    async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,structuredClone(data[k])]))},
    async set(o){Object.assign(data,structuredClone(o))}
  };
  let controls=0;
  function makeWorker(file){
    return {terminate(){},postMessage(q){
      if(file==='evtworker.js'){
        const res=candy?G.candy(q,D):G.bloc({...q,boss:+q.arg},D);
        this.onmessage({data:{t:'done',res:structuredClone(res)}});
        return;
      }
      assert.equal(file,'candy-worker.js');
      const x=q.experiment;
      assert.equal(x.autoSwitch,s.autoSwitch);
      const current=x.mons.every(m=>{
        const a=s.mons.find(a=>a.u===m.u);
        return a&&a.r===m.r&&a.l===m.l&&a.taste.h===m.taste?.h&&a.taste.up.spa===m.taste.up.spa;
      });
      if(current){
        controls++;
        for(const m of x.mons)assert.deepEqual(m.b,s.mons.find(a=>a.u===m.u).b);
      }
      // Hypothetical upgrades win on score but must never be offered to the picker.
      // More than 55 real controls can now be tested. Keep a distinct score for each.
      const floors=Array(x.paired403).fill(current?75+controls:250);
      queueMicrotask(()=>this.onmessage({data:{floors,receipts:floors.map(n=>F.predictRewards(n))}}));
    }};
  }
  assert.equal(await V.precompute416(job,{store,makeWorker,valid:()=>true,signal:new AbortController().signal}),true);
  const p=data[key],saved=data['pcpGraduate403_'+kind];
  assert(p&&saved);
  const row=candy?saved.exact.rows[0]:saved.res.now;
  const team=row.team.map(m=>m.u);
  assert.equal(new Set(team).size,size);
  assert.deepEqual(p.team,team);
  const live=team.map(u=>s.mons.find(m=>m.u===u));
  assert(live.every(Boolean));
  for(const [i,m] of row.team.entries()){
    for(const k of ["i","l","r","s"])assert.equal(m[k],live[i][k]);
  }
  if(candy){
    assert(controls>0&&live.some(m=>m.b.length));
    assert.equal(p.key414,F.replay404(s,live,day,job.arg,p.n).key);
    assert.equal(p.score,75+controls);
    assert(saved.exact.rows.some(m=>m.score>p.score));
  }else assert.equal(p.used,1);
  const f={k:kind,type:job.arg,bid:job.arg,taste:job.taste};
  function check(state=s,proof=p,fight=f){
    const checked=P.checkedTeam403(state,kind,candy?fight.type:fight.bid,fight.taste,proof);
    const rec=picker(state,{[kind]:proof},null)(fight);
    assert.deepEqual(rec,checked);
    return rec;
  }
  assert.deepEqual(check(structuredClone(s)).team,team);
  data[key]={...p,day:'2000-01-01'};
  const warm=()=>V.precompute416(job,{store,makeWorker(){assert.fail('replayed on cache hit')},valid:()=>true,signal:new AbortController().signal});
  assert.equal(await warm(),'hit');
  assert.deepEqual(check(s,data[key]).team,team);
  const same=data[key];assert.equal(await warm(),'hit');assert.equal(data[key],same);
  assert.equal(check({...s,seed:{id:99,since:3}}),null);
  assert.equal(check(s,{...p,day:'2000-01-01'}),null);
  assert.equal(check(s,{...p,at:Date.now()+60000}),null);
  assert.equal(check(s,{...p,team:team.slice(1)}),null);
  assert.equal(check(s,{...p,team:['f:future',...team.slice(1)]}),null);
  if(candy){
    // Since 6.3.5 the candy comparison always assumes automatic replacement.
    // The UI warns when it is off. The proof still binds the same six UIDs.
    const disabled={...s,autoSwitch:false};
    assert.equal(F.experiment414(disabled,live,day,job.arg,p.n).autoSwitch,true);
    assert.deepEqual(check(disabled)?.team,team);
    assert.equal(disabled.autoSwitch,false);
    assert.equal(check(disabled,{...p,key414:'unmatched'}),null);
    assert.equal(check(s,p,{...f,type:'fire'}),null);
    const u=live.find(m=>m.b.length).u;
    for(const edit of [{b:[]},{taste:{n:3,h:'def',up:{atk:3},sw:{}}},{r:5}]){
      const changed={...s,mons:s.mons.map(m=>m.u===u?{...m,...edit}:m)};
      assert.equal(check(changed),null);
    }
    assert.equal(check(s,{...p,team:team.slice().reverse()}),null);
  }else{
    assert.equal(check(s,p,{...f,taste:'def'}),null);
    assert.equal(check({...s,bloc:{played:day,runs:2}}),null);
    assert.equal(check(s,{...p,used:0}),null);
  }
});
