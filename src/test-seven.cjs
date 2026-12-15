const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
global.self=global;
global.importScripts=(...names)=>{for(const n of names)if(n.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(__dirname+'/giant-engine.js','utf8'));else require('./'+n)};
global.fetch=async n=>({ok:true,json:async()=>require('./'+n)});
require('./worker');
const edges=[[1,4,100],[1,5,95],[2,4,99],[2,6,10],[3,7,25]].map(([at,formId,value])=>({at,formId,value}));
assert.deepEqual(PCP.assign(edges).map(x=>x.formId),[5,4,7]);
const mons=[6,9,3,25,18,12,1,7,43,69,60,54].map((id,i)=>({uid:'u'+i,id,level:i<6?24:12,rank:0}));
const snap=PCP.slim({trainer:{since:36,id:'sim'},adv:{chapter:0,unlocked:101,nodes:[],badges:[]},wildN:0,autoSwitch:true,team:mons.slice(0,6).map(x=>x.uid),mons});
const cs=require('./data/story.json').chapters,targets=cs.filter(x=>x.reg==='kanto').flatMap(c=>c.gyms.map(g=>({...g,ch:c.i,reg:c.reg,league:c.league,badges:cs.slice(0,c.i).flatMap(a=>a.gyms.map(k=>k.badge)).filter(Boolean)})));
const queue={items:[]};
async function run(kind,more={}){
 let result;
 global.postMessage=m=>{if(m.t==='fail')throw Error(m.err);if(m.t==='sevenDone')result=m.result};
 const t=performance.now();
 await onmessage({data:{t:'seven',kind,snap,base:'data/',queue,targets,...more}});
 console.log(kind,Math.round(performance.now()-t),result.rows?.length,result.trials?.length);
 assert(performance.now()-t<30000);
 return result;
}
(async()=>{
 const a=await run('flash');
 assert(a.rows.length&&new Set(a.rows.map(r=>r.at)).size===a.rows.length);
 const q=PCP.appendPlan(queue,snap,require('./data/wild.json'),a.rows).q;
 assert.equal(q.items.length,a.rows.length);
 assert.equal(PCP.appendPlan(q,snap,require('./data/wild.json'),a.rows).added,0);
 const f=await run('duel',{team:snap.team,levels:snap.team.map(()=>24),target:targets[0]});
 assert.equal(f.trials.length,2*snap.team.length);
 const r=await run('route',{targets:targets.slice(0,3)});
 console.log(r.rows.map(x=>[x.leader,x.pass,x.extra,x.win]));
 assert(r.rows[0].pass);
 const league=targets.filter(x=>x.league);
 const high={...snap,mons:snap.mons.map(m=>({...m,l:100}))};
 const leagueRun=await run('route',{targets:league,snap:high});
 assert(leagueRun.rows.length>1);
 assert(leagueRun.rows.every(x=>x.league&&JSON.stringify(x.members)===JSON.stringify(leagueRun.rows[0].members)));
 console.log('league',leagueRun.rows.length);
})().catch(e=>{console.error(e);process.exitCode=1});
