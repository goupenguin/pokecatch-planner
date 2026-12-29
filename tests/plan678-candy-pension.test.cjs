'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','endgame565','candy-best'])D[n]=require('../chrome/data/'+n+'.json');
const P=PCP,C=PCC,B=PCB,F=PCF,G=PCGraduate;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

const day=P.ugDate();
const mk=(u,i,s,l=100,r=5,w='box',extra={})=>{
  const [plus,h]=D.endgame565.tastes[i]||['spa','atk'];
  return {u,i,s,l,r,w,x:0,taste:{h,up:{[plus]:25},sw:{},n:25},b:[],...extra};
};

// 1. F.specialists678 keeps non-Mega Fighting specialist (#647 Keldeo) even when Mega Fighting (#72571) exists
{
  const mons=[
    mk('g1',383,1), mk('r1',643,1), mk('r0',643,0), mk('h1',485,1), mk('k1',73821,1),
    mk('ho1',250,1), mk('p1',484,1), mk('blaz',72571,1), mk('kel',647,1), mk('dia',483,1)
  ];
  const snap={seed:{id:678,since:1},mons,story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
    program8:{day,candy:'steel'},items:{},under:{slots:[],gems:{}},eventTeams:{candy:['g1','r1','h1','k1','ho1','r0']},candy:{runs:0},dexShiny:[],dexCaught:[]};
  const sh=C.shinyCtx(snap),shb=m=>sh.bonus(m)||0;
  const specs=F.specialists678(mons,'steel',shb,721,day);
  assert(specs.some(m=>m.i===647),'Keldeo (#647) non-Mega Fighting specialist must be included vs Steel');
  const quick=F.best(mons,'steel',shb,{maxDex:721,today:day});
  assert(Array.isArray(quick.specialists678)&&quick.specialists678.includes('kel'),'F.best exposes specialists678 with Keldeo');
}

// 2. Owned-but-busy mons (pension & under0) stay in PCGraduate.candy training rows with busyWhere,
//    and busy678 produces separate busyAdvice678 without leaking into before available controls.
{
  const mons=[
    mk('g1',383,1), mk('r1',643,1), mk('h1',485,1), mk('ho1',250,1), mk('k1',73821,1), mk('r0',643,0),
    mk('p1',484,1), mk('reg1',486,1),
    mk('pg_pen',73831,1,60,5,'pension'),
    mk('kel_pen',647,1,100,5,'pension'),
    mk('dia_ug',483,1,100,5,'under0')
  ];
  const snap={seed:{id:678,since:2},mons,story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
    program8:{day,candy:'steel'},items:{'exp-candy-big':200,'taste-spicy':50,'taste-dry':50},
    under:{slots:[{bay:0,mons:['dia_ug'],end:Date.now()+600000}],gems:{}},
    eventTeams:{candy:['g1','r1','h1','ho1','k1','r0']},candy:{runs:0},dexShiny:[],dexCaught:[]};
  const grad=G.candy({snap,day,arg:'steel',kind:'candy',left:2,used:0,held:[]},D);
  const pgRow=grad.rows.find(r=>r.i===73831&&r.s===1);
  assert(pgRow,'owned Primal Groudon in pension must appear in training rows');
  assert.equal(pgRow.busyWhere,'pension','Primal Groudon row exposes busyWhere=pension');
  const plan=G.compare405(grad,snap,12);
  for(const row of plan.before){
    assert(row.team.every(m=>m.w==='box'||m.w==='team'),'before controls must never include pension/underground mons');
  }
  if(plan.busy678&&plan.busy678.length){
    for(const row of plan.before){
      Object.assign(row,{score:95,floors:Array(12).fill(95),reward:100,rewardLow:100,pay:{'exp-candy-big':120,'rare-candy':25}});
    }
    for(const row of plan.busy678){
      Object.assign(row,{score:101,floors:Array(12).fill(101),reward:200,rewardLow:200,pay:{'exp-candy-big':160,'rare-candy':30}});
    }
    const fin=plan.finish();
    assert(fin.busyAdvice678,'busyAdvice678 emitted when busy lineup beats available winner');
    assert(fin.busyAdvice678.gain>0,'busyAdvice678 shows positive gain');
    assert((fin.busyAdvice678.pension.length+fin.busyAdvice678.under.length)>0,'busyAdvice678 lists busy members');
  }
}

// 3. PCP.pickPensionDitto678: prefers shiny Ditto, handles present / full / none / ready
{
  const base={penSlots107:4,mons:[
    mk('d_norm',132,0,40,3,'box'),
    mk('d_shiny',132,1,20,1,'box'),
    mk('d_ug',132,1,100,5,'under0'),
    mk('m1',383,1,80,5,'pension')
  ]};
  const r1=P.pickPensionDitto678(base);
  assert.equal(r1.status,'ready');
  assert.equal(r1.mon.u,'d_shiny','shiny free Ditto beats normal and underground shiny Ditto');
  assert.equal(r1.free,3);

  const rPresent=P.pickPensionDitto678({penSlots107:4,mons:[mk('d_in',132,1,50,2,'pension'),mk('d2',132,0,10,0,'box')]});
  assert.equal(rPresent.status,'present');

  const rFull=P.pickPensionDitto678({penSlots107:2,mons:[mk('p1',383,1,80,5,'pension'),mk('p2',382,1,80,5,'pension'),mk('d1',132,1,50,1,'box')]});
  assert.equal(rFull.status,'full');

  const rNone=P.pickPensionDitto678({penSlots107:4,mons:[mk('p1',383,1,80,5,'pension'),mk('d_ug',132,1,50,1,'under0')]});
  assert.equal(rNone.status,'none');
}

// 4. PCP.pickPensionLevelers678: prioritizes endgame core / rank / shiny / family diversity, excludes Ditto / Lv100 / team / busy
{
  const snap={penSlots107:4,mons:[
    mk('in_pen',250,1,80,5,'pension'),
    mk('in_team',643,1,85,5,'team'),
    mk('in_ug',484,1,85,5,'under0'),
    mk('lv100',383,1,100,5,'box'),
    mk('ditto',132,1,15,5,'box'),
    mk('pg',73831,1,60,5,'box'),         // endgame core + mega + R5 + shiny + taste25 -> top priority
    mk('kel',647,1,75,5,'box'),          // endgame core + R5 + shiny + taste25
    mk('trash1',10,0,5,0,'box'),         // low priority Caterpie
    mk('trash2',11,0,6,0,'box'),         // same family as Caterpie
    mk('yv',717,1,50,4,'box')            // endgame core + R4 + shiny
  ]};
  const res=P.pickPensionLevelers678(snap,D);
  assert.equal(res.free,3);
  assert.equal(res.picks.length,3);
  const pickedUids=res.picks.map(x=>x.mon.u);
  assert(!pickedUids.includes('ditto'),'excludes Ditto');
  assert(!pickedUids.includes('lv100'),'excludes Lv100');
  assert(!pickedUids.includes('in_team'),'excludes road team');
  assert(!pickedUids.includes('in_ug'),'excludes underground');
  assert(!pickedUids.includes('in_pen'),'excludes already in pension');
  assert(pickedUids.includes('pg'),'picks Primal Groudon');
  assert(pickedUids.includes('kel'),'picks Keldeo');
  assert(pickedUids.includes('yv'),'picks Yveltal over Caterpie');
}

console.log('PASS PLAN678 / specialists678, busy graduation rows & advice, pickPensionDitto678, pickPensionLevelers678');
