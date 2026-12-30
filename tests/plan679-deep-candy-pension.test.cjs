'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403','grad-view403','idle416'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','endgame565','candy-best','nursery'])D[n]=require('../chrome/data/'+n+'.json');
const P=PCP,C=PCC,B=PCB,F=PCF,G=PCGraduate,V=PCGraduateView;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

const day=P.ugDate();
const mk=(u,i,s,l=100,r=5,w='box',extra={})=>{
  const [plus,h]=D.endgame565.tastes[i]||['spa','atk'];
  return {u,i,s,l,r,w,x:0,taste:{h,up:{[plus]:25},sw:{},n:25},b:[],...extra};
};

// 1. F.wallbreakers679 diagnoses exact high-floor wipeout threats and picks targeted wallbreakers
{
  const team=[mk('t1',484,1),mk('t2',483,1),mk('t3',382,1),mk('t4',73821,1),mk('t5',486,1),mk('t6',249,1)];
  const pool=[...team,mk('kel',647,1),mk('g1',383,1),mk('r1',643,1),mk('h1',485,1),mk('blaz',72571,1)];
  const snap={seed:{id:679,since:1},mons:pool,story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
    program8:{day,candy:'steel'},items:{},under:{slots:[],gems:{}},eventTeams:{candy:team.map(m=>m.u)},candy:{runs:0},dexShiny:[],dexCaught:[]};
  const sh=C.shinyCtx(snap),shb=m=>sh.bonus(m)||0;
  const wb=F.wallbreakers679(pool,team,day,'steel',shb,721,[94,95,96,94,97,95,94,96,95,94,96,95],4);
  assert(wb&&wb.wallFoes.length>=3,'wallbreakers679 identifies top wipeout-camp threats');
  assert(wb.breakers.length>=2,'wallbreakers679 returns targeted breakers outside current team');
  assert(wb.breakers.every(m=>!team.some(t=>t.u===m.u)),'breakers exclude existing team members');
  assert(wb.breakers.filter(m=>m.i<70000).length>=2,'retains at least 2 non-Mega wallbreakers');

  const quick=F.best(pool,'steel',shb,{maxDex:721,today:day});
  assert(quick.wall679&&Array.isArray(quick.wall679.foes)&&quick.wall679.foes.length>0,'F.best attaches wall679 diagnostic');
}

// 2. Stepwise bag-budget & minimum-breakpoint solver (step679 + stepVerified679)
{
  const mons=[
    mk('g1',383,1), mk('r1',643,1), mk('h1',485,1), mk('ho1',250,1), mk('k1',73821,1), mk('r0',643,0),
    mk('p1',484,1), mk('dia',483,1),
    mk('pg_partial',73831,1,65,5,'box',{taste:{h:'spa',up:{atk:25},sw:{},n:25}})
  ];
  // Give a partial bag (enough to raise Lv65 -> ~Lv88..94, less than full Lv100 or exact breakpoint)
  const snapPartial={seed:{id:679,since:2},mons,travelTo:['johto','hoenn','sinnoh','unova','kalos'],story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
    program8:{day,candy:'electric'},items:{'exp-candy-big':35,'exp-candy-xl':10,'taste-spicy':30},
    under:{slots:[],gems:{}},eventTeams:{candy:['g1','r1','h1','ho1','k1','r0']},candy:{runs:0},dexShiny:[],dexCaught:[]};
  const grad=G.candy({snap:snapPartial,day,arg:'electric',kind:'candy',left:2,used:0,held:[]},D);
  const pgRow=grad.rows.find(r=>r.i===73831&&r.s===1);
  assert(pgRow&&pgRow.step679,'R5 Lv65 Primal Groudon row gets step679 budget analysis');
  assert(pgRow.step679.maxAffordLv>65&&pgRow.step679.maxAffordLv<100,'partial bag reaches intermediate level '+pgRow.step679.maxAffordLv);
  assert(pgRow.step679.trial&&pgRow.step679.trialLv===pgRow.step679.maxAffordLv||pgRow.step679.trialLv===pgRow.step679.minBreakLv,'enrolls actionable partial trial');

  const plan=G.compare405(grad,snapPartial,12);
  for(const row of plan.targets){
    const isStep=row.team.some(m=>m.u==='pg_partial'&&m.l<100&&m.l>65);
    const f=isStep?99:95;
    Object.assign(row,{score:f,floors:Array(12).fill(f),reward:isStep?180:120,rewardLow:isStep?180:120,pay:G.candyPay(F,Array(12).fill(f)),receipts:Array(12).fill(F.predictRewards(f))});
  }
  const fin=plan.finish();
  assert(fin.stepVerified679&&fin.stepVerified679['73831:1'],'compare405 settles stepVerified679');
  assert.equal(fin.stepVerified679['73831:1'].improves,true,'verified partial level improves over current available team');
  assert(fin.stepVerified679['73831:1'].lv<100,'breakpoint achieved below Lv100');
}

