'use strict';
// Run offline. PCP_PUBLIC_APP may point at the reviewed 0.6.40 application.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {createHash}=require('node:crypto');
const fields=['hp','atk','def','spa','spd','spe'];
const changed=new Map([
  [184,[100,90,80,60,80,50]], [289,[150,100,100,60,65,60]],
  [308,[60,100,75,60,75,80]], [660,[85,95,77,50,77,78]]
]);
const file=process.env.PCP_PUBLIC_APP;
let official;
if(file){
  assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    '89f6c77a6ff3642bef1512f3d337ff2ad76332e9aac483d473001febdae752c1','expected the reviewed 0.6.40 client');
  official=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win.Game;
  official.load();official.S.mons=[];official.S.adv={};
}
global.self=global;
require('../chrome/core.js');require('../chrome/bloc.js');
const tower=require('../chrome/tower.js').combatEngine432().Game;
const b=require('../chrome/data/bloc.json'),species=require('../chrome/data/species.json'),wb=require('../chrome/data/wbstats.json');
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
    assert.deepEqual(changed.get(+id),expected);
    const start=legacy.indexOf('{id:'+id+',name:');
    const statsText='stats:{'+fields.map((k,j)=>k+':'+expected[j]).join(',')+'}';
    if(start<0||!legacy.slice(start,start+300).includes(statsText))errors.push(id+' source');
  }
  if(!expected.every((v,i)=>v===stats[i]))errors.push(id+' bloc');
  if(!values(tower.DEX[id].stats).every((v,i)=>v===expected[i]))errors.push(id+' tower');
  if(species.statTotal[id]!==expected.reduce((a,v)=>a+v,0))errors.push(id+' total');
  // wbO falls back to the base form for a missing entry (Fairy Arceus).
  const row=wb[id]||wb[species.sp[id].b];
  if(row?.[0]!==expected[1]||row?.[1]!==expected[3])errors.push(id+' world boss');
}
assert.deepEqual(errors,[]);
PCB.set(b);PCB.setMoves(require('../chrome/data/moves.json'));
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
console.log('PASS',Object.keys(b.sp).length,'forms,',count,'effective stats,',official?'client 0.6.40':'local consistency');
