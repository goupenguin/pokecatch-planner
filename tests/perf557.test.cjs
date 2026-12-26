'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403','view140'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])
  D[n]=require('../chrome/data/'+n+'.json');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

// 1. #89 / COMBAT055: poison-gas 55% and full 80-move status/secondary audit
{
  const calcSrc=fs.readFileSync(path.join(__dirname,'../chrome/calc.js'),'utf8');
  const sz=JSON.parse(calcSrc.match(/const ENG_SZ=(.*?);/)[1]);
  const sd=JSON.parse(calcSrc.match(/const ENG_SD=(.*?);/)[1]);
  const pgas=sz.find(r=>r[0]==='poison-gas');
  assert.deepEqual(pgas,['poison-gas',2,75,'poison'],'0.6.332 STATUS poison-gas chance is 75%');
  assert.equal(sz.length+Object.keys(sd).length,81,'all 81 status/secondary moves present (including dark-void)');
  assert.equal(D.moves.fallback432.dict.find(r=>r[0]==='poison-gas')?.[4],90,'0.6.332 MOVES poison-gas fallback acc is 90%');
  console.log('PASS 1/4 combat557 poison-gas 75% and 81 status profiles synced');
}

// 2. #07, #12, #82: All 910 forms, 4 Gourgeist sizes, borrowed exclusion, open alternate forms & 34 arenas
{
  const allIds=Object.keys(D.bloc.sp).map(Number);
  assert.equal(allIds.length,910);
  assert.ok(allIds.every(id=>D.whole403.mons[id]),'every form in bloc.sp has whole403 source metadata');
  for(const gId of [711,71101,71102,71103]){
    assert.ok(G.open408({i:gId,s:0},D.whole403)&&G.open408({i:gId,s:1},D.whole403),'Gourgeist '+gId+' open in both colors');
  }
  const day=P.ugDate();
  const mk=(i,s=1,l=90,r=4,u='m-'+i+'-'+s)=>({u,i,l,r,s,w:'box',taste:{n:0,h:'atk',up:{spa:2},sw:{}}});
  const baseMons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,257,286,71101].map(i=>mk(i,1));
  const snapWithLoan={
    seed:{id:7,since:11},
    mons:[...baseMons,{...mk(71103,1,100,5,'f:friend:1'),borrowed:true}],
    dexShiny:[],dexCaught:[],autoSwitch:true,
    story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
    items:{'exp-candy-big':999,'exp-candy-xl':999,'taste-spicy':99,'taste-dry':99,'mystery-candy':99},
    under:{gems:{}},eventTeams:{}
  };
  const own=G.owned(snapWithLoan,F.available141);
  assert.ok(!own.byId.has('f:friend:1')&&!own.byKey.has('71103:1'),'borrowed friend Pokemon excluded from training ownership');
  // Explicit pick of non-shortlist Gourgeist small size (71101:1) works in both candy and bloc
  const cPick=G.candy({kind:'candy',day,arg:'ghost',left:2,used:0,snap:snapWithLoan,picks:['71101:1']},D);
  assert.deepEqual(cPick.chosen?.keys,['71101:1']);
  const bPick=G.bloc({kind:'bloc',day,arg:217,boss:217,taste:'atk',left:2,used:0,snap:snapWithLoan,picks:['71101:1']},D);
  assert.deepEqual(bPick.chosen?.keys,['71101:1']);

  // Check all 18 Candy types + 16 Bloc bosses = 34 reference arenas
  let arenas=0;
  for(const type of F.TYPES){
    const r=G.candy({kind:'candy',day,arg:type,left:1,used:0,snap:snapWithLoan},D);
    assert.ok(r.reference?.team?.length===6&&F.legal(r.reference.team),'candy reference '+type);
    arenas++;
  }
  for(const boss of Object.keys(D.bloc.bosses).map(Number)){
    const r=G.bloc({kind:'bloc',day,arg:boss,boss,taste:'atk',left:1,used:0,snap:snapWithLoan},D);
    assert.ok(r.reference?.team?.length===10&&B.legal(r.reference.team),'bloc reference '+boss);
    arenas++;
  }
  assert.equal(arenas,34);
  console.log('PASS 2/4 open557 34 arenas, 4 Gourgeist sizes, borrowed exclusion & non-shortlist open picks');
}

