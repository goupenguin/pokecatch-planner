'use strict';
// node tests/sugar481.test.cjs [12|32]
// Compare every legal single change on the same simulated roster.
// No disk cache, browser, network or user data. Git reads excluded from timings.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const vm=require('node:vm'),assert=require('node:assert/strict'),now=()=>performance.now();

function sandbox(files){
 const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
 const load=f=>{assert.ok(Object.hasOwn(files,f),f);vm.runInContext(files[f],ctx,{filename:f})};
 Object.assign(ctx,{self:ctx,onmessage:null,performance,console,structuredClone,CustomEvent,Event,AbortController,setTimeout,clearTimeout,
 importScripts:(...fs)=>fs.forEach(load),fetch:async f=>({ok:true,json:async()=>JSON.parse(files[f])})});
 return {ctx,load};
}
if(!isMainThread){
 const {file,files}=workerData,{ctx,load}=sandbox(files);
 ctx.postMessage=data=>parentPort.postMessage(data);
 load(file);
 parentPort.on('message',data=>ctx.onmessage({data}));
}else main().catch(e=>{console.error(e);process.exit(1)});
async function main(){
 const cores=6;
 const root=process.env.PCP_ROOT726||__dirname+'/../chrome';
 const read=f=>require('node:fs').readFileSync(root+'/'+f,'utf8');
 const assets=list=>Object.fromEntries(list.split(' ').map(f=>[f,read(f)]));
 const candy=assets('candy-worker.js turn-order.js combat-core569.js engine-data570.js candy-engine.js');
 const files=assets('core.js calc.js cf.js graduation403.js grad-view403.js');
 const {ctx,load}=sandbox(files);
 ctx.navigator={hardwareConcurrency:cores};
 Object.keys(files).forEach(load);
 const {PCGraduate:G,PCGraduateView:V,PCF:F,PCC}=ctx;
 const D=Object.fromEntries('species bloc evo moves live taste whole403 shortlist403'.split(' ').map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
 PCC.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
 const mons=[483,716,64601,486,382,471,365,144,638,639,640,647].map((i,j)=>({u:'unit-'+j,i,s:0,l:j<6?95:5,r:j<6?4:0,w:'box'}));

 const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
 const job={kind:'candy',day:'2026-12-25',arg:'dragon',used:0,left:2,snap};
 const input=G.candy(job,D);
 const sig=t=>t.map(m=>m.u+'/'+m.l+'/'+m.r).join(',');
 async function run(n,trialTeams){
  const seen=new Set(),start=now();
  const makeWorker=file=>{
   const w=new Worker(__filename,{workerData:{file,files:candy}});
   const port={terminate:()=>w.terminate(),postMessage(data){
    const id=sig(data.experiment.mons);assert(!seen.has(id));seen.add(id);w.postMessage(data);
   }};
   w.on('message',data=>{if(data.t==='fail')throw Error(JSON.stringify(data));port.onmessage?.({data})});
   return port;
  };
  const out=await V.replay416(job,input,n,{trialTeams,refine448:true,joint453:true,makeWorker,signal:new AbortController().signal,valid:()=>true});
  console.log(n,trialTeams?'oracle':'path',seen.size,Math.round(now()-start),'ms');
  return {out,seen};
 }
 const depth=Number(process.argv[2]||12);assert([12,32].includes(depth));
 for(const n of [depth]){
  const {out,seen}=await run(n);
  const base=out.rows[0],all=[{team:base.team}],groups=[];
  const singles=input.rows.filter(x=>x.can&&!x.modeled);
  const get=x=>out.rows.find(r=>r.keys?.join()===x.key);
  for(const x of singles){
   const m=get(x).team.find(a=>a.u===x.now.u);
   assert(m&&m.r===5&&m.l===100);
   const six=[];
   for(let i=0;i<6;i++){
    const team=base.team.slice();team[i]=m;
    if(!F.legal(team))continue;
    const back=team.slice();back[i]=x.now;assert(F.legal(back));
    const r={team,slot:i+1},control={team:back};
    all.push(r,control);six.push({r,control});
   }
   groups.push({x,six});
  }
  const unique=new Map();
  for(const r of all)if(!unique.has(sig(r.team)))unique.set(sig(r.team),r);
  await run(n,Array.from(unique.values()));
  for(const r of all)Object.assign(r,unique.get(sig(r.team)));
  assert.equal(base.reward,all[0].reward);assert.equal(base.score,all[0].score);
  console.log('anchor',base.team.map(m=>m.i).join(','),base.score,base.reward);
  const oracle=[];
  for(const {x,six} of groups){
   const got=get(x);
   for(const {control} of six)assert(F.compareSettled450(base,control)>=0);
   const {r,control}=six.reduce((a,b)=>F.compareSettled450(b.r,a.r)>0?b:a);
   const better=F.compareSettled450(r,got)>0;
   oracle.push({i:x.i,reward:r.reward,score:r.score});
   console.log(x.key,six.map(({r,control})=>[r.slot,seen.has(sig(r.team))&&seen.has(sig(control.team))?'+':'-',r.reward,r.score].join('/')).join(' '),'pick',got.reward,got.score,'best',r.slot,better);
   assert(six.every(({r,control})=>seen.has(sig(r.team))&&seen.has(sig(control.team)))&&!better);
  }
  assert.equal(unique.size,31);
  assert.equal(groups.filter(g=>g.six.length===6).length,2);
  const rank=V.ranked419(singles.map(x=>({...x,baseline:base,after:get(x)})),true);
  // Compare against the independent measured substitutions above. Old rankings
  // predate the native tie order and cannot be used as current payout data.
  assert.equal(oracle.length,8);
  assert(oracle.every(r=>r.reward>base.reward&&r.score>base.score));
  oracle.sort((a,b)=>b.reward-a.reward||b.score-a.score||a.i-b.i);
  assert.equal(rank.top.map(x=>x.i).join(','),oracle.map(x=>x.i).join(','));
  console.log('PASS',n,'all legal substitutions and controls',rank.top.map(x=>x.key).join(','));
 }
}
