'use strict';
// Exercise the same ordering as evtworker.js. setData may build a separate
// stat view BEFORE PCB selects its move table. Loading the raw source alone
// never covers the packed aliases used by the distributed extension.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {packedTables765}=require('../scripts/classic-build.cjs');
const ext=path.resolve(process.env.EXT905||'chrome');
const read=name=>fs.readFileSync(path.join(ext,name),'utf8');
const source=fs.readFileSync('chrome/data/bloc.json','utf8');
const packed=process.env.EXT905?read('data/bloc.json'):
  packedTables765(new Map(['bloc','ug','boss'].map(name=>['data/'+name+'.json',read('data/'+name+'.json')]))).extensions['data/bloc.json'];
assert.equal(JSON.parse(packed).bestRefs879,1);
const day='2027-01-02',now=Date.parse(day+'T10:26:00+08:00');
const teams=[382,409,408,697,383,73831,484,185,73821,248,149,131,130,473,306,76];
const mons=teams.flatMap((i,n)=>[0,1].map(s=>({i,u:String(n*2+s),l:95+n%6,r:4+n%2,s,w:'box'})));
const base={mons,seed:{id:'test-905',since:9},dexCaught:teams,dexShiny:teams,story:{chapter:83,unlocked:101},
  bossN:1,items:{},under:{slots:[]},bloc:{runs:0},eventTeams:{bloc:mons.slice(0,10).map(m=>m.u)}};
function create(input){
  const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(ctx,{console,structuredClone,Date:class extends Date{static now(){return now}},performance});
  const script=name=>vm.runInContext(read(name),ctx,{filename:name});
  let receipt;
  Object.assign(ctx,{self:ctx,importScripts:(...names)=>names.forEach(script),onmessage:null,
    postMessage:m=>{if(m.t!=='progress')receipt=structuredClone(m)},
    fetch:async file=>({ok:true,json:async()=>JSON.parse(file==='data/bloc.json'?input:read(file))})});
  script('evtworker.js');
  return async(boss,taste,used,modern,roster=base,expected=10)=>{
    receipt=null;
    await ctx.onmessage({data:{base:'data/',graduate403:true,kind:'bloc',t:'run',day,arg:boss,taste,used,left:2-used,
      picks:[],snap:{...roster,client640:modern,client641:modern}}});
    assert.equal(receipt?.t,'done',[boss,taste,modern,receipt?.err].join('/'));
    const team=receipt.res.now.team;
    assert.equal(team.length,expected,'available slots in '+roster.mons.length+'-member box');
    assert.equal(new Set(team.map(m=>String(m.u))).size,expected);
    for(const m of team)assert(roster.mons.some(x=>x.u===m.u&&x.i===m.i&&!!x.s===!!m.s&&!/^under|^pension/.test(x.w)));
    assert.equal(receipt.res.now.runs.length,2-used);
    assert(ctx.PCB.legal(receipt.res.now.team));
    return receipt.res;
  };
}
(async()=>{
  const raw=create(source),bundle=create(packed);
  const bosses=process.argv.includes('--all')?Object.keys(JSON.parse(source).bosses).map(Number):[631,71];
  let tested=0;
  for(const boss of bosses)for(const [taste,used] of [['all',0],['atk',1]]){
    assert.deepEqual(await bundle(boss,taste,used,true),await raw(boss,taste,used,true));
    tested++;
  }
  for(const modern of [false,true]){
    assert.deepEqual(await bundle(631,'all',1,modern),await raw(631,'all',1,modern));
    tested++;
  }
  // The strongest 36 can be mutually exclusive. Keep the ranked search
  // small, but use the remaining eligible members to fill real vacancies.
  const specimen=(i,u,level=88,shiny=0,w='box')=>({i,u:String(u),l:level,s:shiny,r:3,w});
  const mega=Array.from(require('../chrome/combat-core569.js').EV_MEGA);
  const samples=[
    Array.from({length:240},(_,i)=>specimen([1,4,7,65,130,149,3,6,9][i%9],i,88,+(i%7===0))),
    [...mega.map((id,n)=>specimen(id,n,100)),...Array.from({length:16},(_,i)=>specimen(i+10,'b'+i,42))],
    [specimen(70091,0,100),specimen(9,1),specimen(9,2,88,1),...Array.from({length:8},(_,i)=>specimen(i+15,i+3,43))],
    [specimen(130,0),specimen(130,1,88,1),specimen(130,2),specimen(9,3,100,0,'pension'),specimen(4,4,90,1,'under1')]
  ];
  for(const [i,box] of samples.entries()){
    const state={...base,mons:box,dexCaught:box.map(m=>m.i),dexShiny:box.filter(m=>m.s).map(m=>m.i),eventTeams:{}};
    const expected=i===3?2:10;
    const actual=await bundle(631,'all',0,true,state,expected);
    assert.deepEqual(actual,await raw(631,'all',0,true,state,expected));
    for(const row of actual.now.team)assert(!['under1','pension'].includes(row.w));
    console.log('PASS BLOC906',box.length,'available team',expected);
  }
  console.log('PASS BLOC905',bosses.length,'bosses,',tested,'packed / source pairs, teams, moves, prizes and training recommendations');
})().catch(e=>{console.error(e);process.exitCode=1});
