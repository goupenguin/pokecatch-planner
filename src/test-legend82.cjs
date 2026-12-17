const assert=require('node:assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(name=>[name,require('./data/'+name+'.json')]));
PCJ.setData(data);PCJ.setLate();
const ids=Object.keys(data.bloc.sp).map(Number).filter(i=>data.species.sp[i]&&(i<=721||PCC.isMegaForm(i)));
const run=(bid,t,mode)=>{
 const mons=ids.filter(i=>mode===1?i%7===1||i>70000:i%3!==1||i>70000).map(i=>({id:i,uid:'u'+i,level:mode===1?82+i%18:100,rank:mode===1?i%3:i%6,shiny:i%5===0}));
 const snap=PCP.slim({trainer:{id:'fixture',since:1},adv:{unlocked:101},mons});
 snap.elite={[bid]:{t,mcCaught:t>=0}};if(t<0)snap.elite={};
 const job={k:'boss',bid,size:6,rule:PCC.BOSSRULE.mega,noUps:1,splitAlt:1};
 const start=performance.now(),r=PCJ.run(job,snap,'test');
 const ms=performance.now()-start;
 assert.equal(r.team.length,6);
 const lookup=new Map(snap.mons.map(m=>[m.u,m])),team=r.team.map(u=>lookup.get(u));
 assert(PCC.teamLegal(team,job.rule));assert.equal(new Set(r.team).size,6);
 // Validate both independent 2,000-run streams used by raidReplay91.
 const verify=(out,members)=>{
   const runs=[7353323,9713291].map(trialSeed=>PCC.bossWin(bid,members,PCC.shinyCtx(snap),2000,{trialSeed}));
   for(const run of runs)assert.equal(run.trial.n,2000);
   assert.equal(out.trial.n,4000);assert.equal(out.win,(runs[0].trial.wins+runs[1].trial.wins)/4000);
 };
 verify(r,team);
 assert.equal(r.bossStage,bid+':'+(t<0?'initial':t===5?'capture':t+1));
 if(t===4&&mode===0){
   team[0].w="pension";
   const alt=PCJ.run({...job,k:"bossAlt"},snap,"test");
   assert.equal(alt.team.length,6);assert(!alt.team.includes(team[0].u));
   assert(PCC.teamLegal(alt.team.map(u=>lookup.get(u)),job.rule));
   verify(alt,alt.team.map(u=>lookup.get(u)));
 }
 console.log(JSON.stringify([bid,t,mode,r.win,r.trial.meanTurns,r.dealt,Math.round(ms),r.team]));
};
for(const mode of [0,1])for(const bid of PCJ.MEGA_RAID_IDS)for(const t of [-1,0,1,2,3,4,5])run(bid,t,mode);
