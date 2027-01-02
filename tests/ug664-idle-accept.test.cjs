'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','compute','idle416','tower']){
  require('../chrome/'+f+'.js');
}

const I=PCPIdle416;
const T=PCT;
const VER='ug664-idle-accept';
const HOUR=3600000;
const START_AT=Date.parse('2026-12-31T23:00:00+08:00');
const DAYTIME_AT=Date.parse('2026-12-31T15:00:00+08:00');
const DATA=Object.fromEntries(
  'species ug rewards story xp live taste evo bloc moves'
    .split(' ')
    .map(k=>[k,require('../chrome/data/'+k+'.json')])
);
PCC.ugRouteStage689=()=>{};

// Controllable virtual clock driving Date.now() and idle scheduler timers.
function createClock(initialMs){
  let now=initialMs;
  let seq=1;
  const timers=new Map();
  Date.now=()=>now;
  return {
    now:()=>now,
    set(ms){now=ms},
    schedule(fn,ms){
      const id=seq++;
      timers.set(id,{id,at:now+Math.max(1,ms),fn,active:true});
      return id;
    },
    clear(id){
      const item=timers.get(id);
      if(item)item.active=false;
      timers.delete(id);
    },
    stepNext(){
      let next=null;
      for(const item of timers.values()){
        if(!item.active)continue;
        if(!next||item.at<next.at)next=item;
      }
      assert(next,'expected a scheduled timer');
      if(next.at>now)now=next.at;
      next.active=false;
      timers.delete(next.id);
      next.fn();
      return next.at;
    },
    pendingCount(){
      let n=0;
      for(const item of timers.values())if(item.active)n++;
      return n;
    }
  };
}

const flush=async(turns=4)=>{
  for(let i=0;i<turns;i++)await new Promise(r=>setImmediate(r));
};

// Synthetic fixture matching tests/night689-route.test.cjs xpAndPanel().
function makeSave(now,count=128,overrides={}){
  return {
    seed:{id:1,since:123},
    lastTick:now,
    dexShiny:[149],
    dexCaught:[149,384],
    towerInput:{chapter:100,unlocked:101,to:null},
    tower:{top:97,bestWeek:T.weekKey(now),bestFloor:78},
    story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    ugGoal:'mega',
    ugStart:150,
    eventTeams:{},
    items:{'exp-candy-s':5},
    money:1000,
    under:{
      day:PCP.ugDate(now),
      sent:10,
      used:{m2:true,m3:true},
      regionBlocked:[],
      seqKnown252:true,
      seq:54,
      slots:[],
      extra:3,
      best:330,
      next:['dark','frozen','galleries','volcanic'],
      plateOpen:true,
      plateRemaining252:5,
      ...(overrides.under||{})
    },
    mons:Array.from({length:count},(_,j)=>({
      u:'m'+j,
      i:1+j*317%721,
      l:90+j%10,
      r:3+j%3,
      s:j%2===0,
      x:0,
      w:'box',
      b:[]
    })),
    ...(overrides.root||{})
  };
}

function solveCold(item,ver=VER){
  PCJ.setData({...DATA});
  PCJ.setDeadline(0);
  const req=I.request418(item,'data/');
  const res=PCJ.run(req.jobs[0].job,item.snap,ver,{snapshot:item.snap});
  assert(res&&!res.over&&!res.budgetLimited&&!res.none);
  assert(res.fixedPlan252,'fixture must produce a fixed underground plan');
  assert.equal(res.route.length,item.roster.runs);
  return res;
}

function routeDigest(res){
  return res.route.map(row=>({
    bay:row.bay,
    b:row.b,
    start:row.start,
    team:row.team,
    floor:row.floor
  }));
}

function xpToNextLevel(snap,mon){
  const rules=PCC.candyRules(snap);
  assert(rules&&mon.l<rules.cap,'member must be below level cap');
  const need=PCC.candyXpTo({l:mon.l,x:0,r:mon.r},mon.l+1,rules);
  assert(Number.isFinite(need)&&need>1000,'expected realistic level-up XP threshold');
  return need;
}

