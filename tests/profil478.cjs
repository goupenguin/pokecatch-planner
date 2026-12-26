'use strict';
// node tests/profil478.cjs [repetitions] [cores] [mons]
// No disk cache, browser, network or user data. Git reads excluded from timings.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const vm=require('node:vm'),assert=require('node:assert/strict'),now=()=>performance.now();
const ref=process.env.PCP_PROFILE_REF||'63e8c79';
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
 const reps=+(process.argv[2]||3),cores=+(process.argv[3]||8),size=+(process.argv[4]||44);
 const read=f=>ref==='WORKTREE'?require('node:fs').readFileSync(__dirname+'/../chrome/'+f,'utf8'):require('node:child_process').execFileSync('git',['show',ref+':chrome/'+f],{cwd:__dirname,encoding:'utf8',maxBuffer:32<<20});
 const assets=list=>Object.fromEntries(list.split(' ').map(f=>[f,read(f)]));
 const evt=assets('evtworker.js calc.js bloc.js cf.js core.js graduation403.js data/species.json data/evo.json data/bloc.json data/moves.json data/live.json data/taste.json data/whole403.json data/shortlist403.json');
 const candy=assets('candy-worker.js turn-order.js candy-engine.js'+(ref==='WORKTREE'?' engine-data570.js':''));
 const files=assets('core.js cf.js graduation403.js grad-view403.js');
 files['grad-view403.js']=files['grad-view403.js'].replace('function screen(box,res,job,api){','function screen(box,res,job,api){return report(res,api);');
 files['grad-view403.js']=files['grad-view403.js'].replace('const combo=plan.joint453();','markJoint();const combo=plan.joint453();');
 class Box{
  dataset={};style={};isConnected=true;
  append(){} replaceChildren(){} replaceWith(){} removeEventListener(){} addEventListener(){}
  querySelector(q){return q==='[data-status403]'?new Box():null}
 }
 const ids=[483,716,64601,486,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821];
 const mons=Array.from({length:size},(_,j)=>({u:'unit-'+j,i:ids[j>>1]||1+((j>>1)%700),s:j%2,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}}));
 const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
 console.log({ref,reps,cores,size});
 for(let i=0;i<reps;i++){
  const {ctx,load}=sandbox(files),db={},store={async get(keys){return structuredClone(Object.fromEntries([].concat(keys).filter(k=>k in db).map(k=>[k,db[k]])))},async set(obj){Object.assign(db,structuredClone(obj))}};
  Object.assign(ctx,{document:{createElement:()=>new Box(),addEventListener(){}},navigator:{hardwareConcurrency:cores},browser:{storage:{local:store}}});
  Object.keys(files).forEach(load);
  const job={t:'run',kind:'candy',day:ctx.PCP.ugDate(),arg:'dragon',used:0,left:2,snap};
  let stats,t,resolve,phase,expected;
  const makeWorker=file=>{
   const search=file==='evtworker.js';
   if(search)stats.spawn=now()-t;
   else stats.lanes++;
   const w=new Worker(__filename,{workerData:{file,files:search?evt:candy}});
   const port={terminate:()=>w.terminate(),postMessage(data){
    if(!search)stats[phase]++;
    w.postMessage(data);
   }};
   w.on('message',data=>{if(data.t==='fail')throw Error(JSON.stringify(data));port.onmessage?.({data})});
   return port;
  };
  ctx.markJoint=()=>{stats.jointStart=now()-t;phase='joint'}; ctx.report=(res,api)=>{
   if(!api.accurate){stats.search=now()-t;stats.sim=res.simulations;return}
   if(api.pending){stats.first=now()-t;phase='after';return}
   stats.full=now()-t;stats.first??=stats.full;
   stats.hit=api.cacheHit;stats.rows=api.accurate.rows.length;
   assert.equal(api.accurate.n,12);assert(stats.rows>1);
   const rank=JSON.stringify(api.accurate.rows);
   expected??=rank;assert.equal(rank,expected);resolve();
  };
  const create=()=>ctx.PCGraduateView.controller(makeWorker,'data/');
  let v=create();
  for(const mode of ['cold','memory','storage','checkpoints']){
   if(mode==='checkpoints')delete db.pcpGraduate403_candy; if(mode==='storage'||mode==='checkpoints')v=create();
   stats={lanes:0,before:0,after:0,joint:0};phase='before';
   const box=new Box(),done=new Promise(r=>resolve=r);
   const timeout=setTimeout(()=>{throw Error(JSON.stringify([stats,box.dataset]))},60000);
   t=now();v.mount(box,job,null,null,true);await done;clearTimeout(timeout);
   if(mode==='memory'||mode==='storage')assert(stats.hit&&!stats.lanes&&stats.spawn===undefined);
   console.log(mode,JSON.stringify(stats,(k,v)=>typeof v==='number'?+v.toFixed(2):v));v.stop();
  }
 }
}
