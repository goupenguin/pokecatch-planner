'use strict';
// Compare the same unmodified tables in both directions in a single process.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const fields=['hp','atk','def','spa','spd','spe'];
const changed=new Map([
  [184,[100,90,80,60,80,50]], [289,[150,100,100,60,65,60]],
  [308,[60,100,75,60,75,80]], [660,[85,95,77,50,77,78]]
]);
const file=process.env.PCP_PUBLIC_APP;
let official,client;
if(file){
  client=require('./client673.cjs').client(file).id;
  assert(['06354','0640'].includes(client));
  official=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win.Game;
  official.load();official.S.mons=[];official.S.adv={};
}
global.self=global;
const K=require('../chrome/combat-core569.js');
require('../chrome/core.js');require('../chrome/bloc.js');require('../chrome/calc.js');
const base=require('../chrome/data/bloc.json'),species=require('../chrome/data/species.json'),world=require('../chrome/data/wbstats.json');
const modern=client!=='06354',snap={client640:modern};
const tower=require('../chrome/tower.js').combatEngine432(Math,Date,modern).Game;
const b=K.bloc736(base,modern),totals=K.statTotal735(species.statTotal,modern),wb=K.wbStats735(world,modern);
const values=s=>fields.map(k=>s[k]);
for(const name of ['bloc','species','wbstats']){
  const read=dir=>fs.readFileSync(path.join(__dirname,'..',dir,'data',name+'.json'));
  assert(read('chrome').equals(read('src')),name+' mirror');
}
assert.deepEqual(Object.keys(tower.DEX),Object.keys(b.sp));
if(official)assert.deepEqual(Object.keys(official.DEX),Object.keys(b.sp));
const legacy=fs.readFileSync(path.join(__dirname,'../src/engine/engine-core.js'),'utf8');
const errors=[];
for(const [id,[stats]] of Object.entries(b.sp)){
  const expected=official?values(official.DEX[id].stats):changed.get(+id)||stats;
  if(changed.has(+id)){
    if(modern)assert.deepEqual(changed.get(+id),expected);
    const start=legacy.indexOf('{id:'+id+',name:');
    const statsText='stats:{'+fields.map((k,j)=>k+':'+base.sp[id][0][j]).join(',')+'}';
    if(start<0||!legacy.slice(start,start+300).includes(statsText))errors.push(id+' source');
  }
  if(!expected.every((v,i)=>v===stats[i]))errors.push(id+' bloc');
  if(!values(tower.DEX[id].stats).every((v,i)=>v===expected[i]))errors.push(id+' tower');
  if(totals[id]!==expected.reduce((a,v)=>a+v,0))errors.push(id+' total');
  // wbO falls back to the base form for a missing entry (Fairy Arceus).
  const row=wb[id]||wb[species.sp[id].b];
  if(row?.[0]!==expected[1]||row?.[1]!==expected[3])errors.push(id+' world boss');
}
assert.deepEqual(errors,[]);
for(const [table,view] of [[world,K.wbStats735],[species.statTotal,K.statTotal735],[base,K.bloc736]]){
  const next=view(table,true);
  assert.notEqual(next,table);
  for(const src of [table,next]){
    assert.equal(view(src,true),next);
    assert.equal(view(src,false),table);
  }
}
assert.equal(world[289][0],160);
assert.equal(K.wbStats735(world,true)[1],world[1]);
assert.deepEqual(K.wbStats735(world,true)[289],[100,60]);
const fixtures={species,live:require('../chrome/data/live.json'),xp:require('../chrome/data/xp.json')};
const mons=[289,149].map(i=>({i,u:'u'+i,s:0,w:'box',r:4,l:100,x:0,fav:0}));
const cached=PCC.smartCandyCache();
for(const flag of [false,true,false,true]){
  const s={client640:flag,items:{},mons,team:[],under:{gems:{}},story:{unlocked:100},travelTo:['kanto']};
  const expected=flag?[149,289]:[289,149];
  assert.equal(PCP.wildUses690(fixtures,0,s)(289).bst,flag?535:670);
  assert.deepEqual(cached(s,fixtures).promote.map(x=>x.id),expected);
  assert.deepEqual(PCC.candyPlan(s,{...fixtures,bloc:base}).promote.map(x=>x.id),expected);
  PCB.useClient736(s);
}
PCB.useClient736(snap);
PCB.set(base);PCB.setMoves(require('../chrome/data/moves.json'));
let count=0;
tower.sandbox(tower.freshState(),()=>{
  for(const id of changed.keys())for(const level of [1,61,100])for(const rank of [0,2,5])
  for(const sb of [-1,0,20])for(const taste of [null,{h:'atk',up:{spa:25}},{h:'spe',up:{def:7,spd:1}}]){
    const mon={uid:'f:1:1',id,level,rank,shiny:sb>=0,sb,taste};
    const m={i:id,l:level,r:rank,u:mon.uid,s:+mon.shiny,taste};
    const spec=values((official||tower).statsOf(mon));
    const row=PCB.templates403(71,[m],()=>sb/100).get(m);
    const label=JSON.stringify(mon);
    assert.deepEqual(values(tower.statsOf(mon)),spec,label);
    assert.deepEqual(values(row.st),spec,label);
    count++;
  }
});
console.log('PASS',Object.keys(b.sp).length,'forms,',count,'effective stats,',client||'local consistency');