function withMon(snap,uid,patch){
  return {
    ...snap,
    mons:snap.mons.map(m=>m.u===uid?{...m,...patch}:m)
  };
}

// Controllable async fake worker harness around PCPIdle416.create + prepareRoute418.
function createIdleHarness({clock,initialSnap,prepare,kind='next-under',overnight=true,slot='pcpMorningUg026'}){
  let snapshot=initialSnap;
  let stored=null;
  let storeWrites=0;
  const accepted=[];
  const events=[];
  const workers=[];
  let starts=0;
  let terminated=0;

  const store={
    async get(){return {}},
    async set(patch){
      storeWrites++;
      stored=structuredClone(patch);
    }
  };

  const makeWorker=file=>{
    assert.equal(file,'worker.js');
    const handle={
      messages:[],
      terminated:false,
      onmessage:null,
      onerror:null,
      onmessageerror:null,
      postMessage(msg){
        starts++;
        this.messages.push(structuredClone(msg));
      },
      terminate(){
        if(!this.terminated){
          this.terminated=true;
          terminated++;
        }
      },
      // Allows testing both normal completion and late messages after cancel/terminate.
      deliverDone(res){
        setImmediate(()=>this.onmessage?.({data:{t:'done',res}}));
      }
    };
    workers.push(handle);
    return handle;
  };

  const queue=I.create({
    now:clock.now,
    schedule:clock.schedule,
    clear:clock.clear,
    allow:()=>true,
    snapshot:()=>({cycle:'same',snap:snapshot}),
    notify:(type,k)=>events.push({type,kind:k||''}),
    jobs:[{
      kind,
      overnight,
      prepare:({snap})=>prepare(snap),
      run:(item,signal,valid)=>I.prepareRoute418(item,{
        store,
        makeWorker,
        url:'data/',
        signal,
        valid,
        accept:(entry,live)=>accepted.push({entry,live})
      })
    }]
  });

  return {
    queue,
    slot,
    getSnapshot:()=>snapshot,
    setSnapshot(next){snapshot=next},
    getStored:()=>stored,
    getStoreWrites:()=>storeWrites,
    getAccepted:()=>accepted,
    getEvents:()=>events,
    getStarts:()=>starts,
    getTerminated:()=>terminated,
    lastWorker:()=>workers.at(-1),
    async startJob(){
      clock.stepNext();
      await flush();
      assert.equal(starts,1,'idle job must launch worker once');
      assert.equal(queue.state().running,kind,'job must be running while worker is pending');
      assert(workers.length===1&&workers[0].messages.length===1,'worker must receive one job message');
      return workers[0];
    }
  };
}

