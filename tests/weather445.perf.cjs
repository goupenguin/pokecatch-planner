'use strict';
// Measure identical local projections. Only the DOM and worker bindings are replaced.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/reminders.js');
const rules=require('../chrome/data/live.json'),key='pidgeotite',bid=70181;
const at=PCP.nextMegaHour(key,Date.parse('2026-12-22T12:10:03+08:00'))+120000;
function build(source){
 const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i,a);return source.slice(i,j)};
 let odds=0;
 const api={...PCP,chapterOdds441(...a){odds++;return PCP.chapterOdds441(...a)}};
 const clock={now:()=>at},code=cut('  let LEG={},legOwner201=', '  function legSimAsk(')+cut(source.includes('  function legProfile658(')?'  function legProfile658(':'  function raidCapture441(','  function legLines(')+cut('  let rules441=',"  for(const event of ['pcp-save-ready'");
 const create=new Function('PCP','PCR','LIVE','Date',String.raw`
 const window={},localStorage={getItem(){},setItem(){}},node=()=>({style:{},dataset:{},remove(){this.isConnected=false},firstChild:{nextElementSibling:{}},lastChild:{setAttribute(){},removeAttribute(){}},insertBefore(){},isConnected:true});
 const line={prepend(el){el.parentNode=this},querySelector(){return {appendChild(){}}}};
 const navigator={onLine:true},document={querySelector:()=>line,createElement:node};
 const MEM={},MEMSUB=[],qs588=()=>line,conflict103=()=>false,syncInFlight578=()=>false,tabOwner={blocked:false};
 const Event=class {};
 let S,saveSnapshot={readAt:Date.now()},paused=false,hadZone201=false,boss201,mini201,tickBoss441;
 const parsedSave=()=>S,snapshot20=()=>saveSnapshot,show306=()=>{},drop306=()=>{};
 `+code+';return {run(s){S=s;bossLive201()},text(){const head=boss201?.firstChild;return head?.nextElementSibling.textContent||head?.textContent}}');
 return ()=>{odds=0;return {...create(api,PCR,rules,clock),calls:()=>odds}};
}
const previous=build(cp.execFileSync('git',['show',(process.argv[2]||'cee36f1')+':chrome/game.js'],{encoding:'utf8',maxBuffer:4e6,windowsHide:true}));
const current=build(fs.readFileSync('chrome/game.js','utf8'));
const sample=n=>({adv:{zone:{id:9000000+bid,mch:key,foe:bid},battle:{megaRaid:key,enemies:[{id:bid,hp:1,maxHp:10}]}},lastTick:at,trainer:{},stats:{battles:n},mega:{r:{[key]:n},dry:{[key]:{n:29,s:9}}}});
const snapshots=Array.from({length:1000},(_,i)=>sample(i+1));
function run(factory,mode){
 let f=factory();
 const start=process.hrtime.bigint();
 let calls=0;
 for(let i=0;i<snapshots.length;i++){
   if(mode==='cold')f=factory();
   f.run(snapshots[mode==='repeat'?0:mode==='mixed'?Math.floor(i/5):i]);
   if(mode==='cold')calls+=f.calls();
 }
 return {ms:Number(process.hrtime.bigint()-start)/1e6,calls:calls||f.calls(),text:f.text()};
}
for(const k of ['cold','repeat','mixed','changed']){
 const samples=[[],[]];
 let pair;
 for(let i=0;i<13;i++){
   pair=[];
   for(const ix of i%2?[0,1]:[1,0]){
     const row=run([previous,current][ix],k);pair[ix]=row;
     if(i>=4)samples[ix].push(row.ms);
   }
   assert.match(pair[0].text,/超级团战.*剩余体力 10%/);
   assert.equal(pair[0].text,pair[1].text);
   assert.equal(pair[0].calls,1000);assert.equal(pair[1].calls,k==='repeat'?1:k==='mixed'?200:1000);
 }
 const [a,b]=samples.map(x=>x.sort((a,b)=>a-b)[4]);
 console.log(k,'calls',pair[0].calls,'->',pair[1].calls,'median ms',a.toFixed(3),'->',b.toFixed(3),'ratio',(b/a).toFixed(3));
}