// 3. Schedule-linked pickPensionLevelers678 + shiny-parent pickPensionShinyParents679
{
  const snap={
    seed:{id:679,since:3},
    penSlots107:4,
    program8:{day,candy:'steel',bloc:{boss:71,taste:'atk'}},
    candy:{played:day,runs:0},
    dexShiny:[1,4,7], // Bulbasaur, Charmander, Squirtle already shiny; Pichu (172) & Phione (489) NOT shiny!
    mons:[
      mk('ditto_s',132,1,30,2,'box'),
      // Two R4 Lv90 cores: one hits today's Steel candy (#647 Keldeo), one doesn't (#382 Kyogre)
      mk('kel_lv',647,1,90,4,'box'),
      mk('kyo_lv',382,1,90,4,'box'),
      // Upcoming electric candy core (#644 Zekrom)
      mk('zek_lv',644,1,90,4,'box'),
      // Breedable parents: shiny Pikachu Lv70 (missing shiny Pichu #172 -> 1/16 + leveling!), normal Charizard (Charmander #4 already shiny!), Manaphy (#490 -> lays #489 Phione!), Illustrator Pikachu (#90225 excluded!)
      mk('pika_s',25,1,70,2,'box'),
      mk('char_s',6,1,80,3,'box'),
      mk('mana_n',490,0,100,5,'box'),
      mk('illus',90225,0,50,1,'box')
    ]
  };
  const lvRes=P.pickPensionLevelers678(snap,D,2,{weekCandy:['electric'],nursery:D.nursery});
  assert.equal(lvRes.picks[0].mon.u,'kel_lv','today active Steel candy core ranks #1 for pension leveling');
  assert.match(lvRes.picks[0].reason,/今日钢糖厂/);

  const spRes=P.pickPensionShinyParents679(snap,D,2);
  assert.equal(spRes.needDitto,true,'detects Ditto in box needs to be paired');
  assert.equal(spRes.ditto.u,'ditto_s','picks shiny Ditto from box');
  const spUids=spRes.picks.map(p=>p.mon.u);
  assert.equal(spUids[0],'pika_s','shiny Pikachu (1/16 + under-100 + missing shiny Pichu) ranks #1');
  assert(spUids.includes('mana_n'),'Manaphy included to breed missing shiny Phione (#489)');
  assert(!spUids.includes('char_s'),'excludes Charizard because Charmander (#4) is already in dexShiny');
  assert(!spUids.includes('illus'),'excludes #90225 Illustrator Pikachu');
}

// 4. Idle prewarm proof416 -> checkedTeam403 preserves full (busy advice) & wall679 for 0-second morning picker
{
  const team=[mk('g1',383,1),mk('r1',643,1),mk('h1',485,1),mk('ho1',250,1),mk('k1',73821,1),mk('r0',643,0)];
  const pgPen=mk('pg_pen',73831,1,90,5,'pension');
  const snap={seed:{id:679,since:4},mons:[...team,pgPen],story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
    program8:{day,candy:'steel'},items:{},under:{slots:[],gems:{}},eventTeams:{candy:team.map(m=>m.u)},candy:{played:day,runs:0},dexShiny:[],dexCaught:[]};
  const floors=Array(12).fill(98),receipts=floors.map(f=>F.predictRewards(f));
  const check=F.replay404(snap,team,day,'steel',12);
  const proof={
    day,kind:'candy',arg:'steel',used:0,sig:P.eventSignature(snap,'candy'),
    team:team.map(m=>m.u),lo:98,hi:98,score:98,pay:G.candyPay(F,floors),n:12,at:Date.now(),
    key414:check.key,floors,receipts,before495:team.map(m=>m.u),
    full:{team:['pg_pen','r1','h1','ho1','p1','r0'],avg:101.5,gain:3.5,busy:[{u:'pg_pen',i:73831,s:1,w:'pension'}]},
    wall679:{foes:[376,395],range:[99,101],breakers:['kel']}
  };
  const verified=P.checkedTeam403(snap,'candy','steel',null,proof);
  assert(verified,'checkedTeam403 accepts valid prewarmed proof');
  assert(verified.full&&verified.full.avg===101.5,'checkedTeam403 preserves prewarmed busy full advice');
  assert(verified.wall679&&verified.wall679.foes[0]===376,'checkedTeam403 preserves prewarmed wall679 diagnostic');
  const daily=F.daily654(snap,'steel',null,proof);
  assert(daily&&daily.full?.avg===101.5,'F.daily654 delivers 0-second busy prompt straight from idle proof');
}

console.log('PASS PLAN679 / wallbreakers679, stepwise bag breakpoints, schedule+shiny pension pickers, 0s idle proof');
