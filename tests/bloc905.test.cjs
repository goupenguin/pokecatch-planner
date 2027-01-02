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
  return async(boss,taste,used,modern)=>{
    receipt=null;
    await ctx.onmessage({data:{base:'data/',graduate403:true,kind:'bloc',t:'run',day,arg:boss,taste,used,left:2-used,
      picks:[],snap:{...base,client640:modern,client641:modern}}});
    assert.equal(receipt?.t,'done',[boss,taste,modern,receipt?.err].join('/'));
    assert.equal(receipt.res.now.team.length,10);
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
  console.log('PASS BLOC905',bosses.length,'bosses,',tested,'packed / source pairs, teams, moves, prizes and training recommendations');
})().catch(e=>{console.error(e);process.exitCode=1});
