'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

// 1. otherTaste564 & qualified boundary checks
const freshMon={u:'m1',i:384,s:1,l:100,r:5,w:'box',td:1,taste:{h:'spa',up:{def:9.037749},sw:{},n:0}};
assert.equal(G.otherTaste564(freshMon,'atk'),null,'untouched initial 9.0377 taste is not a conflict');
assert.equal(G.qualified(freshMon,'atk'),false);

const maxedBlueGiratina={u:'g1',i:48701,s:1,l:100,r:5,w:'box',td:3,taste:{h:'atk',up:{spa:25},sw:{},n:25}};
assert.deepEqual(G.otherTaste564(maxedBlueGiratina,'atk'),{k:'spa',v:25,full:true});
assert.equal(G.otherTaste564(maxedBlueGiratina,'spa'),null);
assert.equal(G.qualified(maxedBlueGiratina,'spa'),true);
assert.equal(G.qualified(maxedBlueGiratina,'atk'),false);
assert.equal(G.qualified({...maxedBlueGiratina,taste:{h:'atk',up:{spa:24.9999995},sw:{},n:25}},'spa'),true,'float precision near 25 counts as qualified');

const partialFed={u:'p1',i:384,s:1,l:100,r:5,w:'box',td:2,taste:{h:'atk',up:{spa:16.5},sw:{},n:8}};
assert.deepEqual(G.otherTaste564(partialFed,'atk'),{k:'spa',v:16.5,full:false});

// 2. deficit564 & rewashNote564 clear user-facing copy
assert.equal(
  V.deficit564({now:freshMon,plus:'atk',minus:'spa',level:0,h:'spa',input:{'taste-spicy':25},rewash:false}),
  '已满级满阶 · 缺吃红·辣×25'
);
assert.equal(
  V.deficit564({now:{...freshMon,taste:{h:'def',up:{def:0},n:0}},plus:'atk',minus:'spa',level:0,h:'def',input:{'taste-spicy':25,'mystery-candy':3},rewash:false}),
  '已满级满阶 · 缺吃彩虹×3+红·辣×25'
);
assert.equal(
  V.deficit564({now:{...freshMon,l:88,r:4},plus:'atk',minus:'spa',level:0,h:'spa',input:{'taste-spicy':25},rewash:false}),
  '88级4阶 · 缺升5阶+经验糖+红·辣×25'
);
assert.equal(
  V.deficit564({now:{...freshMon,l:85,r:5},plus:'atk',minus:'spa',level:25,h:'spa',input:{'exp-candy-big':2},rewash:false}),
  '85级5阶 · 缺吃经验糖'
);
const rewashRow={now:maxedBlueGiratina,plus:'atk',minus:'spa',level:0,h:'atk',otherTaste:{k:'spa',v:25,full:true},rewash:true};
assert.equal(V.deficit564(rewashRow),'已有蓝·涩满 · 改红·辣会洗原口味（不建议）');
assert.match(V.rewashNote564(rewashRow),/已有 蓝·涩 25.*改 红·辣 会清空原口味/);

// 3. C.tasteRoute firstOnly parity across h===minus and h!==minus
const seed={id:12345,since:67890};
for(const [m,plus,minus] of [
  [freshMon,'atk','spa'],
  [maxedBlueGiratina,'atk','spa'],
  [{u:'x9',i:244,s:1,l:90,r:4,td:7,taste:{h:'def',up:{spd:9.0377},sw:{},n:0}},'atk','spa']
]){
  const full=C.tasteRoute(m,seed,D.live.key,plus,minus,0,false,false);
  const fast=C.tasteRoute(m,seed,D.live.key,plus,minus,0,false,true);
  assert.deepEqual(fast.first,full.first,'firstOnly must match exact first route');
}

