'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('../chrome/idle416.js');
require('../chrome/core.js');
require('../chrome/grad-view403.js');
const {create,execute,AFTER}=global.PCPIdle416;
const flush=()=>new Promise(ok=>setImmediate(ok));
function clock(){
  const timers=new Map();
  let id=0,t=0;
  return {
    now:()=>t,
    schedule(f,d){timers.set(++id,{f,due:t+d});return id},
    clear:i=>timers.delete(i),
    count:()=>timers.size,
    async advance(n){
      const end=t+n;
      for(let i=0;i<100;i++){
        const next=[...timers.entries()].sort((a,b)=>a[1].due-b[1].due)[0];
        if(!next||next[1].due>end){t=end;await flush();return}
        t=next[1].due;timers.delete(next[0]);next[1].f();await flush();
      }
      throw Error('timeout loop');
    }
  };
}
async function main(){
  assert.equal(AFTER,600000);
  {
    // An interrupted long route must not block the tower or keep the game
    // waking up every minute throughout a night of continuous growth.
    const c=clock(),runs=[],events=[],s={cycle:'continuous',nightOnly:true,snap:{level:1}};
    const jobs=['night','next-under','next-tower'].map(kind=>({kind,overnight:true,
      prepare:({snap})=>({key:kind+snap.level,reset:8*3600000,nightScope689:kind==='night'?'same':null}),
      run(item,signal){
        runs.push(kind);
        if(kind!=='next-under')return true;
        return new Promise(resolve=>signal.addEventListener('abort',()=>resolve(false),{once:true}));
      }
    }));
    const q=create({...c,allow:()=>true,snapshot:()=>({...s}),notify:e=>events.push(e),jobs});
    await c.advance(AFTER);
    for(let i=2;i<20&&!events.includes('idle');i++){
      await c.advance(30000);s.snap={level:i};q.changed();
    }
    console.log('night turns',runs);
    assert.deepEqual(runs.slice(0,3),['night','next-under','next-tower']);
    assert.ok(events.includes('idle'));assert.ok(runs.length<=6);
    assert.ok(q.state().pending.includes('next-under'));q.stop();assert.equal(c.count(),0);
  }
  {
    // Background XP, level-ups and catches used to cancel the whole pass.
    // Each card uses its own version. The two smaller jobs must get a turn
    // before rechecking the older cards against the most recent roster.
    const c=clock(),base=Date.parse('2026-12-30T23:30:00+08:00'),runs=[],levels=[],events=[];
    const s={cycle:'a',nightOnly:true,snap:{seed:{id:'a',since:1},story:{unlocked:101},
      mons:[{u:'a',i:1,l:20,r:3}],candy:{},bloc:{},under:{slots:[]}}};
    const prep=({snap})=>PCGraduateView.nightItem689(snap,base+c.now());
    const start=prep(s);
    const cards={kind:'night',overnight:true,prepare:prep,run(item,signal,valid){
      runs.push('night');
      if(runs.length>1&&runs.includes('next-tower'))return true;
      return new Promise(resolve=>{
        let timer,n=0;
        const step=()=>{
          if(!valid())return resolve(false);
          valid.progress?.();
          levels.push((valid.item||item).jobs.candy.snap.mons[0].l);
          if(++n===114)return resolve(true);
          timer=c.schedule(step,3000);
        };
        signal.addEventListener('abort',()=>{c.clear(timer);resolve(false)},{once:true});
        step();
      });
    }};
    const jobs=[cards,...['next-under','next-tower'].map(kind=>({kind,overnight:true,
      prepare:()=>({key:kind,reset:base+3600000}),run(){runs.push(kind);return true}}))];
    const q=create({...c,allow:()=>true,snapshot:()=>({...s}),notify:(a,b)=>events.push([a,b]),jobs});
    await c.advance(AFTER);
    const change=patch=>{s.snap={...s.snap,...patch};q.changed()};
    change({mons:[{...s.snap.mons[0],x:10}]});assert.equal(prep(s).key,start.key);
    for(let i=1;i<=10;i++){
      await c.advance(30000);
      const mons=[{...s.snap.mons[0],l:20+i}];
      if(i>=5)mons.push({u:'b',l:1,i:10});
      change({mons});
    }
    await c.advance(42000);
    console.log('night growth',runs,levels.length,'cards,',events.filter(([e])=>e==='stop').length,'cancellations');
    assert.deepEqual(runs,['night','next-under','next-tower']);
    assert.equal(levels.length,114);assert.equal(levels.at(-1),30);
    assert.deepEqual(q.state().pending,['night']);
    assert.ok(!events.some(([e,k])=>e==='done'&&k==='night'));
    await c.advance(60000);
    assert.deepEqual(runs,['night','next-under','next-tower','night']);
    assert.ok(q.state().finished.includes('night'));q.stop();assert.equal(c.count(),0);
    for(const patch of [{lockOnly:true},{linkSide:'to'},{seed:{id:'b',since:1}},{candy:{run:{}}},{client640:true},
      {eventTeams:{candy:['a']}},{under:{slots:[{mons:['a']}]}}]){
      const input={...s},t=clock();
      const test=create({...t,allow:()=>true,snapshot:()=>({...input}),jobs:[{...cards,run:()=>new Promise(()=>{})}]});
      await t.advance(AFTER);assert.equal(test.state().running,'night');
      input.snap={...s.snap,...patch};test.changed();
      assert.equal(test.state().running,'',JSON.stringify(patch));test.stop();assert.equal(t.count(),0);
    }
  }
  {
    const c=clock(),runs=[],events=[],s={cycle:'test',snap:{},nightOnly:true};
    const q=create({...c,allow:()=>true,snapshot:()=>s,notify:e=>events.push(e),jobs:[
      {kind:'night',overnight:true,prepare:()=>({key:'today+1',reset:8*3600000}),run(){runs.push('fail');throw Error('offline')}},
      {kind:'next-under',overnight:true,prepare:()=>({key:'ug',reset:8*3600000}),run(){runs.push('ok');return true}}
    ]});
    await c.advance(AFTER+300000-1);assert.deepEqual(runs,['fail','ok']);assert(!events.includes('idle'));
    await c.advance(901);assert.deepEqual(runs,['fail','ok','fail']);assert.equal(events.at(-1),'idle');
    assert.deepEqual(q.state().pending,['night']);q.stop();
  }
  {
  const c=clock(),s={cycle:'owner|day',snap:{},selection:'a'};
  let scans=0,done=0;
  const batch=create({...c,allow:()=>true,snapshot:()=>s,jobs:[
    {kind:'none',prepare(){scans++}},
    ...['a','b','c','d'].map(kind=>({kind,prepare:()=>({key:kind}),run:async()=>{done++;return true}}))
  ]});
  await c.advance(AFTER+3600);
  assert.deepEqual([scans,done],[1,4]);
  await c.advance(300000);
  assert.deepEqual([scans,done],[2,4]);
  batch.stop();
  }
  {
    const c=clock(),snap={},events=[];let ready,ok=true,resume,cancelled=0;
    const idle={request(f){ready=f;return 1},cancel(){ready=null;cancelled++}};
    const mobile=create({...c,limited:()=>true,allow:()=>ok,idle,snapshot:()=>({cycle:'m',snap}),
      jobs:['first','second'].map(kind=>({kind,prepare:()=>({key:kind}),run(){
        events.push(kind);return new Promise(resolve=>{resume=resolve});
      }}))});
    await c.advance(AFTER);assert(ready);assert.deepEqual(events,[]);
    mobile.input();assert(!ready&&cancelled===1);
    await c.advance(AFTER);ready();ready=null;
    await c.advance(2300);resume(true);await flush();
    // One 2.3s slice and a 20.7s rest give a 10% background duty cycle.
    await c.advance(9*2300-1);assert(!ready);await c.advance(1);assert(ready);
    ok=false;mobile.changed();assert(!ready&&cancelled===2);
    ok=true;await c.advance(60000);ready();assert.deepEqual(events,['first','second']);
    resume(true);await flush();mobile.stop();assert.equal(c.count(),0);
  }
  const t=clock(),runs=[],end=[],status=[];
  let active=0,ok=true,cycle='a|day1',snap={v:1};
  const job=kind=>({kind,prepare:({snap})=>({key:kind+snap.v}),run(item,signal,valid){
    assert.equal(active++,0);assert(valid());runs.push(item.key);
    return new Promise(resolve=>{
      let done=false;
      const settle=result=>{if(!done){done=true;active--;resolve(result)}};
      signal.addEventListener('abort',()=>settle(false),{once:true});
      end.push(()=>settle(true));
    });
  }});
  const q=create({...t,allow:()=>ok,snapshot:()=>({cycle,snap}),jobs:[job('bloc'),job('candy')],notify:(s,k)=>status.push([s,k])});
  await t.advance(AFTER-1);assert.deepEqual(runs,[]);
  for(let i=0;i<1000;i++)q.input();
  assert.equal(t.count(),1);
  await t.advance(AFTER-1);assert.deepEqual(runs,[]);
  await t.advance(1);assert.deepEqual(runs,['bloc1']);
  q.input();assert.equal(active,0);assert(!q.state().away);
  end[0]();await t.advance(AFTER-1);assert.deepEqual(q.state().finished,[]);
  await t.advance(1);snap={v:1,money:30};q.changed();assert.equal(active,1);
  end.at(-1)();await flush();assert.deepEqual(q.state().finished,['bloc']);
  await t.advance(899);assert.equal(active,0);
  await t.advance(1);assert.equal(q.state().running,'candy');
  ok=false;q.changed();assert.equal(active,0);await t.advance(60000);assert.equal(active,0);
  ok=true;await t.advance(60000);assert.equal(q.state().running,'candy');
  cycle='b|day1';q.changed();assert.equal(active,0);
  await t.advance(60000);assert.equal(q.state().running,'bloc');assert.deepEqual(q.state().finished,[]);
  cycle='b|day2';q.changed();assert.equal(active,0);await t.advance(60000);
  snap={v:2};q.changed();assert.equal(active,0);
  await t.advance(60000);assert.equal(runs.at(-1),'bloc2');
  end.at(-1)();await flush();await t.advance(900);assert.equal(runs.at(-1),'candy2');
  end.at(-1)();await flush();await t.advance(900);assert.deepEqual(q.state().finished,['bloc','candy']);
  const n=runs.length;await t.advance(300000);assert.equal(runs.length,n);
  await t.advance(300000);assert.equal(runs.length,n);
  q.input();await t.advance(AFTER+1);assert.equal(runs.length,n);
  q.stop();assert.equal(t.count(),0);assert.equal(active,0);
  const u=clock(),jobs=[job('limit'),{kind:'throw',prepare:()=>({key:'throw'}),run(){throw Error('interrupted')}},
    {kind:'skip',prepare:()=>({key:'skip'}),run:async()=> 'hit'}];
  const r=create({...u,allow:()=>true,snapshot:()=>({cycle,snap}),jobs});
  await u.advance(AFTER);assert.equal(active,1);await u.advance(19499);assert.equal(active,1);
  await u.advance(1);assert.equal(active,0);
  await u.advance(1800);assert.deepEqual(r.state().finished,['skip']);r.stop();assert.equal(u.count(),0);
  {
    // A 32-run comparison can exceed 19.5 seconds while producing real
    // results. That is different from a worker sending nothing at all.
    const c=clock(),runs=[],done=[],events=[];
    const job={kind:'long',paced:true,prepare:()=>({key:'first'}),run(item,signal,valid){
      runs.push(c.now());
      return new Promise(resolve=>{
        let n=0;
        function step(){
          if(signal.aborted)return;
          valid.progress?.();
          if(++n===4){done.push(c.now());return resolve(true)}
          c.schedule(step,10000);
        }
        c.schedule(step,10000);
        signal.addEventListener('abort',()=>resolve(false),{once:true});
      });
    }};
    const q=create({...c,jobs:[job],allow:()=>true,snapshot:()=>({cycle:'one'}),notify:(type,kind)=>events.push([type,kind])});
    await c.advance(AFTER+40000);
    assert.equal(done.length,1,'active factory must outlive a single worker timeout');
    assert.deepEqual(q.state().finished,['long']);
    assert.equal(runs.length,1);q.stop();assert.equal(c.count(),0);
  }
  {
    const c=clock(),trace=[];
    const q=create({...c,allow:()=>true,snapshot:()=>({cycle:'one'}),jobs:[
      {kind:'stuck',paced:true,prepare:()=>({key:'stuck'}),run(item,signal){
        trace.push('stuck');return new Promise(ok=>signal.addEventListener('abort',()=>ok(false),{once:true}));
      }},
      {kind:'short',prepare:()=>({key:'fast'}),run(){trace.push('short');return true}}
    ]});
    await c.advance(AFTER+21400);
    assert.deepEqual(trace,['stuck','short']);
    await c.advance(10*60000);
    assert.deepEqual(trace,['stuck','short','stuck'],'one retry per unattended stretch, no starvation');
    assert.deepEqual(q.state().pending,['stuck']);q.stop();assert.equal(c.count(),0);
    console.log('PASS idle factory watchdog, stalled worker timeout and bounded retry');
  }
  {
    // A stopped worker must not hold the queue until Paris midnight.
    const c=clock(),trace=[],events=[];
    const start=(kind,run)=>({kind,overnight:true,prepare:()=>({key:kind,reset:8*3600000}),run});
    const queue=create({...c,allow:()=>true,snapshot:()=>({cycle:'late',nightOnly:true}),notify:e=>events.push(e),jobs:[
      start('first',(_,signal)=>new Promise(ok=>{
        trace.push('stalled');signal.addEventListener('abort',()=>{trace.push('aborted');ok(false)},{once:true});
      })),
      start('second',()=>{trace.push('ok');return true})
    ]});
    await c.advance(AFTER+5*60000-1);assert.deepEqual(trace,['stalled']);
    await c.advance(901);assert.deepEqual(trace,['stalled','aborted','ok'],'stalled worker must yield to other overnight modes');
    await c.advance(11*60000);
    assert.deepEqual(trace,['stalled','aborted','ok','stalled','aborted']);
    assert.equal(events.at(-1),'idle');queue.stop();assert.equal(c.count(),0);
  }
  {
    // Real progress and intentional rests extend the watchdog, never reset.
    const c=clock(),trace=[],reset=AFTER+12*60000;
    const queue=create({...c,allow:()=>true,snapshot:()=>({cycle:'clock',nightOnly:true}),jobs:[{
      kind:'overnight',overnight:true,prepare:()=>({key:'clock',reset}),
      run(_,signal,valid){
        return new Promise(ok=>{
          c.schedule(()=>valid.progress?.(7*60000),3*60000);
          signal.addEventListener('abort',()=>{trace.push(c.now());ok(false)},{once:true});
        });
      }
    }]});
    await c.advance(reset-1);assert.deepEqual(trace,[]);
    await c.advance(1);assert.deepEqual(trace,[reset]);queue.stop();assert.equal(c.count(),0);
  }
  {
    // Reaching another job's retry time cannot grant a third attempt.
    const c=clock(),runs=[];
    const queue=create({...c,allow:()=>true,snapshot:()=>({cycle:'stagger'}),jobs:[
      {kind:'short',prepare:()=>({key:'s'}),run(){runs.push('s');return false}},
      {kind:'other',prepare:()=>({key:'o'}),run(){runs.push('o');throw Error('offline')}}
    ]});
    await c.advance(AFTER+6*60000);
    assert.deepEqual(runs,['s','o','s','o']);queue.stop();
    console.log('PASS overnight no-progress release, reset deadline and staggered retry limits');
  }
  // A long unattended window gets the lighter schedule. The final
  // 90-minute review retains the previous speed and exactly the same work.
  for(const [minutes,ratio] of [[240,19],[90,9],[35,9]]){
    const c=clock(),trace=[],reset=AFTER+minutes*60000;
    const q=create({...c,allow:()=>true,snapshot:()=>({cycle:'clock',nightOnly:true}),jobs:[{
      kind:'next-candy',overnight:true,prepare:()=>({key:'night',reset}),
      async run(_,signal,valid){
        await new Promise(ok=>c.schedule(ok,300));
        await valid.rest();
        trace.push(c.now());return true;
      }
    }]});
    const finish=AFTER+300*(ratio+1);
    await c.advance(finish-1);assert.deepEqual(trace,[],'early return '+minutes);
    await c.advance(1);assert.deepEqual(trace,[finish]);
    q.stop();assert.equal(c.count(),0);
    const msg=PCPIdle416.request418({reset:Date.now()+minutes*60000,snap:{}},'data/');
    assert.equal(msg.nightRest843,ratio);
  }
  let terms=0,posts=0,late;
  const w={postMessage(m){posts++;this.onmessage({data:{t:'prog'}});this.onmessage({data:{t:'done',value:m}})},terminate(){terms++}};
  const abort=new AbortController();
  const wait=execute(()=>new Promise(resolve=>late=resolve),'a',7,abort.signal);
  await flush();abort.abort();await assert.rejects(wait,/interrupted/);late(w);await flush();
  assert.deepEqual([terms,posts],[1,0]);
  const got=await execute(()=>w,'b',8,new AbortController().signal);
  assert.equal(got.value,8);assert.deepEqual([terms,posts],[2,1]);
  await assert.rejects(execute(()=>w,'c',9,abort.signal),/interrupted/);
  assert.equal(posts,1);
  const file=fs.readFileSync('chrome/game.js','utf8'),start=file.indexOf('  if(globalThis.PCPIdle416&&');
  const guards={},doc={},root={dataset:{}},bat={level:.20,charging:false,addEventListener:(e,f)=>guards[e]=f};
  let opts;
  const context={PCPIdle416:{AFTER,create(o){opts=o;return {input(){},changed(){}}}},PCGraduateView:{precompute416(){}},
    B:{storage:{local:{}},runtime:{getURL:x=>x}},idleQueue416:null,idleBattery416:null,pendingBattery489:false,
    window:{addEventListener(){}},document:{documentElement:root,hidden:false,addEventListener(){},querySelector(){return doc.open}},
    onWin(){},dead:()=>false,paused:false,saving110:()=>false,tabOwner:{blocked:false},panelActive:false,towerBusy:false,
    roamBusy222:false,wildFastTimer:0,AUTO:{},conflict103:()=>false,readBattery220:()=>bat};
  assert(start>0);
  vm.runInNewContext(file.slice(start,file.lastIndexOf('\n})();')),context);
  const allowed=()=>opts.allow(AFTER);
  assert(opts&&!allowed());assert(guards.levelchange&&guards.chargingchange);
  bat.charging=true;assert(allowed());bat.charging=false;bat.level=.25;assert(!allowed());
  bat.level=.3;assert(allowed());
  for(const open of [true,false]){
    context.panelActive=open;assert(!opts.allow(AFTER-1));assert(allowed());
  }
  for(const k of ['towerBusy','roamBusy222','wildFastTimer','paused']){
    context[k]=true;assert(!allowed(),k);context[k]=false;
  }
  context.document.hidden=true;assert(!allowed());context.document.hidden=false;
  context.tabOwner.blocked=true;assert(!allowed());context.tabOwner.blocked=false;
  doc.open=true;assert(!allowed());doc.open=false;assert(allowed());
  for(const who of ['wild','set-team','ug-dispatch','reset']){
    context.AUTO={who,until:Date.now()+5000};assert(!allowed(),who);
  }
  context.AUTO={who:'hunt',until:Date.now()+5000};assert(allowed());
  context.wildFastTimer=1;assert(!allowed());context.wildFastTimer=0;
  doc.open=true;assert(!allowed());doc.open=false;
  context.document.hidden=true;assert(!allowed());context.document.hidden=false;
  const s={seed:{since:1,id:1},mons:[{u:'demo',i:1,l:5,r:1}],story:{}};
  const j={day:PCP.ugDate(),kind:'candy',snap:s,arg:'dragon',used:0,left:2};
  const sign=PCGraduateView.signature(j),changed=fields=>PCGraduateView.signature({...j,snap:{...s,...fields}});
  assert.equal(sign,changed({money:200,readAt:45,mons:[{...s.mons[0],x:30}]}));
  for(const field of [{seed:{id:2,since:1}},{mons:[{...s.mons[0],r:2}]},{mons:[{...s.mons[0],b:['rest']}]},{eventTeams:{candy:['demo']}}]){
    assert.notEqual(sign,changed(field));
  }
  assert.notEqual(sign,PCGraduateView.signature({...j,includeFuture:true}));
  const slot='pcpGraduate403_candy';
  const record={key:sign+'|',res:{kind:'candy',now:{}},exact:{n:32}};
  const store={async get(k){assert.deepEqual(k,[slot,'pcpChecked403_candy']);return {[slot]:record}},async set(){assert.fail('a hit must not rewrite the prior result')}};
  const p=await PCGraduateView.precompute416(j,{store,valid:()=>true,makeWorker(){assert.fail('unnecessary replay')}});
  assert.equal(p,'hit');
  console.log('PASS idle 10 min, one timer/worker, priority, battery, day/owner, signatures, budget, cancellation and cache');
}
main().catch(e=>{console.error(e);process.exitCode=1});
