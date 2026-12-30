'use strict';
// Explicit local receipt reconciliation. No raw input, team IDs or account
// metadata are printed. Stats available today may differ from the battle.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
global.self=global;
function reconcile(save,dir){
 const file=fs.realpathSync(save);
 assert(!file.startsWith(fs.realpathSync(path.resolve(__dirname,'..'))+path.sep));
 const bytes=fs.readFileSync(file),raw=JSON.parse(bytes);
 for(const f of ['combat-core569','core','calc','compute','bloc','cf'])require(path.join(dir,f+'.js'));
 const D={};
 for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])
   D[k]=require(path.join(dir,'data',k+'.json'));
 PCJ.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
 const s=PCP.slim(raw),sh=PCC.shinyCtx(s),bonus=m=>sh.bonus(m)||0;
 const all=new Map(s.mons.map(m=>[String(m.u),m]));
 const resolve=(last,n)=>{
   if(last.team?.length!==n||new Set(last.team.map(String)).size!==n)return;
   const a=last.team.map(u=>all.get(String(u)));
   return a.every(Boolean)?a:null;
 };
 const c=raw.candy?.last,b=raw.bloc?.last;
 const summary={candy:null,bloc:null};
 if(c?.got&&c.day&&c.type&&c.from===1&&Number.isInteger(c.floor)){
   const expected=PCF.predictRewards(c.floor);
   const delta=Object.fromEntries(Object.keys(expected).map(k=>[k,(c.got[k]||0)-expected[k]]));
   const out=summary.candy={actual:c.floor,delta,paired:null};
   const team=resolve(c,6);
   if(team){
     const opts={days:Array(12).fill(c.day),today:c.day,maxDex:PCF.maxDexFromSnap(s)};
     const replay=PCF.evalTeam(team,c.type,bonus,opts),next=PCF.nextPay108(c.floor,replay.floors);
     const raised=PCF.evalTeam(team.map(m=>({...m,l:100,r:5})),c.type,bonus,opts);
     out.paired={min:replay.lo,median:replay.med,max:replay.hi,actualMinusMedian:c.floor-replay.med,
       threshold:next.floor,hits:next.passes,fullTeamHits:raised.floors.filter(f=>f>=next.floor).length,
       modelDelta:raised.avg-replay.avg,n:replay.floors.length};
   }
 }
 if(b?.day&&b.boss&&b.taste&&Number.isInteger(b.step)){
   const rows=PCB.steps(b.taste);
   assert(b.step>=0&&b.step<rows.length);
   const cleared=rows.slice(1,b.step+1);
   const out=summary.bloc={actual:b.step,gotDelta:b.got-cleared.reduce((s,v)=>s+(v.g||0),0),
     rbDelta:b.rb-cleared.reduce((s,v)=>s+(v.rb||0),0),replay:null};
   const team=resolve(b,10),attempt=raw.bloc.runs;
   if(team&&raw.bloc.played===b.day&&[1,2].includes(attempt)&&PCB.legal(team)){
     const replay=PCB.todayResult(team,b.boss,b.taste,bonus,b.day,attempt);
     if(replay)out.replay={tier:replay.medStep,damageDelta:b.dmg-replay.dmg};
   }
 }
 assert(fs.readFileSync(file).equals(bytes));
 console.log(JSON.stringify(summary));
}
try{reconcile(process.argv[2],path.resolve(process.argv[3]||path.join(__dirname,'../chrome')))}
catch(e){console.error('Receipt check incomplete',e.name,e.stack?.match(/audit-settled222\.cjs:(\d+)/)?.[1]);process.exitCode=1}
