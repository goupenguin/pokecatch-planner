'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,file),'utf8');
const app=read('../dist/'+(process.env.PCP_PUBLIC510||'public509-app.js'));
function part(start,end){
 const i=app.indexOf(start),j=app.indexOf(end,i);
 assert(i>=0&&j>i,start);
 return app.slice(i,j);
}
const native={};
const code=[part('a.POKEDEX=[',',a.I18n='),part('a.DAYTIME=',',a.SaveWire='),part('function(){const t=a.CONFIG,r={};for(const h of a.POKEDEX)',',a.Mega='),part('a.Tower=function(){',',a.CandyRun=')].join(',');
vm.runInNewContext(code,{a:native,e:x=>x,fr:()=>{},ys:()=>{},Date:class extends Date{static now(){return 1797249600000}}},{timeout:5000});
global.self=global;
require('../chrome/core.js');
require('../chrome/tower-engine.js');
const local={createTowerEngine:global.createTowerEngine};
let source=read('../chrome/tower.js').replace(/\r\n/g,'\n');
vm.runInNewContext(source.replace('function stateOf(', 'root.stateOf=stateOf; function stateOf('),local);
const week=native.Tower.weekKey(),lastTick=Date.parse(week+'T12:00Z');
const {engine}=local.PCT.trainingSession({lastTick},week);
const plain=x=>JSON.parse(JSON.stringify(x));
let checks=0,failures=0;
const unique=Object.values(native.Game.DEX).filter(x=>x.unique).map(x=>x.id);
console.log('native unique',unique);
function compare(name,box,under=[],pension=[],link=null){
 const mon=(row,i,where)=>{
  const [id,level=50,shiny=false,rank=0,props={}]=Array.isArray(row)?row:[row];
  assert(native.Game.DEX[id]&&engine.Game.DEX[id],String(id));
  return {uid:where+i,id,level,shiny,rank,...props};
 };
 const raw={mons:box.map((x,i)=>mon(x,i,'b')),lastTick,link,
  under:{slots:[{mons:under.map((x,i)=>mon(x,i,'u'))}]},
  pension:{mons:pension.map((x,i)=>({mon:mon(x,i,'p')}))}};
 const snap=PCP.slim(raw,{});
 const state=Object.assign(native.Game.freshState(),structuredClone(raw));
 for(const m of [...raw.mons,...raw.under.slots[0].mons,...raw.pension.mons.map(x=>x.mon)])
  if(m.shiny)state.dex[m.id]={caught:1,shiny:true};
 snap.dexShiny=Object.keys(state.dex).map(Number);
 function observe({Game,Tower},s){
  return Game.sandbox(s,()=>{
   s.adv={tower:{back:100}};
   const run=Tower.newRun(),roster=plain(run.mons),teams=[];
   for(const floor of [1,2,7,14,25,35,50,105]){
    run.floor=floor;
    for(const m of run.mons)delete m.hp;
    const plate=run.mons.find(m=>m.forms);
    if(plate)plate.id=plate.forms[floor%plate.forms.length];
    for(let i=-1;i<run.mons.length;i++){
     if(i>=0)run.mons[i].hp=0;
     teams.push([floor,i,Tower.levelOf(floor),Tower.fit(),Tower.left(),...Tower.team()]);
    }
   }
   return {roster,teams};
  });
 }
 const expected=observe(native,state),actual=observe(engine,local.stateOf(engine,snap));
 if(JSON.stringify(actual.roster)!==JSON.stringify(expected.roster)){
  console.error(name,'native/local roster',expected.roster.map(m=>m.id),actual.roster.map(m=>m.id),
   'fit/left/team',expected.teams[0].slice(3),actual.teams[0].slice(3));
  failures++;
  return;
 }
 assert.deepEqual(actual.roster,expected.roster,name+' roster');
 for(const [i,row] of expected.teams.entries())assert.deepEqual(actual.teams[i],row,name+' team '+i);
 checks+=expected.teams.length;
 console.log(name,expected.roster.map(m=>m.src+'='+m.id).join(' '),expected.teams[0].slice(3));
 return expected;
}
compare('species',[25,[25,50,true],[6,55],[6,60,true],17201,90025,150]);
compare('unique',unique);
compare('mega',[6,70061,70062,70031,3,[70061,52,true]]);
compare('forms',[386,38601,38602,38603,479,47901,47905]);
compare('plates',[49317,493,49302,[49316,60,true],150,151]);
compare('locations',[1,2],[3,[4,55,true],[5,60,false,0,{lent:true}],6],[7,8,9]);
compare('link',[1,[2,50,false,0,{reg:'kanto2'}]],[[3,60,false,0,{reg:'johto'}],4],[],{to:'johto',side:'from'});
compare('levels',[[1,39],[2,40],[3,60],[4,61],[5,61],[6,62],[7,100],[8,55],[9,65],[10,61]]);
compare('dedup-before-ko',[[25,45],[25,100,true],[6,60],[6,61],1,2,3,4,5,7,8,9]);
assert.equal(failures,0,'roster discrepancies');
console.log('PASS',checks);
