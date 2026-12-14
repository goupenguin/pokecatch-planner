const fs=require('fs'),vm=require('vm'),path=require('path')
global.self=global;
const req=require('node:module').createRequire(path.resolve(__dirname,'worker.js'));
req('./core');req('./calc');req('./compute');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story'].map(k=>[k,req('./data/'+k+'.json')]));
PCJ.setData(data);
global.importScripts=file=>{if(file.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(req.resolve('./'+file),'utf8'))};
const assert=require('node:assert/strict');
req('./worker');
const long=(...args)=>PCC.verifyStory(...args,{n:500,offset:50001});
PCC.tick=()=>{};

const mons=[6,9,3,25,18,12,1,7,43,69,60,54].map((id,i)=>({uid:'u'+i,id,level:i<6?24:12,rank:0}));
const snap=PCP.slim({trainer:{id:1,since:1},adv:{unlocked:6,chapter:0,badges:[]},team:mons.slice(0,6).map(m=>m.uid),mons});
const target={...data.story.chapters[0].gyms[0],ch:0};
const p=PCC.storyPlan(snap,target,PCC.shinyCtx(snap));
assert(p.ready&&p.ready.recLevel.extra===0&&p.recLevel.average<p.ready.recLevel.average);
for(const row of [p,p.ready]){
 const g=row.recLevel;
 const replay=long(target,snap,row.recTeam,g.levels,p.autoSwitch,.8);
 console.log(g.average,g.extra,replay);
 assert(g.verified.win>=.8&&replay.n===500&&replay.win>=.8);
}

const away={...snap,mons:[...snap.mons,{...snap.mons[0],w:'under0'},{...snap.mons[1],w:'pen'}]};
assert(!PCC.storyRoster(away).pool.some(m=>['u0','u1'].includes(m.u)));
