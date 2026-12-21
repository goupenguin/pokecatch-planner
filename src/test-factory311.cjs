'use strict';
global.self=global;
const assert=require('node:assert/strict'),fs=require('fs');
for(const f of ['core','calc','compute','cf'])require('./'+f);
const data=Object.fromEntries(['bloc','moves','species','evo','obtainable'].map(k=>[k,require('./data/'+k+'.json')]));
PCJ.setData(data);PCF.set(data.bloc,data.moves,data.species,data.evo);
const rows=require('./data/candy-best.json'),bonus=PCJ.theoSH().bonus;
const ideal=i=>{
  const physical=data.bloc.sp[i][0][1]>=data.bloc.sp[i][0][3];
  return {i,u:'T'+i,l:100,r:5,s:true,taste:{h:physical?'spa':'atk',up:{[physical?'atk':'spa']:25}}};
};
let count=0;
for(const dex of [386,493,649,721])for(const type of PCF.TYPES)for(const mode of ['all','obtainable']){
  const {ids,floors}=rows[dex][type][mode],team=ids.map(ideal);
  assert.equal(ids.length,6);assert(PCF.legal(team));
  assert(ids.every(i=>PCJ.ultimateIds(mode).includes(i)));
  const row=rows[dex][type][mode];
  assert.equal(floors.length,360);
  assert(row.mean>=row.base&&row.low>=row.baseLow);
  assert.equal(PCF.rewardScore(floors).mean,row.mean);
  assert.equal(Math.min(...Array.from({length:30},(_,i)=>PCF.rewardScore(floors.slice(i*12,i*12+12)).mean)),row.low);
  const day312='2026-12-21';
  assert.deepEqual(PCF.evalTeam(team,type,bonus,{maxDex:dex,today:day312,days:Array(12).fill(day312)}).floors,floors.slice(0,12));
  if(mode==='obtainable'){
    const day='2026-12-21',waves=[],safe=new WeakMap(),us=team.map(m=>PCF._ally(m,bonus));
    const safeStart=Math.min(...us.map(a=>PCF.safeStart311(a,safe,waves,day,type,dex)));
    for(const a of us)a.table176=[];
    const fast=Array.from({length:12},(_,i)=>PCF.run(us,day,type,{maxDex:dex,waves,safeStart,shift:i/12,sticky:i%2===0})).sort((a,b)=>a-b);
    assert.deepEqual(fast,PCF.evalTeam(team,type,bonus,{maxDex:dex,today:day,days:Array(12).fill(day)}).floors);
  }
  count++;
}
assert.equal(count,144);
assert(!PCF.legal([382,718,74451,445,49302,721].map(ideal)));
const trial=[382,718,74451,484,49302,721].map(ideal);
assert(PCF.legal(trial));
const a=PCF.evalTeam(trial,'fire',bonus,{maxDex:721});
trial[1]=ideal(464);
const b=PCF.evalTeam(trial,'fire',bonus,{maxDex:721});
assert.equal(PCF.rewardScore(a.floors).mean,PCF.rewardScore(b.floors).mean);
assert(PCF.teamScore(b.floors)>=PCF.teamScore(a.floors));
const app=fs.readFileSync(__dirname+'/app.js','utf8');
assert.equal(app.match(/const plannerNotes=\[\s*\['([^']+)'/)[1],require('./manifest.json').version);
console.log('PASS 144 factory teams, Zygarde tie, home release');
