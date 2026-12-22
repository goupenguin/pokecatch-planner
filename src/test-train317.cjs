'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const n of ['core','calc','cf','bloc','training140'])require('./'+n+'.js');
const D=Object.fromEntries(['species','moves','evo','bloc','live','taste'].map(k=>[k,require('./data/'+k+'.json')]));
PCC.setData(D);PCF.set(D.bloc,D.moves,D.species,D.evo);

assert.equal(D.taste.rules.MAX,25);
assert.equal(D.taste.by[383].up,'atk');
assert.equal(D.taste.by[382].up,'spa');

const groudon=(extra)=>({u:'g',i:383,s:1,w:'box',r:5,l:100,taste:{h:'spa',up:{atk:25}},...extra});
const rank5Max=groudon();
const rank5TasteLeft=groudon({u:'taste',taste:{h:'spa',up:{atk:10}}});
const rank4MaxTaste=groudon({u:'rank',r:4});
const rank5MaxLow=groudon({u:'lv',l:80});
const unrevealed=groudon({u:'unk',taste:null});
const pikachu={u:'pika',i:25,s:1,w:'box',r:5,l:100,taste:{h:'spa',up:{atk:25}}};

assert.equal(PCC.tastePlus(rank5Max),'atk');
assert.equal(PCC.tasteCap(rank5Max),true);
assert.equal(PCC.rank5MaxTaste(rank5Max),true);
assert.equal(PCC.cultivationRankSkip(rank5Max),true);
assert.equal(PCC.tasteCap(rank5TasteLeft),false);
assert.equal(PCC.cultivationRankSkip(rank5TasteLeft),false,'rank 5 with taste left stays');
assert.equal(PCC.rank5MaxTaste(rank4MaxTaste),false);
assert.equal(PCC.cultivationRankSkip(rank4MaxTaste),false,'rank below 5 with max taste stays');
assert.equal(PCC.cultivationRankSkip(rank5MaxLow),false,'rank 5 max taste below 100 still needs levels');
assert.equal(PCC.tasteCap(unrevealed),false);
assert.equal(PCC.cultivationRankSkip(unrevealed),false);
assert.equal(PCC.tastePlus(pikachu),'atk');
assert.equal(PCC.cultivationRankSkip(pikachu),true,'species without a guide still use the atk/spa fallback cap');

const board=[rank5Max,rank5TasteLeft,rank4MaxTaste,rank5MaxLow,unrevealed];
assert.deepEqual(board.filter(m=>!PCC.cultivationRankSkip(m)).map(m=>m.u),['taste','rank','lv','unk']);

const ids=[383,382,248,445,376,464,384];
const teamPool=ids.map((i,j)=>({
  u:j+1,i,s:true,w:'box',l:100,r:5,
  taste:{h:D.taste.by[i].up==='atk'?'spa':'atk',up:{[D.taste.by[i].up]:25}}
}));
assert(teamPool.every(m=>PCC.cultivationRankSkip(m)));
const picked=PCF.best(teamPool,'ground',()=>0.2,{quick:true,cand:12,maxDex:721,today:'2026-12-22'});
assert(picked?.team?.length,'factory battle picker still fills a team');
assert(picked.team.every(u=>teamPool.some(m=>m.u===u)));
assert(picked.team.some(u=>PCC.rank5MaxTaste(teamPool.find(m=>m.u===u))),
  'rank 5 max taste members remain eligible for factory battle teams');

const day=PCP.ugDate();
const snap={
  seed:{id:1,since:25},
  story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
  program8:{day,candy:'ground'},
  mons:[
    ...teamPool,
    {...rank5TasteLeft,u:8,l:90,r:4},
    {...rank4MaxTaste,u:9,l:100,r:4},
    {u:10,i:365,s:true,w:'box',l:80,r:3,taste:{h:'atk',up:{spa:8}}}
  ],
  under:{gems:{},slots:[]},
  travelTo:['kanto','kalos','hoenn'],
  items:{'rare-candy':30},
  dexShiny:[],
  dexCaught:[]
};
const job={kind:'candy',snap,day,arg:'ground',used:0,left:1,held:[],team:snap.mons.slice(0,6).map(m=>m.u)};
const before=JSON.stringify(snap);
let res;
try{res=PCInvest.calculate(job,Date.now()+8000)}catch(e){res={err:String(e.message||e),rows:[]}}
assert.equal(JSON.stringify(snap),before);
const recIds=new Set((res.rows||[]).map(r=>Number(r.u)));
for(const u of [1,2,3,4,5,6,7])assert(!recIds.has(u),'rank 5 max taste level 100 stays out of factory cultivation ranking');
if(Array.isArray(res.team)&&res.team.length)assert(res.team.some(u=>Number(u)<=7),'factory baseline team can still deploy rank 5 max taste members');
assert(snap.mons.filter(m=>m.u>=8).every(m=>!PCC.cultivationRankSkip(m)),'partial rank or taste members remain cultivation candidates');

const rows=require('./data/candy-best.json')[721];
const weekMons=[
  {u:21,i:382,s:true,w:'box',l:100,r:5,taste:{h:'atk',up:{spa:25}}},
  {u:22,i:365,s:true,w:'box',l:100,r:4,taste:{h:'atk',up:{spa:25}}},
  {u:23,i:484,s:true,w:'box',l:90,r:5,taste:{h:'atk',up:{spa:25}}},
  {u:24,i:64601,s:true,w:'box',l:100,r:5,taste:{h:'spa',up:{atk:12}}}
];
const week=PCF.week166(weekMons,rows,['ground'],'ground');
assert(!week.some(r=>r.m.u===21),'week training list skips rank 5 max taste level 100');
assert(week.some(r=>r.m.u===22),'rank 4 max taste stays on factory week training list');
assert(week.some(r=>r.m.u===23),'rank 5 max taste below 100 stays on factory week training list');
assert(!week.some(r=>r.m.u===24),'rank 5 level 100 stays off the 五阶满级 week list even if taste remains');
assert(!PCC.cultivationRankSkip(weekMons[3]),'rank 5 level 100 with taste left is still a cultivation candidate on taste boards');

console.log('PASS rank/taste helpers, cultivation skip, keep partial training, battle teams retain maxed members',res.err||('rows '+(res.rows||[]).length));