async function runOvernightSuite(clock){
  clock.set(START_AT);
  const baseSnap=makeSave(clock.now(),128);
  const prepare=snap=>I.nextRoute689(snap,'standard',true,VER);
  const baseTarget=prepare(baseSnap);
  assert(baseTarget,'overnight target must be valid');
  const baseRes=solveCold(baseTarget);

  // Partition members purely by public route/checked-actor sets (never read xpWindows).
  const checkedActors=new Set(baseRes.search.checkedXp689.map(row=>String(row[0])));
  const selectedIds=new Set(baseRes.route.flatMap(row=>row.team.map(String)));
  const unrelated=baseSnap.mons.find(m=>!checkedActors.has(m.u)&&!selectedIds.has(m.u)&&m.l<100);
  const selected=baseSnap.mons.find(m=>selectedIds.has(m.u)&&m.l<100);
  const simReserve=baseSnap.mons.find(m=>checkedActors.has(m.u)&&!selectedIds.has(m.u)&&m.l<100);
  assert(unrelated&&selected&&simReserve,'fixture must provide unrelated, selected, and simulated-reserve members');

  // Independent behavioral oracle using game XP table + cold PCJ.run (no xpWindows lookup).
  const needSel=xpToNextLevel(baseSnap,selected);
  const needRes=xpToNextLevel(baseSnap,simReserve);
  const coldSmall=solveCold(prepare(withMon(baseSnap,selected.u,{x:8})),'oracle-small');
  const coldThreshold=solveCold(prepare(withMon(baseSnap,selected.u,{x:needSel-1})),'oracle-threshold');
  assert.deepEqual(
    routeDigest(coldSmall),
    routeDigest(baseRes),
    'independent cold run confirms +8 XP on selected member preserves fixed route'
  );
  assert.notDeepEqual(
    routeDigest(coldThreshold),
    routeDigest(baseRes),
    'independent cold run confirms need-1 XP on selected member changes fixed route outcome'
  );

  // 1. Only members outside the fixed replay's checked set may change while
  // the worker is running. Checked-member XP is an exact receipt identity.
  let savedSafeMorningRecord=null;
  const safeCases=[
    {
      name:'unrelated XP ticks + huge XP',
      mutate(snap,step){return withMon(snap,unrelated.u,{x:step<7?step+1:needSel-1})}
    },
    {
      name:'irrelevant economy fields (money & candy stock)',
      mutate(snap,step){return {...snap,money:snap.money+step+1,items:{...snap.items,'exp-candy-s':5+step+1}}}
    }
  ];

  for(const tc of safeCases){
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    for(let step=0;step<8;step++){
      h.setSnapshot(tc.mutate(h.getSnapshot(),step));
      h.queue.changed();
      assert.equal(h.queue.state().running,'next-under',tc.name+': worker must stay running');
    }
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStarts(),1,tc.name+': must not restart worker');
    assert.equal(h.getTerminated(),1,tc.name+': worker must be terminated after completion');
    assert.equal(h.getStoreWrites(),1,tc.name+': safe change must persist once');
    assert.equal(h.getAccepted().length,1,tc.name+': safe change must invoke accept once');
    const saved=h.getStored()?.pcpMorningUg026;
    const expectedTarget=prepare(h.getSnapshot());
    assert(saved,tc.name+': must write pcpMorningUg026');
    assert.equal(saved.key,expectedTarget.key,tc.name+': saved key must match latest snapshot');
    assert.equal(saved.basis,expectedTarget.basis,tc.name+': saved basis must match latest snapshot');
    assert.equal(saved.day,expectedTarget.day,tc.name+': saved day must match target day');
    assert.equal(saved.owner,expectedTarget.owner,tc.name+': saved owner must match');
    assert.equal(saved.version,VER,tc.name+': saved version must match');
    assert.deepEqual(saved.entry.res,baseRes,tc.name+': saved entry must hold computed result');
    assert.equal(h.getAccepted()[0].entry.res,baseRes,tc.name+': accepted entry must hold computed result');
    assert(h.queue.state().finished.includes('next-under'),tc.name+': job must be marked finished');
    if(tc.name==='unrelated XP ticks + huge XP')savedSafeMorningRecord=saved;
    h.queue.stop();
  }
  assert(savedSafeMorningRecord,'must capture saved morning record for panel cache check');

  // Checked-member XP changes invalidate the in-flight result, even when the
  // value remains inside the old level-transition proof interval.
  for(const tc of [
    {name:'selected fractional XP ticks',uid:selected.u},
    {name:'simulated reserve fractional XP ticks',uid:simReserve.u}
  ]){
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    for(let step=0;step<8;step++){
      h.setSnapshot(withMon(h.getSnapshot(),tc.uid,{x:step+1}));
      h.queue.changed();
    }
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),0,tc.name+': stale fixed result must not persist');
    assert.equal(h.getAccepted().length,0,tc.name+': stale fixed result must not be accepted');
    h.queue.stop();
  }

  // 1b. Persisted morning record: unrelated XP hits stored cache without launching worker;
  // threshold-crossing XP (selected or simulated reserve) misses cache and launches worker.
  {
    clock.set(START_AT);
    const db={pcpMorningUg026:structuredClone(savedSafeMorningRecord)};
    const memStore={
      async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,db[k]]))},
      async set(patch){Object.assign(db,structuredClone(patch))}
    };
    let workerStarts=0;
    const hitAccepted=[];
    const hitSnap=withMon(baseSnap,unrelated.u,{x:101});
    const hitResult=await I.prepareRoute418(prepare(hitSnap),{
      store:memStore,
      signal:new AbortController().signal,
      valid:()=>true,
      url:'data/',
      accept:(entry,live)=>hitAccepted.push({entry,live}),
      makeWorker(){workerStarts++;throw Error('safe cached morning route must not launch worker')}
    });
    assert.equal(hitResult,'hit','unrelated XP must hit persisted morning route');
    assert.equal(workerStarts,0,'cache hit must not spawn worker');
    assert.equal(hitAccepted.length,1,'cache hit must deliver entry to accept');

    for(const [label,uid,xp] of [['selected',selected.u,needSel-1],['simulated reserve',simReserve.u,needRes-1]]){
      let starts=0,accepted=0,writes=0;
      const staleSnap=withMon(baseSnap,uid,{x:xp});
      const c=new AbortController();
      const pending=I.prepareRoute418(prepare(staleSnap),{
        store:{
          async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,db[k]]))},
          async set(){writes++}
        },
        signal:c.signal,
        valid:()=>true,
        url:'data/',
        accept(){accepted++},
        makeWorker(){
          return {
            postMessage(){starts++;c.abort()},
            terminate(){}
          };
        }
      });
      await assert.rejects(pending,/interrupted/);
      assert.equal(starts,1,label+' threshold-crossing XP must bypass persisted cache and launch worker');
      assert.equal(writes,0,label+' aborted miss must not write back');
      assert.equal(accepted,0,label+' aborted miss must not accept');
    }
  }

  // 2. In-flight XP threshold crossings (selected & simulated reserve, notified & un-notified)
  // MUST NOT write back and MUST NOT accept.
  const xpThresholdCases=[
    {name:'selected crosses level-up XP threshold (notified)',uid:selected.u,xp:needSel-1,notify:true},
    {name:'simulated reserve crosses level-up XP threshold (notified)',uid:simReserve.u,xp:needRes-1,notify:true},
    {name:'selected crosses level-up XP threshold (un-notified race)',uid:selected.u,xp:needSel-1,notify:false},
    {name:'simulated reserve crosses level-up XP threshold (un-notified race)',uid:simReserve.u,xp:needRes-1,notify:false}
  ];

  for(const tc of xpThresholdCases){
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    h.setSnapshot(withMon(baseSnap,tc.uid,{x:tc.xp}));
    if(tc.notify){
      h.queue.changed();
      assert.equal(h.queue.state().running,'next-under',tc.name+': XP-only change defers check to acceptance');
    }
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStarts(),1,tc.name+': single worker attempt');
    assert.equal(h.getStoreWrites(),0,tc.name+': stale XP threshold result must not write back');
    assert.equal(h.getStored(),null,tc.name+': store must remain empty');
    assert.equal(h.getAccepted().length,0,tc.name+': stale XP threshold result must not accept');
    assert(!h.queue.state().finished.includes('next-under'),tc.name+': rejected job must not be finished');
    h.queue.stop();
  }

  // 3. In-flight member/roster changes MUST invalidate result -> NO writeback, NO accept.
  const memberChangeCases=[
    {name:'selected levels up (notified)',mutate:s=>withMon(s,selected.u,{l:selected.l+1}),notify:true},
    {name:'selected rank changes (notified)',mutate:s=>withMon(s,selected.u,{r:selected.r-1}),notify:true},
    {name:'selected moves change (notified)',mutate:s=>withMon(s,selected.u,{b:['growl']}),notify:true},
    {name:'selected leaves box for pension (notified)',mutate:s=>withMon(s,selected.u,{w:'pension'}),notify:true},
    {name:'selected levels up (un-notified race)',mutate:s=>withMon(s,selected.u,{l:selected.l+1}),notify:false},
    {name:'selected leaves box (un-notified race)',mutate:s=>withMon(s,selected.u,{w:'pension'}),notify:false}
  ];

  for(const tc of memberChangeCases){
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    h.setSnapshot(tc.mutate(baseSnap));
    if(tc.notify){
      h.queue.changed();
      assert.equal(h.queue.state().running,'',tc.name+': member change must halt running job immediately');
      assert.equal(h.getTerminated(),1,tc.name+': worker must be terminated immediately');
    }
    // Even if fake worker still fires a late done event, nothing may be saved or accepted.
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),0,tc.name+': stale member result must not write back');
    assert.equal(h.getStored(),null,tc.name+': store must stay empty');
    assert.equal(h.getAccepted().length,0,tc.name+': stale member result must not accept');
    assert(!h.queue.state().finished.includes('next-under'),tc.name+': stale job must not be finished');
    h.queue.stop();
  }

  // 4. Clock crosses Paris daily reset while worker is in-flight -> NO writeback, NO accept.
  {
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    clock.set(baseTarget.reset+1000);
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),0,'reset-crossed result must not write back');
    assert.equal(h.getStored(),null,'store must remain empty after reset crossing');
    assert.equal(h.getAccepted().length,0,'reset-crossed result must not accept');
    assert(!h.queue.state().finished.includes('next-under'),'reset-crossed job must not be finished');
    h.queue.stop();
  }

  // 5. User cancellations (input / suspend / stop / direct AbortController) -> NO writeback, NO accept.
  for(const action of ['input','suspend','stop']){
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    h.queue[action]();
    assert.equal(h.queue.state().running,'','user '+action+' must stop running job');
    assert.equal(h.getTerminated(),1,'user '+action+' must terminate worker immediately');
    if(action==='input'){
      assert.equal(h.queue.state().away,false,'user input must leave idle state');
      assert(h.getEvents().some(e=>e.type==='active'),'user input must emit active event');
    }
    // Late fake worker delivery after cancellation must be completely ignored.
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),0,'user '+action+' must prevent writeback');
    assert.equal(h.getStored(),null,'store must stay empty after user '+action);
    assert.equal(h.getAccepted().length,0,'user '+action+' must prevent accept');
    assert(!h.queue.state().finished.includes('next-under'),'canceled job must not be finished');
    h.queue.stop();
  }

  // Direct prepareRoute418 external AbortController cancel.
  {
    clock.set(START_AT);
    const c=new AbortController();
    let storeWrites=0,accepted=0,terminated=0,deliver=null;
    const promise=I.prepareRoute418(baseTarget,{
      store:{async get(){return {}},async set(){storeWrites++}},
      signal:c.signal,
      valid:()=>true,
      url:'data/',
      accept(){accepted++},
      makeWorker(){
        return {
          postMessage(){deliver=()=>this.onmessage?.({data:{t:'done',res:baseRes}})},
          terminate(){terminated++}
        };
      }
    });
    await flush();
    assert(deliver,'direct worker must start');
    c.abort();
    deliver();
    await assert.rejects(promise,/interrupted/);
    await flush();
    assert.equal(terminated,1,'direct abort must terminate worker');
    assert.equal(storeWrites,0,'direct abort must not write back');
    assert.equal(accepted,0,'direct abort must not accept');
  }

  // 6. Fail-closed when fixed-route worker payload lacks XP proof metadata (UG-CACHE-AUDIT-20270102).
  {
    clock.set(START_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare});
    const w=await h.startJob();
    const legacyNoProof={
      ...baseRes,
      fixedPlan252:{
        day226:baseRes.fixedPlan252.day226,
        order224:baseRes.fixedPlan252.order224,
        count:baseRes.fixedPlan252.count,
        value:baseRes.fixedPlan252.value,
        checks:baseRes.fixedPlan252.checks,
        conditional:true
      }
    };
    w.deliverDone(legacyNoProof);
    await flush();
    assert.equal(h.getStoreWrites(),0,'proof-less fixed payload must fail closed without writeback');
    assert.equal(h.getStored(),null,'store must stay empty for proof-less fixed payload');
    assert.equal(h.getAccepted().length,0,'proof-less fixed payload must not accept');
    h.queue.stop();
  }

  console.log('PASS overnight idle accept/reject/cancel suite');
  return {clock,baseSnap,baseTarget,baseRes,savedSafeMorningRecord,unrelated,selected,simReserve,needSel,needRes};
}