// 4. ranked419 / today453 / best406 / priority444 / tradeoff450 / road441 rewash protection
const baseTeam=[48701,717,382,483,589,250].map(i=>({i,u:'u'+i,l:100,r:5,w:'box',s:1}));
const now={n:12,gate:90,team:baseTeam,score:89.33,got:10,rb:1,pay:{'rare-candy':27,'exp-candy-big':104},reward:100,hits:5};
const mkRow=(m,gain,inc,extra={})=>({
  i:m.i,s:m.s,key:m.i+':'+m.s,keys:[m.i+':'+m.s],can:true,now:m,ready:false,modeled:false,paid:inc>0,improves:inc>0,
  baseline:now,after:{...now,score:now.score+gain,gain,hits:now.hits+3,reward:now.reward+inc,rainbow:0,improves:inc>0,
    pay:{'rare-candy':27+inc,'exp-candy-big':104+inc*4},delta:{'rare-candy':inc,'exp-candy-big':inc*4}},
  ...extra
});
const giratinaConflict=mkRow(baseTeam[0],1.84,1.25,{plus:'atk',minus:'spa',otherTaste:{k:'spa',v:25,full:true},rewash:true});
const yveltalSafe=mkRow(baseTeam[1],1.34,0.83,{plus:'spa',minus:'atk',otherTaste:null,rewash:false});
const ranked=V.ranked419([giratinaConflict,yveltalSafe],true);
assert.deepEqual(ranked.top,[yveltalSafe],'rewash row must not enter top recommendations');
assert.deepEqual(ranked.rest,[giratinaConflict],'rewash row stays inspectable in rest');
assert.equal(V.best406([giratinaConflict,yveltalSafe],true),yveltalSafe);

const job={kind:'candy',taste:'atk',left:2,day:'2026-12-26',arg:'ghost',used:0};
const today=V.today453(job,now,12,90,[giratinaConflict,yveltalSafe],[],[yveltalSafe.key]);
assert.equal(today.best.x,yveltalSafe,'hero card picks safe upgrade instead of washing maxed taste');
assert.equal(today.skippedRewash.length,1);
assert.equal(today.skippedRewash[0].x,giratinaConflict);

const prio=V.priority444(job,now,12,90,[giratinaConflict,yveltalSafe],()=>[]);
assert.deepEqual(prio.keys,[yveltalSafe.key]);

// 5. Real G.bloc & G.candy end-to-end check: maxed blue Giratina-O & Rayquaza marked rewash, unfed Rayquaza marked trainable
const ids=[250,643,717,150,384,244,38601,637,72571,48701,382,483,589,716,485,638,639,647,68,534,620,214];
const mons=ids.flatMap((id,idx)=>[
  {u:'s-'+id,i:id,s:1,l:id===48701||id===384?100:92,r:id===48701||id===384?5:4,w:'box',td:idx+2,
    taste:id===48701||id===384?{h:'atk',up:{spa:25},sw:{},n:25}:{h:'def',up:{def:9.0377},sw:{},n:0}},
  {u:'n-'+id,i:id,s:0,l:88,r:3,w:'box',td:idx+1,taste:{h:'spd',up:{atk:9.0377},sw:{},n:0}}
]);
const snap={seed,mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const blocRes=G.bloc({kind:'bloc',day:'2026-12-26',arg:71,boss:71,taste:'all',used:0,left:2,snap},D);
const rayRow=blocRes.rows.find(r=>r.key==='384:1');
assert(rayRow,'384:1 present in bloc rows');
assert.equal(rayRow.rewash,true,'blue-maxed shiny Rayquaza flagged as rewash against Victreebel');
assert.deepEqual(rayRow.otherTaste,{k:'spa',v:25,full:true});
assert(!blocRes.focus453.includes('384:1'),'rewash Rayquaza excluded from auto joint focus');

const candyRes=G.candy({kind:'candy',day:'2026-12-26',arg:'ghost',used:0,left:2,snap},D);
const girRow=candyRes.rows.find(r=>r.key==='48701:1');
assert(girRow,'48701:1 present in ghost candy rows');
assert.equal(girRow.rewash,true,'blue-maxed shiny Giratina-O flagged as rewash in ghost candy factory');
assert.deepEqual(girRow.otherTaste,{k:'spa',v:25,full:true});

// Unfed Lv100 R5 shiny Rayquaza must NOT be flagged rewash, and deficit must clearly state missing red blocks
const snapUnfed=structuredClone(snap);
snapUnfed.mons.find(m=>m.u==='s-384').taste={h:'spa',up:{def:9.0377},sw:{},n:0};
const blocUnfed=G.bloc({kind:'bloc',day:'2026-12-26',arg:71,boss:71,taste:'all',used:0,left:2,snap:snapUnfed},D);
const rayUnfed=blocUnfed.rows.find(r=>r.key==='384:1');
assert(rayUnfed&&!rayUnfed.rewash,'unfed Lv100 R5 Rayquaza is trainable, not rewash');
assert.match(V.deficit564(rayUnfed),/^已满级满阶 · 缺吃红·辣×\d+$/);

console.log('PASS taste-guard564 / rewash guard, deficit labels, firstOnly parity, bloc & candy integration');
