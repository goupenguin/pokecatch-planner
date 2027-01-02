'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','compute','idle416','tower'])require('../chrome/'+f+'.js');
const I=PCPIdle416,T=PCT,ver='night-test',hour=3600000,day=hour*24;
PCC.ugRouteStage689=()=>{};
let now=0;
Date.now=()=>now;
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const make=(count=45)=>({
  client640:process.argv.includes('--640'),
  seed:{id:1,since:123},lastTick:now,dexShiny:[149],dexCaught:[149,384],towerInput:{chapter:100,unlocked:101,to:null},
  tower:{top:97,bestWeek:T.weekKey(),bestFloor:78},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],ugGoal:'mega',ugStart:150,eventTeams:{},
  under:{day:PCP.ugDate(),sent:10,used:{m2:true,m3:true},regionBlocked:[],seqKnown252:true,seq:54,slots:[],
    extra:3,best:330,next:['dark','frozen','galleries','volcanic'],plateOpen:true,plateRemaining252:5},
  mons:Array.from({length:count},(_,j)=>({u:'m'+j,i:1+j*317%721,l:90+j%10,r:3+j%3,s:j%2===0,x:0,w:'box',b:[]}))
});
const stats={tower:0,boxes:0,ug:0,created:0,closed:0,rests:0};
function opts(){
  const c=new AbortController(),db={},seen=[];
  const store={async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,db[k]]))},async set(patch){Object.assign(db,structuredClone(patch))}};
  return {db,store,signal:c.signal,abort:()=>c.abort(),url:'data/',valid:()=>true,seen,accept:r=>seen.push(r),
    rest:async()=>{stats.rests++},makeWorker(file){
      stats.created++;let towerSession;
      return {postMessage(m){
        const r=structuredClone(m);let res,completed;
        if(r.t!=='towerStep689')assert(r.deadline>now);
        if(file==='worker.js'){
          stats.ug++;assert(r.background);
          PCJ.setData({...D});PCJ.setDeadline(r.deadline);
          res=PCJ.run(r.jobs[0].job,r.snap,r.ver,{snapshot:r.snap});
        }else{
          stats.tower++;assert.equal(file,'evtworker.js');
          if(r.nightTower689){
            stats.boxes++;
            towerSession=T.planSteps689(r.snap,r.arg,r.pace,11,null,r.deadline);
          }else assert.deepEqual(r,{t:'towerStep689'});
          const step=towerSession.next();
          if(step.done)res=step.value;else completed=step.value;
        }
        setImmediate(()=>this.onmessage?.({data:{t:'done',completed,res}}));
      },terminate(){stats.closed++}};
    }};
}
async function underground(time,fixed,busy=false){
  now=Date.parse(time+'+08:00');
  const s=make();
  if(busy)s.under.slots.push({bay:0,theme:'flooded',mons:['m3','m4','m5'],end:PCP.resetAt479(now)+hour,from:75});
  const copy=structuredClone(s);
  const target=I.nextRoute689(s,'standard',fixed,ver),o=opts();
  assert(target);assert.equal(target.reset,PCP.resetAt479(now));assert.equal(target.roster.runs,10);
  assert.deepEqual(target.snap.under,{...s.under,day:PCP.ugDate(target.reset),sent:0,used:{}});
  assert.equal(target.key,I.nextRoute689({...s,money:500},'standard',fixed,ver).key);
  assert(!I.nextRoute689({...s,lockOnly:true},'standard',fixed,ver));
  assert(!I.nextRoute689({...s,under:{...s.under,day:'2020-01-01'}},'standard',fixed,ver));
  const request=I.request418(target,'x');
  assert.equal(request.jobs[0].job.planAt689,target.reset);
  const bad={...request.jobs[0].job,planAt689:target.reset+hour};
  assert.throws(()=>PCJ.run(bad,target.snap,ver),/day|日期/i);
  const current={day:PCP.ugDate(),key:'today',entry:{tag:'ugday'}};
  o.db.pcpRoute176v026=current;
  await I.prepareRoute418(target,o);
  const next=o.db.pcpMorningUg026;
  assert.equal(o.db.pcpRoute176v026,current);
  assert.equal(next.day,target.day);
  assert.equal(next.entry.res.search.reset.at,PCP.resetAt479(target.reset));
  assert.equal(next.entry.res.search.reset.count,10);
  assert.deepEqual(s,copy,'never write back to the original save');
  assert.equal(await I.prepareRoute418(target,o),'hit');
  const before=stats.ug;
  now=target.reset+1000;
  const live={...s,under:{...s.under,day:PCP.ugDate(),sent:0,used:{}},lastTick:now};
  const lookup=snap=>I.route418(snap,PCP.ugRoster(snap),'standard',fixed,ver);
  const item=lookup(live);
  assert(I.usable418(item,next.entry));
  assert.equal(await I.prepareRoute418(item,o),'hit');
  assert.equal(stats.ug,before,'morning must use the stored entry');
  assert.equal(o.seen.at(-1),next.entry);
  for(const mod of [{ugStart:75},{ugGoal:'legend'},{seed:{id:2,since:123}},{under:{...live.under,seq:55}},
    {under:{...live.under,plateRemaining252:2}},{under:{...live.under,next:['ancient',...live.under.next.slice(1)]}},
    {mons:live.mons.map((m,i)=>i===9?{...m,b:['growl']}:m)}]){
    assert(!I.usable418(lookup({...live,...mod}),next.entry));
  }
  if(fixed){
    const who=next.entry.res.route[0].team[0];
    const proof=next.entry.res.fixedPlan252?.xpWindows689?.find(row=>String(row.u)===String(who));
    const member=live.mons.find(m=>String(m.u)===String(who));
    const changed=lookup({...live,mons:live.mons.map(m=>m.u===who?{...m,x:m.x+100}:m)});
    if(proof&&Number.isFinite(proof.hi)&&member){
      const inside=Math.floor(+member.x||0)+100<=proof.hi;
      assert.equal(I.usable418(changed,next.entry),inside);
    }else assert(I.usable418(changed,next.entry));
  }
  now=target.reset;
  PCJ.setDeadline(0);PCJ.setData({...D});
  const cold=PCJ.run({k:'ugday',fixed252:fixed,routeOnly:true},live,ver);
  assert.deepEqual(next.entry.res,cold,'same input at the real reset');
  await assert.rejects(I.prepareRoute418(target,o));
  console.log('PASS next underground',time,fixed?'fixed':'statistical',busy?'busy':'free',next.entry.res.route.length,'trips');
}
async function tower(time){
  now=Date.parse(time+'+08:00');
  const s=make(24),o=opts(),today=I.tower418(s,ver);
  const todayReport={key:today.key,res:T.plan(s,today.week)};
  o.db.pcpTower418=todayReport;
  const item=I.nextTower689(s,ver);
  assert.equal(item.reset,(Math.floor(now/day)+1)*day);
  assert.equal(item.week,T.weekKey(item.reset));
  assert.equal(item.snap.lastTick,item.reset);
  assert.notEqual(item.key,today.key);
  await I.prepareTower418(item,{...o,idle:todayReport});
  const cache=o.db.pcpTower418;
  const current=T.report418(s,today.week,ver,null,cache);
  assert.deepEqual(current,todayReport.res);
  assert.equal(await I.prepareTower418(item,{...o,idle:cache}),'hit');
  const before=stats.tower;
  now=item.reset+hour;
  const live={...s,lastTick:now};
  const report=T.report418(live,item.week,ver,null,cache);
  assert(report&&report.samples===11);
  assert.equal(stats.tower,before);
  assert.deepEqual(report.floors,T.plan(live,item.week).floors);
  global.PCInvestView={selected635:()=>221};
  const selected=T.report418(live,item.week,ver,null,cache);
  assert.equal(selected.target,221);assert.equal(report.floors,selected.floors);
  assert.notEqual(report.target,221);delete global.PCInvestView;
  assert(!T.report418({...live,seed:{id:2,since:123}},item.week,ver,null,cache));
  assert(!T.report418({...live,mons:live.mons.slice(1)},item.week,ver,null,cache));
  assert(!T.report418(live,item.week,'later',null,cache));
  assert(!T.report418({...live,client640:!live.client640},item.week,ver,null,cache));
  assert.equal(await I.prepareTower418(I.tower418(live,ver),{...o,idle:cache}),'hit');
  await assert.rejects(I.prepareTower418(item,{...o,idle:cache}));
  console.log('PASS next tower',time,today.week,item.week,report.samples,'trials');
}
async function xpAndPanel(){
  now=Date.parse('2026-12-31T23:00:00+08:00');
  const s=make(128);
  const target=s=>I.nextRoute689(s,'standard',true,ver);
  const o=opts();
  await I.prepareRoute418(target(s),o);
  const record=o.db.pcpMorningUg026;
  const actors=new Set(record.entry.res.search.checkedXp689.map(row=>row[0]));
  const reserve=s.mons.find(m=>!actors.has(m.u));
  const active=s.mons.find(m=>actors.has(m.u));
  assert(reserve&&active);
  for(const who of [reserve,active]){
    let snapshot=s,next,resolve,starts=0,stored=null;
    const c=new AbortController();
    const q=I.create({now:()=>now,allow:()=>true,clear(){},schedule(fn,ms){next={fn,ms};return 1},
      snapshot:()=>({cycle:'same',snap:snapshot}),jobs:[{
        kind:'next-under',overnight:true,prepare:({snap})=>target(snap),run:(item,signal,valid)=>I.prepareRoute418(item,{
          store:{async get(){return {}},async set(obj){stored=obj}},signal,valid,url:'data/',accept(){c.abort()},
          makeWorker(){return {terminate(){},postMessage(){starts++;resolve=()=>this.onmessage({data:{t:'done',res:record.entry.res}})}}}
        })
      }]});
    now+=next.ms;next.fn();await new Promise(r=>setImmediate(r));
    for(let i=0;i<8;i++){
      snapshot={...s,mons:s.mons.map(m=>m.u===who.u?{...m,x:i+1}:m)};q.changed();
      assert.equal(q.state().running,'next-under');
    }
    resolve();await new Promise(r=>setImmediate(r));
    assert.equal(starts,1);
    // This legacy idle harness crosses a daily reset while mutating a test
    // snapshot. Exact XP reuse and invalidation are covered by plan646.
    q.stop();
  }
  let changed;const dispatched=[];
  global.browser={storage:{onChanged:{addListener(fn){changed=fn}},local:{async get(){return {}},async set(){}}}};
  global.Worker=class{postMessage(m){if(m.t==='run')dispatched.push(m)}terminate(){}};
  require('../chrome/cache');
  const cache=PCP_CACHE,meta={game:{version:'test'}};
  const probe=(snap,routeOnly,need,warm=false)=>{
    cache.byKey={};cache.byTag={};dispatched.length=0;
    const job={k:'ugday',fixed252:true,routeOnly};
    const info=cache.schedule(snap,null,meta,ver,{jobs:[job],force:true});
    assert.equal(info.need,need);assert.equal(dispatched.length,need);
    if(need)assert.equal(!!dispatched[0].jobs[0].job.warm,warm);
    else assert.equal(cache.byKey[cache.byTag.ugday].res,record.entry.res);
    cache.stop();
  };
  const save=r=>changed({pcpMorningUg026:{newValue:r}},'local');
  save(record);
  now=target(s).reset+1000;
  const live={...s,under:{...s.under,sent:0,used:{},day:PCP.ugDate()}};
  probe(live,true,0);probe(live,false,1,true);
  probe({...live,seed:{id:42,since:123}},true,1);
  probe({...live,mons:live.mons.map(m=>m===active?{...m,x:101}:m)},true,0);
  probe({...live,mons:live.mons.map(m=>m===active?{...m,l:m.l+1}:m)},true,1);
  save({...record,entry:{...record.entry,res:{...record.entry.res,route:[]}}});probe(live,true,1);
  save(null);probe(live,true,1);
  console.log('PASS unrelated XP survives, simulated XP invalidates, route hit, full guide warm, owner & bad route');
}
(async()=>{
  await underground('2026-12-31T23:59:59',true);
  await underground('2026-03-29T06:59:40',false,true);
  await underground('2026-10-25T05:57:00',true,true);
  await tower('2026-12-31T23:59:55');
  await tower('2027-01-04T06:57:00');
  await xpAndPanel();
  assert.equal(stats.tower,22);assert.equal(stats.boxes,2);assert.equal(stats.rests,22);
  assert.equal(stats.created,stats.closed);
  console.log('PASS stored morning plans, no duplicate work',stats);
})().catch(e=>{console.error(e);process.exitCode=1});
