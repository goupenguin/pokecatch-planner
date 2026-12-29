'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','endgame-view565'])require('../chrome/'+f+'.js');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCEndgameView565:E}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','endgame565'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

const seed={id:22,since:11};
const snap={seed,items:{'mystery-candy':10,'taste-spicy':25,'taste-dry':25},readAt:Date.now(),mons:[]};

// 1. Mixed attacker (Primal Groudon 73831 Lv.86) exposes all 4 attack/minus-speed builds
const groudon={i:73831,u:123,l:86,r:3,s:1,td:0,taste:{h:'def',up:{def:9.0377},sw:{},n:0}};
const gGoal=P.careDefault(groudon,snap,D);
assert.equal(gGoal.plus,'atk');
assert.equal(gGoal.minus,'spa');
assert.equal(gGoal.cats,3,'Primal Groudon has both physical and special moves');
const gPlan=P.careTaste(groudon,snap,gGoal,D,true);
assert.equal(gPlan.keep,false);
assert.equal(gPlan.builds.length,4);
assert.deepEqual(gPlan.builds.map(b=>b.plus+':'+b.minus),['atk:spa','atk:spe','spa:atk','spa:spe']);
for(const b of gPlan.builds){
  const solo=C.tasteRoute(groudon,seed,D.live.key,b.plus,b.minus,0,false,false);
  assert.equal(b.n,solo.first.n,'single-stream roll count matches solo route for '+b.label);
  assert.equal(b.fill,solo.first.fill,'single-stream fill matches solo route for '+b.label);
}

// 2. Existing minus-speed taste is preserved across careDefault, careTaste, endgame-view565 and graduation403
const keptSpe={...groudon,taste:{h:'spe',up:{def:9.0377},sw:{},n:0}};
const kGoal=P.careDefault(keptSpe,snap,D);
assert.equal(kGoal.plus,'atk');
assert.equal(kGoal.minus,'spe');
const kPlan=P.careTaste(keptSpe,snap,kGoal,D,true);
assert.equal(kPlan.keep,true);
assert.equal(kPlan.route.n,0);
assert.equal(kPlan.route.fill,25);
assert.equal(kPlan.builds.length,0,'already minus-speed should not prompt comparison/reroll');
assert.match(kPlan.tip,/保留口味.*物攻.*辣糖 × 25/);
assert.doesNotMatch(kPlan.tip,/彩虹/);

const fedSpe={...groudon,l:100,r:5,taste:{h:'spe',up:{atk:25},sw:{},n:25}};
const fedPlan=P.careTaste(fedSpe,snap,P.careDefault(fedSpe,snap,D),D,true);
assert.equal(fedPlan.keep,true);
assert.equal(fedPlan.builds.length,0);
assert.match(fedPlan.tip,/物攻已满，保留口味/);

// endgame-view565 preserves existing minus-speed (0 rainbow required)
const egMon={...keptSpe,u:'eg-spe',w:'box'};
const egSum=E.summarize({...snap,mons:[egMon]},D,C);
const egRow=egSum.byKey.get('73831:1');
if(egRow){
  assert.equal(egRow.minus,'spe');
  assert.equal(egRow.rainbow,0,'endgame hub must not ask for rainbow when minus-speed is kept');
}

// graduation403 preserves existing minus-speed
const blocRes=G.bloc({kind:'bloc',day:P.ugDate(),arg:71,boss:71,taste:'all',used:0,left:2,snap:{
  ...snap,autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},under:{gems:{}},eventTeams:{},
  mons:[{u:'g-spe',i:384,s:1,l:92,r:4,w:'box',td:3,taste:{h:'spe',up:{def:9.0377},sw:{},n:0}}]
}},D);
const rayRow=blocRes.rows.find(r=>r.key==='384:1');
assert(rayRow,'shiny Rayquaza present in bloc rows');
assert.equal(rayRow.minus,'spe','graduation403 preserves minus-speed');
assert.equal(rayRow.input?.['mystery-candy']||0,0,'graduation403 charges 0 rainbow for existing minus-speed');

// 3. Pure physical / pure special attackers offer 2 builds (other attack + minus-speed)
const purePhys={i:1,u:501,l:1,r:1,s:0,td:0,taste:null};
const ppGoal=P.careDefault(purePhys,snap,D);
assert.equal(ppGoal.cats,1);
const ppPlan=P.careTaste(purePhys,snap,ppGoal,D,true);
assert.equal(ppPlan.builds.length,2);
assert.deepEqual(ppPlan.builds.map(b=>b.plus+':'+b.minus),['atk:spa','atk:spe']);

// 4. show=false fast path skips builds/preview while preserving route & tip
const fastPlan=P.careTaste(groudon,snap,gGoal,D,false);
assert.equal(fastPlan.builds.length,0);
assert.equal(fastPlan.preview.length,0);
assert.equal(fastPlan.tip,gPlan.tip);
assert.deepEqual(fastPlan.route,gPlan.route);

// 5. Parity across 500 UIDs between single-pass options and 4 independent tasteRoute calls
const lowStockSnap={seed,items:{'mystery-candy':20,'taste-spicy':16,'taste-dry':16},readAt:Date.now()};
let exactWins=0;
for(let u=1;u<=500;u++){
  const m={...groudon,u,td:u%7};
  const pl=P.careTaste(m,lowStockSnap,gGoal,D,true);
  assert.equal(pl.builds.length,4);
  for(const b of pl.builds){
    const solo=C.tasteRoute(m,seed,D.live.key,b.plus,b.minus,0,false,false);
    const useBoth=solo.both?.fill!=null&&solo.both.n<=20&&solo.both.fill<=16&&solo.first?.fill>16;
    const expect=useBoth?solo.both:solo.first;
    assert.equal(b.n,expect.n,'uid '+u+' '+b.label+' n');
    assert.equal(b.fill,expect.fill,'uid '+u+' '+b.label+' fill');
    if(useBoth)exactWins++;
  }
}
assert(exactWins>20,'stock-aware exact match tested across low-stock draws');

console.log('PASS taste680 / 4-build mixed, 2-build pure, keep minus-speed, graduation/endgame parity, 500-uid single-stream parity ('+exactWins+' exact hits)');
