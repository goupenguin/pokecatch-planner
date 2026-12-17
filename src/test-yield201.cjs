const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(start,end)=>{const a=code.indexOf(start),b=code.indexOf(end,a);assert(a>=0&&b>a);return code.slice(a,b)};
async function race(kind){
 const job={id:479,owner:'A',created:19},s={wildN:100,rst:{}},lease={};
 let guard,finish,released=0;
 const ctx={
  AUTO:{who:'hunt',until:Date.now()+60000},saveSnapshot:s,saveObject:{adv:{chapter:38,nodes:[]}},hunt:job,huntBusy:false,huntCache:{},
  travelling:false,wildNav:false,wildLock:null,paused:false,dead:()=>false,conflict103:()=>false,document:{hidden:false,querySelector:()=>null},
  window:{},navigator:{onLine:true},wildLockQueue:{wishes:[{...job,auto:kind!=='manual'}]},huntSay(){},huntStop(msg,keep){assert(keep);ctx.hunt=null},
  wildData:{ch:[]},saveApplied:1,saveSequence:1,saveRaw:'ok',rawSave:()=>'ok',readRawWildLive:()=>({battleShiny:false}),offerSave(){},
  autoTake:()=>lease,control20:{valid:l=>l===lease&&!released},autoFree(w,l){assert.equal(l,lease);released++;ctx.AUTO.who='';return true},
  PCP:{eventArrival:()=>({act:'go'}),firstEventPlan:()=>({})},
  wlClickMapChapter(a,b,c,g){guard=g;return new Promise(r=>{finish=r})}
 };
 vm.runInNewContext(part('function wildDomGuard207','// Shared by foreground actions')+part('async function huntUnlock','const autoSleep=')+part('function routeFree106()','function home105('),ctx);
 const running=ctx.huntUnlock(job,s,{chapter:49},Date.now());
 assert(guard());
 if(kind==='sent')assert(guard('final'));
 if(kind==='near')ctx.huntCache.hit={at:110};
 if(kind==='berry')job.pending={};
 if(kind==='shiny')s.rst.battleShiny=true;
 if(kind==='lock')ctx.wildLock={};
 const cancel=kind==='auto';
 assert.equal(ctx.takeStone106(),cancel,kind);assert.equal(released,+cancel);
 if(cancel){
   assert(!ctx.hunt);assert(!guard('final'));
   ctx.huntBusy=true;ctx.AUTO.who='reset';
 }
 finish({ok:false,aborted:true});await running;
 assert.equal(released,1);assert.equal(ctx.wildLockQueue.wishes.length,1);
 if(cancel){assert(ctx.huntBusy);assert.equal(ctx.AUTO.who,'reset')}
}
(async()=>{
 for(const k of ['auto','sent','manual','near','berry','shiny','lock'])await race(k);
 console.log('PASS automatic unlock cancellation, stale completion and protected transitions');
})().catch(e=>{console.error(e);process.exitCode=1});
