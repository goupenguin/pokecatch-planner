'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;require('../chrome/core.js');
const src=fs.readFileSync('chrome/game.js','utf8');
const i=src.indexOf('let lastRead535=null;'),j=src.indexOf('const fresh8=',i);
assert(i>0&&j>i);
const day=PCP.ugDate();
const state={trainer:{id:498,since:651},adv:{chapter:2,unlocked:15},team:[1,2],fl:{day,used:{},copies:{}},
  dex:{1:{caught:1},2:{shiny:true}},under:{day,sent:0,slots:[],next:['flooded'],used:{}},
  mons:Array.from({length:800},(_,k)=>({uid:k+1,id:1+k%149,level:70,xp:0,shiny:k%17===0}))};
let raw=JSON.stringify(state),reads=0,parses=0,programs=0;
const take=()=>{reads++;return raw};
const code=src.slice(i,j)+';return read8';
const build=()=>Function('PCP','JSON','rawSave','program8','undergroundSnap106',code)(
  PCP,{parse:v=>{parses++;return JSON.parse(v)}},take,force=>{assert(force);programs++},x=>x);
const get=build(),fresh=()=>PCP.slim(PCP.unpack(JSON.parse(raw)));
function compare(){
  const a=get(),b=fresh();
  for(const k of ['mons','dexCaught','dexLost','dexNormal','dexHere','dexShiny','seed','eventTeams','under','story','bossNight'])
    assert.deepEqual(a[k],b[k],k);
  return a;
}
for(let k=0;k<16;k++)compare();
assert.equal(parses,1);assert.equal(reads,16);assert.equal(programs,16);
state.mons[799].level++;state.fl.used['f:demo:a']=1;
raw=JSON.stringify(state);
const b=compare();assert.equal(b.mons.at(-1).l,71);assert.equal(b.ugLend440.counts[PCP.inputHash('demo')],1);
state.trainer.id++;state.dex[47]={shiny:true};state.eventTeams={'under:0':[3,4,5]};raw=JSON.stringify(state);
assert(compare().dexShiny.includes(47));assert.equal(parses,3);build()();assert.equal(parses,4);
state.adv.battle={kind:'wild',enemies:[{id:47,shiny:true}]};raw=JSON.stringify(state);
assert.throws(get,/野生异色/);
raw=null;assert.throws(get,/等待读档/);
console.log('PASS batch 16 reads, one roster decode, 16 day checks, changes, owner and live shiny');
raw=JSON.stringify({...state,adv:{chapter:2,unlocked:15}});
const bench=fn=>{const t=performance.now();for(let k=0;k<32;k++)assert.equal(fn().mons.length,800);return performance.now()-t};
bench(get);bench(fresh);
const times=[[],[]];
for(let i=0;i<5;i++)for(const mode of i%2?[0,1]:[1,0])times[mode].push(bench(mode?build():fresh));
console.log('median 32 reads 800',times.map(x=>x.sort((a,b)=>a-b)[2].toFixed(2)).join(' -> '));