async function runDaytimeSuite(clock){
  clock.set(DAYTIME_AT);
  const baseSnap=makeSave(clock.now(),128,{
    under:{sent:6,used:{}}
  });
  const prepare=snap=>I.route418(snap,PCP.ugRoster(snap),'standard',true,VER);
  const baseTarget=prepare(baseSnap);
  assert(baseTarget&&!baseTarget.reset,'daytime target must be same-day route');
  const baseRes=solveCold(baseTarget,'ug664-daytime');

  const checkedActors=new Set(baseRes.search.checkedXp689.map(row=>String(row[0])));
  const selectedIds=new Set(baseRes.route.flatMap(row=>row.team.map(String)));
  const unrelated=baseSnap.mons.find(m=>!checkedActors.has(m.u)&&!selectedIds.has(m.u)&&m.l<100);
  const selected=baseSnap.mons.find(m=>selectedIds.has(m.u)&&m.l<100);
  const simReserve=baseSnap.mons.find(m=>checkedActors.has(m.u)&&!selectedIds.has(m.u)&&m.l<100);
  assert(unrelated&&selected&&simReserve,'daytime fixture must provide unrelated, selected, and simulated-reserve members');
  const needSel=xpToNextLevel(baseSnap,selected);
  const needRes=xpToNextLevel(baseSnap,simReserve);

  // Only unrelated XP may be ignored while a fixed replay is running.
  for(const [label,uid] of [['unrelated',unrelated.u]]){
    clock.set(DAYTIME_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare,kind:'under',overnight:false,slot:'pcpRoute176v026'});
    const w=await h.startJob();
    h.setSnapshot(withMon(baseSnap,uid,{x:8}));
    h.queue.changed();
    assert.equal(h.queue.state().running,'under','daytime '+label+' XP must keep running');
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),1,'daytime '+label+' safe XP must persist');
    assert.equal(h.getAccepted().length,1,'daytime '+label+' safe XP must accept');
    assert.equal(h.getStored().pcpRoute176v026.key,prepare(h.getSnapshot()).key);
    assert(h.queue.state().finished.includes('under'));
    h.queue.stop();
  }

  // Unsafe XP threshold (selected & reserve) + member change + day rollover + user cancel -> NO writeback.
  const rejectCases=[
    {name:'daytime selected fractional XP',action:h=>{h.setSnapshot(withMon(baseSnap,selected.u,{x:8}));h.queue.changed()}},
    {name:'daytime reserve fractional XP',action:h=>{h.setSnapshot(withMon(baseSnap,simReserve.u,{x:8}));h.queue.changed()}},
    {name:'daytime selected XP threshold',action:h=>{h.setSnapshot(withMon(baseSnap,selected.u,{x:needSel-1}));h.queue.changed()}},
    {name:'daytime reserve XP threshold',action:h=>{h.setSnapshot(withMon(baseSnap,simReserve.u,{x:needRes-1}));h.queue.changed()}},
    {name:'daytime selected level-up',action:h=>{h.setSnapshot(withMon(baseSnap,selected.u,{l:selected.l+1}));h.queue.changed()}},
    {name:'daytime clock crosses Paris midnight',action:()=>{clock.set(PCP.resetAt479(DAYTIME_AT)+1000)}},
    {name:'daytime user input cancel',action:h=>{h.queue.input()}}
  ];
  for(const tc of rejectCases){
    clock.set(DAYTIME_AT);
    const h=createIdleHarness({clock,initialSnap:baseSnap,prepare,kind:'under',overnight:false,slot:'pcpRoute176v026'});
    const w=await h.startJob();
    tc.action(h);
    w.deliverDone(baseRes);
    await flush();
    assert.equal(h.getStoreWrites(),0,tc.name+': must not write back');
    assert.equal(h.getStored(),null,tc.name+': store must remain empty');
    assert.equal(h.getAccepted().length,0,tc.name+': must not accept');
    assert(!h.queue.state().finished.includes('under'),tc.name+': must not be finished');
    h.queue.stop();
  }

  console.log('PASS daytime idle accept/reject/cancel suite');
}

