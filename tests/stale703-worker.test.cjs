'use strict';
// Interleave the real picker callbacks without fabricating any loan or battle.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const before=cp.execFileSync('git',['show','90bbae4a:chrome/game.js'],{encoding:'utf8',maxBuffer:15e6,windowsHide:true});
const after=fs.readFileSync((process.env.ROOT703||'chrome')+'/game.js','utf8');
const tick=()=>new Promise(ok=>setImmediate(ok));
function make(source){
  function cut(start,end,from=0){
    const i=source.indexOf(start,from),j=source.indexOf(end,i);
    assert.ok(i>=0&&j>i,start);return source.slice(i,j);
  }
  const lane=source.indexOf('function friendLane472');
  const callbacks=cut('let active472=null,friendWorker582=', 'function bossTeamStable582(',0);
  const apply=cut('const apply=async(data,cached=false)=>','a.filling617=true;',lane);
  const phased=source.indexOf('function startComparison709()',lane)>=0;
  const post=cut(phased?'function startComparison709()':"a.timer=setTimeout(f.k==='boss'&&offers.length?",'\n    return true;\n  }\n  function preparePicker(',lane);
  const timeoutBody=phased?cut('const timeout=()=>{','const apply=async(data,cached=false)=>',lane):'const timeout=fail;';
  const pending=[],pool=[],posted=[],done=[],failed=[],listeners={},timeouts=new Map();
  let task=0;
  function createPCPWorker(){
    return new Promise((resolve,reject)=>{
      const worker={k:pending.length,closed:0,postMessage(m){posted.push(m.id)},terminate(){this.closed++}};
      pool.push(worker);
      pending.push({worker,open:()=>resolve(worker),reject:()=>reject(Error('late boot'))});
    });
  }
  const impl=new Function('createPCPWorker','onGlobal588','window','document','setTimeout','clearTimeout','done','failed',`
   let opening=null;const swallow588=()=>{};
   ${callbacks}
   function open(id,ug=false){
     stopFriend472();const a=active472={reqId582:id},f={k:ug?'ug':'boss'},offers=[{}],deadline=Date.now()+15000;
     const valid=()=>a===active472,fail=()=>{if(valid()){failed.push(id);stopFriend472(true)}},msg={id};
     const finish=fail,showFriend472=()=>{},budgetMs709=15000;
     const snap={},snapshot20=()=>snap,slots=[],pk={},friendSlots472=()=>slots;
     const day='today',PCP={ugDate:()=>a.nextDay?'tomorrow':day,wildShinyEnemy:()=>!!a.shiny},parsedSave=()=>({});
     const navigator={get onLine(){return !a.offline}};
     ${phased?'friendReqSeq582=Math.max(friendReqSeq582,id-1);':''}
     ${timeoutBody}
     ${apply}
       done.push([id,data.marker]);stopFriend472()
     };
     ${post}
     return a;
   }
   return {open,stop:stopFriend472,drop:dropFriendWorker582,worker:()=>friendWorker582,active:()=>active472};
  `)(createPCPWorker,(_,k,f)=>listeners[k]=f,{},{hidden:false},(fn,ms)=>{timeouts.set(++task,{fn,ms});return task},k=>timeouts.delete(k),done,failed);
  return {...impl,pending,pool,posted,done,failed,listeners,timeouts};
}
async function exercise(source){
  const report=[];
  // Three quickly opened pickers while the shared worker source is loading.
  const rapid=make(source);
  rapid.open(1);rapid.open(2,true);rapid.open(3);
  for(const req of rapid.pending.slice().reverse()){req.open();await tick()}
  report.push(['boots',rapid.pending.length],['owned',rapid.worker()===rapid.active()?.worker],['posted',rapid.posted.slice()]);
  const cached=rapid.active()?.worker;
  cached.onmessage({data:{reqId582:3,result:{},marker:'third'}});
  rapid.open(4,true);await tick();
  report.push(['reused',rapid.active()?.worker===cached]);
  // User closes a picker, a different player starts a job. A stale boot
  // rejection / error must not terminate or fail the current request.
  const race=make(source);
  race.open(10);race.stop();race.drop();race.open(11);race.pending.at(-1).open();await tick();
  const next=race.active().worker;race.pending[0].reject();await tick();
  report.push(['old boot rejection',[next.closed,race.worker()===next,race.failed.length]]);
  const later=make(source);
  later.open(12);later.stop();later.listeners.pagehide();later.open(13);
  later.pending.at(-1).open();await tick();later.pending[0].open();await tick();
  report.push(['old boot completion',[later.pool[0].closed,later.worker()===later.active()?.worker]]);
  const err=make(source);err.open(14);err.pending[0].open();await tick();
  const oldError=err.active().worker.onerror;
  err.open(15);await tick();oldError();
  report.push(['old handler',[err.active().worker.closed,err.failed.length,err.worker()===err.active().worker]]);
  const cancel=make(source);cancel.open(16);cancel.stop();cancel.pending[0].open();await tick();
  report.push(['cancelled before creation',cancel.posted]);
  const good={boss:{reqId582:32,result:{},marker:'boss'},ug:{gen:32,t:'done',res:{},marker:'ug'}};
  for(const mode of ['boss','ug']){
    for(const late of [
      {t:'done',gen:31,res:{}},{t:'fail',id:31},{t:'idle',gen:31,id:31},
      {result:{},reqId582:31},{error:'late',reqId582:31},{result:{}},
      {t:'done',res:{}},{t:'fail'},{t:'prog'},{t:'warmed566'}
    ]){
      const r=make(source);r.open(31,mode!=='ug');r.pending[0].open();await tick();
      r.open(32,mode==='ug');await tick();
      const w=r.active().worker;await w.onmessage({data:{...late,marker:'late'}});
      if(w.onmessage)await w.onmessage({data:good[mode]});
      if(r.failed.length||r.done.length!==1||r.done[0][1]!==mode)report.push(['stale',mode,late.t||'boss',r.done,r.failed]);
    }
    const own=make(source);own.open(32,mode==='ug');own.pending[0].open();await tick();
    await own.active().worker.onmessage({data:mode==='ug'?{t:'fail',id:32}:{error:'bad',reqId582:32}});
    assert.deepEqual(own.failed,[32]);
    const timed=make(source);timed.open(32,mode==='ug');timed.pending[0].open();await tick();
    if(timed.active().started709===false){
      const a=timed.active(),w=a.worker,fire=data=>w.onmessage({data});
      const clock=()=>timed.timeouts.get(a.timer);
      const start=id=>({t:'started709',[mode==='ug'?'gen':'reqId582']:id,deadline:Date.now()+60000});
      assert.equal(clock().ms,30000);
      const loading=clock();
      await fire(start(31));await fire({...start(32),deadline:NaN});
      await fire({t:'started709',[mode==='ug'?'reqId582':'gen']:32,deadline:Date.now()+60000});
      assert.equal(clock(),loading);
      await fire(start(32));const comparing=clock();
      assert.equal(comparing.ms,15000);
      await fire(start(32));assert.equal(clock(),comparing);
      comparing.fn();assert.equal(timed.pending.length,2);assert.equal(w.closed,1);
      assert.equal(a.reqId582,33);assert.equal(clock().ms,30000);
      timed.pending[1].open();await tick();
      const retry=a.worker;
      await retry.onmessage({data:good[mode]});
      assert.deepEqual(timed.done,[]);assert.equal(timed.active(),a);
      await retry.onmessage({data:start(33)});clock().fn();
      assert.equal(timed.pending.length,2);
      for(const stop of ['loading','shiny','nextDay','offline']){
        const r=make(source);r.open(42,mode==='ug');r.pending[0].open();await tick();
        const turn=r.active();
        if(stop!=='loading'){
          await turn.worker.onmessage({data:start(42)});
          turn[stop]=true;
        }
        r.timeouts.get(turn.timer).fn();
        assert.deepEqual(r.failed,[42]);assert.equal(r.pending.length,1);
      }
    }else Array.from(timed.timeouts.values()).find(t=>t.ms<=15000).fn();
    assert.deepEqual(timed.failed,[32]);
  }
  return report;
}
(async()=>{
  const old=await exercise(before),current=await exercise(after);
  for(const list of [old,current])console.log('cold opens',list[0][1],'late messages stopping or completing wrong job',list.filter(t=>t[0]==='stale').length,'ownership',list[1][1]);
  assert.equal(old[0][1],3);assert.ok(old.some(t=>t[0]==='stale'));
  assert.deepEqual(current,[['boots',1],['owned',true],['posted',[3]],['reused',true],['old boot rejection',[0,true,0]],['old boot completion',[1,true]],['old handler',[0,0,true]],['cancelled before creation',[]]]);
  console.log('PASS boot, hide, reuse, 20 late replies, load/compare deadlines, one retry, shiny/day/offline stops');
})().catch(e=>{console.error(e.stack.slice(0,980));process.exitCode=1});
