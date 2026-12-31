'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','calc','bloc','cf','graduation403','grad-view403','idle416','view140'])require('../chrome/'+file+'.js');
const {PCP:P,PCC:C,PCF:F,PCB:B,PCGraduate:G,PCGraduateView:V,PCPIdle416:I}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const day=P.ugDate(),mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821]
  .flatMap(i=>[0,1].map(s=>({u:'test-'+i+'-'+s,i,s,l:84,r:3,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{},
  program8:{day,bloc:{boss:217,taste:'atk'},candy:'dragon'}};
const original=structuredClone(snap),request=(kind,s=snap)=>PCInvestView.request(kind,s);
const flush=()=>new Promise(r=>setImmediate(r));
function clock(){
  const timers=new Map();let id=0,t=0;
  return {now:()=>t,schedule(f,d){timers.set(++id,{f,due:t+d});return id},clear:i=>timers.delete(i),
    count:()=>timers.size,async advance(n){
      const end=t+n;
      for(let i=0;i<100;i++){
        const next=[...timers.entries()].sort((a,b)=>a[1].due-b[1].due)[0];
        if(!next||next[1].due>end){t=end;await flush();return}
        t=next[1].due;timers.delete(next[0]);next[1].f();await flush();
      }
      throw Error('loop');
    }};
}
async function batch(){
  const t=clock(),runs=[],checks=[];
  let s={cycle:'one',snap,program:snap.program8,info:{}};
  const kinds=['bloc','candy','raid','under','tower'];
  const jobs=kinds.map(kind=>({kind,prepare(x){checks.push(kind);return {key:kind+(x.snap===snap?'1':'2')}},
    async run(item){runs.push(item.key);return true}}));
  const q=I.create({...t,allow:()=>true,snapshot:()=>s,jobs});
  assert.equal(I.AFTER,10*60*1000);
  await t.advance(I.AFTER-1);assert(!runs.length);assert(!checks.length);
  await t.advance(1+5*900);assert.deepEqual(runs,kinds.map(k=>k+'1'));
  const cold=checks.length;
  await t.advance(300000);assert.equal(runs.length,5);
  console.log('same snapshot, prepare after first queue / after 5 more min, runs:',cold,checks.length,runs.length);
  assert.equal(cold,5);assert.equal(checks.length,10);
  q.input();s={...s,cycle:'two'};await t.advance(I.AFTER);
  assert.equal(runs.length,6);
  s={...s,snap:{...snap,seed:{id:12,since:5}}};await t.advance(900);
  assert.equal(runs[6],'bloc2');
  await t.advance(4500);assert.deepEqual(runs.slice(6),kinds.map(k=>k+'2'));
  q.stop();assert.equal(t.count(),0);
}
function db(){
  const data={},writes=[];
  const store={async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,structuredClone(data[k])]))},
    async set(o){writes.push(...Object.keys(o));Object.assign(data,structuredClone(o))}};
  return {store,data,writes};
}
// Stop twice during the full replay, after the already expensive search.
// No unverified team can reach the automatic picker.
async function candy(){
  const {store,data}=db(),resume={},job=request('candy');
  let searches=0,launched=0,terminated=0;
  async function run(j,stop=true){
    const abort=new AbortController(),signal=abort.signal;
    const makeWorker=async file=>({terminate(){terminated++},postMessage(q){
      launched++;
      if(file==='evtworker.js'){
        searches++;const res=G.candy(q,D);this.onmessage({data:{t:'done',res}});return;
      }
      assert.equal(file,'candy-worker.js');
      if(stop){abort.abort();return}
      const floors=Array(q.experiment.paired403).fill(80);
      const receipts=floors.map(f=>F.predictRewards(f));
      queueMicrotask(()=>this.onmessage({data:{floors,receipts}}));
    }});
    const p=V.precompute416(j,{store,signal,valid:()=>!signal.aborted,makeWorker,resume});
    if(stop){
      await assert.rejects(p,/中断|停止/);
      assert(!data.pcpGraduate403_candy&&!data.pcpChecked403_candy);
    }else return p;
  }
  await run(job);await run(request('candy',{...snap,money:200,readAt:123}));
  console.log('same candy search, two interrupted replays:',searches);
  assert.equal(searches,1);
  const other={...snap,seed:{id:20,since:2}};
  await run(request('candy',other));assert.equal(searches,2);
  await run(request('candy',{...other,program8:{...other.program8,candy:'fire'}}));assert.equal(searches,3);
  await run(job);assert.equal(searches,4);
  assert.equal(await run(job,false),true);assert.equal(searches,4);
  assert(P.checkedTeam403(snap,'candy','dragon',null,data.pcpChecked403_candy));
  const count=launched;
  assert.equal(await run(job,false),'hit');assert.equal(launched,count);
  assert.equal(terminated,searches+6); // five interruptions and a complete replay
}
async function bloc(){
  const {store,data,writes}=db(),job=request('bloc'),control=G.bloc({...job,boss:217},D);
  const owned=control.rows.filter(x=>x.can&&!x.future),a=owned[0],b=owned.find(x=>B.legal([a.now,x.now]));
  const target={key:JSON.stringify([P.ugOwner(snap),'bloc',day,job.arg,job.taste]),
    picked:[a,b].map(x=>({key:x.key,u:String(x.now.u),plus:x.plus,minus:x.minus}))};
  const keys=target.picked.map(x=>x.key),picked=G.bloc({...job,boss:217,picks:keys},D);
  const slot='pcpGraduate403_bloc',combo=slot+'_combo',saved='pcpGradTarget441_bloc';
  let runs=0;
  const makeWorker=file=>({terminate(){},postMessage(q){
    assert.equal(file,'evtworker.js');assert.equal(q.graduate403,true);assert(!q.deep);runs++;
    const res=G.bloc({...q,boss:+q.arg},D);this.onmessage({data:{t:'done',res}});
  }});
  const options={store,valid:()=>true,makeWorker,signal:new AbortController().signal};
  data[saved]=target;
  assert.equal(await V.precompute416(job,options),true);
  assert.equal(runs,1);
  const sig=V.signature(job)+'|';
  assert.equal(data[slot].key,sig);
  console.log('saved selection, one search, cached both:',!!data[combo]);
  assert.equal(data[combo].key,sig+keys.join(','));
  assert.deepEqual(data[combo].res,picked);
  assert.deepEqual({...data[slot].res,simulations:control.simulations},control);
  assert.deepEqual(data.pcpChecked403_bloc.team,control.now.team.map(x=>x.u));
  assert(P.checkedTeam403(snap,'bloc',217,'atk',data.pcpChecked403_bloc));
  assert(!writes.includes(saved));const count=writes.length;
  assert.equal(await V.precompute416(job,options),'hit');assert.equal(runs,1);assert.equal(writes.length,count);
  delete data[combo];
  for(const t of [null,{...target,key:'other'},{...target,picked:[target.picked[0]]},
   {...target,picked:[target.picked[0],target.picked[0]]},{...target,picked:[target.picked[0],{...target.picked[1],u:'stale'}]}]){
    data[saved]=t;assert.equal(await V.precompute416(job,options),'hit');assert.equal(runs,1);assert(!data[combo]);
  }
  data[saved]=target;
  assert.equal(await V.precompute416(job,options),true);assert.equal(runs,2);
  assert.deepEqual(writes.slice(count),[combo]);assert.deepEqual(data[combo].res,picked);
  const changed={...snap,seed:{id:10,since:2}};
  assert.equal(await V.precompute416(request('bloc',changed),options),true);
  assert.equal(runs,3);assert.notEqual(data[slot].key,sig);assert.equal(data[combo].key,sig+keys.join(','));
  console.log('solo + selected simulations / combined:',control.simulations+picked.simulations,picked.simulations);
}
(async()=>{
  const tests={batch,candy,bloc};
  for(const [key,test] of Object.entries(tests)){
    try{await test()}catch(e){console.error(key,e.message.slice(0,250),e.stack.split('\n').filter(x=>x.includes(' at ')).slice(0,3));process.exitCode=1}
  }
  assert.deepEqual(snap,original);
  if(!process.exitCode)console.log('PASS away441');
})();
