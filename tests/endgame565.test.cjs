'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403','endgame-view565'])require('../chrome/'+f+'.js');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V,PCEndgameView565:E}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','endgame565'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

// 1. Validate static endgame565.json completeness & open-only rule
const eg=D.endgame565;
assert.equal(eg.v,1);
assert.equal(Object.keys(eg.candy).length,18,'all 18 candy types');
assert.equal(Object.keys(eg.bloc).length,16,'all 16 pokeblock bosses');
assert.equal(Object.keys(eg.ug).length,12,'all 12 underground biomes');
for(const [type,team] of Object.entries(eg.candy)){
  assert.equal(team.length,6,'candy '+type+' has 6 mons');
  for(const [id,s] of team)assert(G.open408({i:id,s},D.whole403,false,{client640:true}),'candy open '+id+':'+s);
}
for(const [boss,team] of Object.entries(eg.bloc)){
  assert.equal(team.length,10,'bloc '+boss+' has 10 mons');
  for(const [id,s] of team)assert(G.open408({i:id,s},D.whole403,false,{client640:true}),'bloc open '+id+':'+s);
}
assert(eg.cores.length>=80,'global endgame core roster populated');

// 2. Unified taste between careDefault (Profile) and graduation403 (Candy/Bloc)
const unfedRay={u:'r1',i:384,s:1,l:100,r:5,w:'box',td:1,taste:{h:'def',up:{def:9.0377},sw:{},n:0}};
const rayCare=P.careStatus95(unfedRay,{seed:{id:1,since:2},mons:[unfedRay],items:{}},D,null);
assert.equal(rayCare.goal.plus,eg.tastes[384][0],'unfed Rayquaza Profile matches canonical global taste');

const unfedYveltal={u:'y1',i:717,s:1,l:100,r:5,w:'box',td:1,taste:{h:'def',up:{def:9.0377},sw:{},n:0}};
const yvCare=P.careStatus95(unfedYveltal,{seed:{id:1,since:2},mons:[unfedYveltal],items:{}},D,null);
assert.equal(yvCare.goal.plus,'spa','unfed Yveltal Profile matches canonical spa');

// Already-maxed opposite taste on Giratina-O MUST still be preserved on Profile
const girAlt=eg.tastes[48701][1],girMain=eg.tastes[48701][0];
const maxedAltGir={u:'g1',i:48701,s:1,l:100,r:5,w:'box',td:2,taste:{h:girMain,up:{[girAlt]:25},sw:{},n:25}};
const girCare=P.careStatus95(maxedAltGir,{seed:{id:1,since:2},mons:[maxedAltGir],items:{}},D,null);
assert.equal(girCare.goal.plus,girAlt,'already maxed opposite-taste Giratina-O preserved in Profile');
assert.equal(girCare.full,true);

// 3. Endgame tie-break in ranked419 & today453: same reward prefers endgame core over transitional mon
const baseTeam=[717,244,382,483,589,250].map(i=>({i,u:'u'+i,l:100,r:5,w:'box',s:1}));
const now={n:12,gate:90,team:baseTeam,score:89.3,got:10,rb:1,pay:{'rare-candy':27,'exp-candy-big':104},reward:100,hits:5};
const mk=(m,core565)=>({
  i:m.i,s:m.s,key:m.i+':'+m.s,keys:[m.i+':'+m.s],can:true,now:m,ready:false,modeled:false,paid:true,improves:true,
  core565,baseline:now,after:{...now,score:90.5,gain:1.2,hits:7,reward:103,rainbow:0,improves:true,
    pay:{'rare-candy':28,'exp-candy-big':108},delta:{'rare-candy':1,'exp-candy-big':4}}
});
const transitional=mk(baseTeam[1],null);
const coreWinner=mk(baseTeam[0],{total:10,candy:6,bloc:4,ug:0,raid:0});
const ranked=V.ranked419([transitional,coreWinner],true);
assert.equal(ranked.top[0],coreWinner,'same-reward tie puts endgame core #1');
const today=V.today453({kind:'candy',taste:'atk',left:2},now,12,90,[transitional,coreWinner],[],[transitional.key,coreWinner.key]);
assert.equal(today.best.x,coreWinner,'today453 prefers endgame core on same reward');

// 4. PCEndgameView565.summarize counts done / todo / missing & todayFocus
const snap={
  seed:{id:123,since:456},
  program8:{day:P.ugDate(),candy:'ghost',bloc:{boss:71}},
  items:{'taste-dry':40,'taste-spicy':10,'mystery-candy':5},
  mons:[
    {u:'m-yv',i:717,s:1,l:100,r:5,w:'box',td:1,taste:{h:'atk',up:{def:9.0377},sw:{},n:0}}, // todo & todayHit (ghost candy + 71 bloc)
    {u:'m-dialga',i:483,s:1,l:100,r:5,w:'box',td:1,taste:{h:'atk',up:{spa:25},sw:{},n:25}}, // done
    maxedAltGir // done (keptOther=girAlt)
  ]
};
const sum=E.summarize(snap,D,C);
assert.equal(sum.done.length,2,'Dialga + maxed-opposite Giratina-O count as done');
assert.equal(sum.todo.length,1,'Yveltal is todo');
assert.equal(sum.todayFocus[0].key,'717:1','Yveltal is top todayFocus');
assert(sum.todayFocus[0].todayHit.length===2,'Yveltal hits both today ghost candy and boss 71');
assert.equal(sum.todayFocus[0].deficit,'已满级满阶 · 蓝·涩×25');
assert.equal(sum.todayFocus[0].fill,25);
assert.match(sum.todayFocus[0].stockNote,/蓝·涩有40够/);
snap.items['taste-dry']=21;
assert.equal(E.summarize(snap,D,C),sum);
assert.match(sum.todayFocus[0].stockNote,/蓝·涩有21缺4/);
assert.equal(sum.byKey.get('48701:1').keptOther.k,girAlt);
assert.equal(sum.done.length+sum.todo.length+sum.missing.length,eg.cores.length);

console.log('PASS endgame565 / static table, unified careDefault, endgame tie-break, hub summarize');
