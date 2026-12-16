'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const dir=path.resolve(process.argv[2]),load=require('module').createRequire(dir+'/worker.js');
const now=Date.parse('2026-12-16T10:00:00+08:00');Date.now=()=>now;
global.self=global;
for(const k of ['core','calc','compute','cf','tower-engine','tower'])load('./'+k);
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story','wild','mega'].map(k=>[k,load('./data/'+k+'.json')]));
PCJ.setData(data);PCJ.setLate();PCF.set(data.bloc,data.moves,data.species,data.evo);
global.importScripts=file=>{if(file.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(load.resolve('./'+file),'utf8'))};
load('./worker');PCC.tick=()=>{};
const ids=Object.keys(data.ug.biomes.flooded.cand).map(Number).filter(id=>id<=721&&data.species.sp[id]).sort((a,b)=>Math.sin(a)-Math.sin(b)).slice(0,60);
const s={trainer:{id:1,since:1},adv:{chapter:90,unlocked:101,badges:['Maître Kalos']},team:[],mons:ids.map((id,i)=>({uid:'u'+i,id,level:100,rank:i%3+3,shiny:true})),under:{best:300,extra:3,day:PCP.ugDate(),sent:0,slots:[],used:{u0:1},next:['flooded','volcanic','crystal','dark']},lastTick:now};
const snap=PCP.slim(s),sh=PCC.shinyCtx(snap);
const cpu=()=>{const r=process.cpuUsage();return (r.user+r.system)/1000};
function test(k,f){
 const t=cpu(),r=f(),ms=cpu()-t;
 assert(r&&!r.err,k+' '+r?.err);
 const digest=crypto.createHash('sha256').update(JSON.stringify(r,(k,v)=>k==='ugSig'?undefined:v instanceof Map?[...v]:v)).digest('hex');
 console.log(JSON.stringify({k,ms,digest}));
}
for(let i=0;i<2;i++){
 test('ug'+i,()=>PCJ.run({k:'ugday',routeOnly:true},{...snap,money:i},'64'));
 test('raid'+i,()=>PCC.bossPlan(73821,snap.mons,sh,6,PCC.BOSSRULE.mega));
 test('candy'+i,()=>PCF.best(snap.mons,'rock',m=>sh.bonus(m),{maxDex:721,today:'2026-12-16'}));
 test('tower'+i,()=>PCT.run(snap,'2026-12-14',1));
 test('story'+i,()=>{
  const ch=45,target={...data.story.chapters[ch].gyms.at(-1),ch};
  const mons=Array.from({length:200},(_,i)=>({uid:'u'+i,id:1+i*47%721,level:35,rank:0,shiny:false}));
  const x=PCP.slim({trainer:{id:1,since:1},adv:{unlocked:ch,chapter:ch,badges:[]},team:mons.slice(0,6).map(m=>m.uid),mons});
  const p=PCC.storyPlan(x,target,PCC.shinyCtx(x));
  return [p.recTeam,p.recLevel,p.recOrder];
 });
}