// 3. #68: Native fast-calc (pcpEvtPlan) -> PCGraduate reuse skips redundant bloc B.best(cand:14)
{
  const day=P.ugDate();
  const mk=(i,j)=>({u:'b'+j,i,l:95,r:4,s:1,w:'box',taste:{n:0,h:'spa',up:{atk:4},sw:{}}});
  const mons=[483,716,64601,486,382,471,365,144,638,639,640,647,68,620].map(mk);
  const snap={seed:{id:3,since:5},mons,dexShiny:[],dexCaught:[],story:{chapter:100,unlocked:101,badges:['Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
  let fullBestCalls=0;
  const origBest=B.best;
  B.best=(...args)=>{
    if(!args[4]?.rankOnly)fullBestCalls++;
    return origBest(...args);
  };
  try{
    G.bloc({kind:'bloc',day,arg:217,boss:217,taste:'atk',left:2,used:0,snap},D);
    assert.equal(fullBestCalls,1,'without native fast-calc team, bloc runs B.best once');
    fullBestCalls=0;
    const fastTeam=mons.slice(0,10).map(m=>m.u);
    G.bloc({kind:'bloc',day,arg:217,boss:217,taste:'atk',left:2,used:0,snap,team:fastTeam},D);
    assert.equal(fullBestCalls,0,'with native fast-calc team, bloc reuses team and runs 0 full B.best searches');
  }finally{
    B.best=origBest;
  }
  console.log('PASS 3/4 reuse557 native fast-calc team skips duplicate bloc B.best search (1 -> 0)');
}

// 4. #10 & #11: Active "全部重算" [data-recalc557] cache purge & multi-round non-double-counted road cost
(async()=>{
  const {FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE}=require('./candy493.fixture.cjs');
  const storage=makeStorage(),clock=makeClock(),env=createEnv(storage,clock),c=newCounters();
  const {makeWorker}=makeStubWorkerFactory(env,c);
  const view=env.PCInvestView.controller(makeWorker,'data/',id=>DATA.species.sp[id]?.n||'#'+id);
  const host=new FakeEl('div'),anchor=new FakeEl('div');
  host.append(anchor);
  const dayInfo={candy:{day:DAY,type:TYPE}};
  const snap0=makeSnap();
  view.mount(host,'candy',snap0,dayInfo,{},null,anchor);
  const fold=host.children.find(x=>x.dataset.pcp==='training-fold');
  const box=fold.children.find(x=>x.dataset.pcp==='training140');
  fold.open=true;fold.ontoggle({currentTarget:fold});
  await clock.advance(350);
  assert.equal(box.dataset.stage440,'done');
  const firstJobs=c.evtJobs;
  assert.equal(firstJobs,1);
  assert.ok(storage.data.pcpGraduate403_candy,'cached graduate card saved');

  // Reopen -> hits cache (0 new evtworker jobs)
  fold.open=false;fold.ontoggle({currentTarget:fold});
  fold.open=true;fold.ontoggle({currentTarget:fold});
  await clock.advance(350);
  assert.equal(c.evtJobs,firstJobs,'reopen hits saved recommendation without recalc');

  // Click explicit "全部重算" [data-recalc557] -> purges cache and runs exactly 1 new search
  const findAttr=(node,attr)=>{
    if(node?.dataset?.[attr]!=null)return node;
    for(const ch of node?.children||[]){const r=findAttr(ch,attr);if(r)return r}
    return null;
  };
  const recalcBtn=findAttr(box,'recalc557');
  assert.ok(recalcBtn&&recalcBtn.textContent.includes('全部重算'),'explicit 全部重算 button mounted');
  recalcBtn.onclick({stopPropagation(){}});
  await clock.advance(350);
  assert.equal(c.evtJobs,firstJobs+1,'全部重算 triggers exactly one fresh calculation');
  assert.equal(box.dataset.stage440,'done');
  view.stop();
  console.log('PASS 4/4 recalc557 explicit full-recalc purges cache cleanly without duplicate workers');
})().catch(e=>{console.error(e);process.exitCode=1});
