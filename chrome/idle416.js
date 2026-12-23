// The active game tab supplies a single queue of read-only, abortable jobs.
(function(G){
'use strict';
const AFTER=15*60*1000,RECHECK=60000;
function create({now=Date.now,schedule=setTimeout,clear=clearTimeout,allow,snapshot,jobs,notify=()=>{}}){
  let last=now(),timer=null,running=null,stopped=false,cycle='',ready=false;
  const completed=new Map(),retry=new Map();
  function arm(ms){
    if(stopped||timer!==null)return;
    timer=schedule(()=>{timer=null;tick()},Math.max(1,ms));
  }
  function halt(){
    const r=running;
    running=null;
    if(r){clear(r.deadline);r.abort.abort()}
  }
  // Input can arrive at pointer frequency. Keep one timer and check the
  // remaining time when it fires instead of rescheduling on every move.
  function input(){
    if(stopped)return;
    last=now();halt();
    if(ready){ready=false;notify('active')}
    arm(AFTER);
  }
  function changed(){
    if(stopped)return;
    if(running&&!running.valid()){
      halt();ready=false;notify('stop');arm(RECHECK);
    }
  }
  function stop(){
    stopped=true;halt();ready=false;notify("stop");
    if(timer!==null)clear(timer);
    timer=null;
  }
  async function tick(){
    if(stopped||running)return;
    const idle=now()-last;
    if(idle<0){last=now();arm(AFTER);return}
    if(idle<AFTER){arm(AFTER-idle);return}
    if(!allow()){arm(RECHECK);return}
    const state=snapshot();
    if(!state?.cycle){arm(RECHECK);return}
    if(state.cycle!==cycle){cycle=state.cycle;completed.clear();retry.clear()}
    ready=true;
    for(const job of jobs){
      if((retry.get(job.kind)||0)>now())continue;
      let item;
      try{item=job.prepare(state)}catch{retry.set(job.kind,now()+RECHECK);continue}
      if(!item?.key||completed.get(job.kind)===item.key)continue;
      const abort=new AbortController();
      const r=running={cycle,abort,kind:job.kind};
      let previous=state;
      const valid=r.valid=()=>{
        if(running!==r||abort.signal.aborted||!allow())return false;
        const live=snapshot();
        if(live?.cycle!==state.cycle)return false;
        if(live.snap!==previous.snap||live.info!==previous.info||live.program!==previous.program){
          try{if(job.prepare(live)?.key!==item.key)return false}catch{return false}
          previous=live;
        }
        return true;
      };
      r.deadline=schedule(()=>{
        if(running!==r)return;
        retry.set(job.kind,now()+AFTER);
        halt();notify('deferred',job.kind);arm(900);
      },19500);
      try{
        notify('start',job.kind);
        const result=await job.run(item,abort.signal,valid);
        if(!valid())return;
        if(result){
          completed.set(job.kind,item.key);retry.delete(job.kind);
          notify(result==='hit'?'hit':'done',job.kind);
        }else retry.set(job.kind,now()+RECHECK);
      }catch{
        if(running===r){retry.set(job.kind,now()+AFTER);notify('deferred',job.kind)}
      }finally{
        if(running===r){
          clear(r.deadline);running=null;abort.abort();arm(900);
        }
      }
      return;
    }
    notify('idle');arm(5*RECHECK);
  }
  arm(AFTER);
  return {input,changed,stop,state:()=>({away:ready,running:running?.kind||'',finished:[...completed.keys()]})};
}
// Aborting during script loading also terminates the late worker.
function execute(makeWorker,file,message,signal){
  return new Promise((resolve,reject)=>{
    let w,done=false;
    function finish(value,error){
      if(done)return;
      done=true;signal.removeEventListener('abort',cancel);w?.terminate();
      if(error)reject(error);else resolve(value);
    }
    const cancel=()=>finish(null,new Error('interrupted'));
    if(signal.aborted)return cancel();
    signal.addEventListener('abort',cancel,{once:true});
    Promise.resolve().then(()=>done?null:makeWorker(file)).then(worker=>{
      if(done){worker?.terminate();return}
      w=worker;w.onerror=w.onmessageerror=cancel;
      w.onmessage=({data})=>{
        if(data?.t==='progress'||data?.t==='prog')return;
        if(data?.err||data?.t==='fail')return cancel();
        finish(data);
      };
      w.postMessage(message);
    }).catch(cancel);
  });
}
G.PCPIdle416={create,execute,AFTER};
})(globalThis);