async function runPanelCacheSuite(ctx){
  const {clock,baseSnap,baseTarget,baseRes,savedSafeMorningRecord,unrelated,selected,simReserve,needSel,needRes}=ctx;
  let onChanged=null;
  const dispatched=[];
  global.browser={
    storage:{
      onChanged:{addListener(fn){onChanged=fn}},
      local:{async get(){return {}},async set(){}}
    }
  };
  global.Worker=class{
    postMessage(msg){if(msg.t==='run')dispatched.push(msg)}
    terminate(){}
  };
  require('../chrome/cache.js');
  assert.equal(typeof onChanged,'function','cache module must register storage listener');

  const cache=PCP_CACHE;
  const meta={game:{version:'test'}};
  const probe=(snap,routeOnly,expectedNeed,expectedWarm=false)=>{
    cache.byKey={};
    cache.byTag={};
    dispatched.length=0;
    const job={k:'ugday',fixed252:true,routeOnly};
    const info=cache.schedule(snap,null,meta,VER,{jobs:[job],force:true});
    assert.equal(info.need,expectedNeed);
    assert.equal(dispatched.length,expectedNeed);
    if(expectedNeed){
      assert.equal(!!dispatched[0].jobs[0].job.warm,expectedWarm);
    }else{
      assert.equal(info.cached,1,'cache hit must report cached=1');
      assert(cache.byTag.ugday,'cache hit must populate byTag.ugday');
      assert.equal(cache.byKey[cache.byTag.ugday].res,savedSafeMorningRecord.entry.res);
      assert.deepEqual(cache.byKey[cache.byTag.ugday].res,baseRes);
    }
    cache.stop();
  };

  onChanged({pcpMorningUg026:{newValue:savedSafeMorningRecord}},'local');
  clock.set(baseTarget.reset+1000);
  const live={
    ...baseSnap,
    lastTick:clock.now(),
    under:{...baseSnap.under,sent:0,used:{},day:PCP.ugDate(clock.now())}
  };

  // Safe morning reuse and full-guide warm seeding.
  probe(live,true,0);
  probe(live,false,1,true);
  probe(withMon(live,unrelated.u,{x:needSel-1}),true,0);
  probe(withMon(live,selected.u,{x:101}),true,1,false);
  probe(withMon(live,simReserve.u,{x:101}),true,1,false);

  // Threshold-crossing XP & member/owner changes invalidate both route reuse and warm seeding.
  probe(withMon(live,selected.u,{x:needSel-1}),true,1,false);
  probe(withMon(live,selected.u,{x:needSel-1}),false,1,false);
  probe(withMon(live,simReserve.u,{x:needRes-1}),true,1,false);
  probe(withMon(live,simReserve.u,{x:needRes-1}),false,1,false);
  probe(withMon(live,selected.u,{l:selected.l+1}),true,1,false);
  probe(withMon(live,selected.u,{b:['growl']}),true,1,false);
  probe({...live,seed:{id:42,since:123}},true,1,false);

  // Cleared or truncated stored morning record must not be reused.
  onChanged({
    pcpMorningUg026:{
      newValue:{
        ...savedSafeMorningRecord,
        entry:{...savedSafeMorningRecord.entry,res:{...baseRes,route:[]}}
      }
    }
  },'local');
  probe(live,true,1,false);
  onChanged({pcpMorningUg026:{newValue:null}},'local');
  probe(live,true,1,false);

  console.log('PASS panel morning cache accept/invalidate suite');
}

(async()=>{
  const clock=createClock(START_AT);
  const ctx=await runOvernightSuite(clock);
  await runDaytimeSuite(clock);
  await runPanelCacheSuite(ctx);
  console.log('PASS ug664-idle-accept');
})().catch(err=>{
  console.error(err);
  process.exitCode=1;
});
