'use strict';
// Use the production manifests, scheduler, event calculation and message listeners.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const event=()=>{const f=[];return {addListener:fn=>f.push(fn),emit:(...a)=>f.map(fn=>fn(...a))}};
async function boot(file){
  const manifest=JSON.parse(read(file)),alarms=new Map(),sent=[],cleared=[],clock=Date.UTC(2027,0,4,22);
  const data={pcpRem:{notify:true},pcpSnap:{seed:{id:1},eggs:[{id:1,hatchAt:clock+900000}]}};
  const changes=event(),messages=event(),installed=event(),perm=event(),level=event(),timers=new Map();
  let now=clock,status='granted',mode='ok',seq=0,queries=0;
  const api={runtime:{id:'extension',onMessage:messages,onInstalled:installed,onStartup:event(),getManifest:()=>manifest,getURL:f=>'extension://test/'+f},
    action:{onClicked:event()},tabs:{onActivated:event(),query:async()=>[]},permissions:{onAdded:perm,onRemoved:perm},
    alarms:{onAlarm:event(),getAll:async()=>[...alarms.values()],clear:async k=>alarms.delete(k),
      create:async(name,o)=>alarms.set(name,{name,scheduledTime:o.when,...o})},
    storage:{onChanged:changes,local:{get:async keys=>Object.fromEntries([].concat(keys).filter(k=>k in data).map(k=>[k,data[k]])),
      set:async o=>{Object.assign(data,o);changes.emit(Object.fromEntries(Object.keys(o).map(k=>[k,{newValue:o[k]}])),'local')}}}};
  if(manifest.permissions.includes('notifications'))api.notifications={
    getPermissionLevel:async()=>{queries++;return status},onPermissionLevelChanged:level,
    clear:async id=>{cleared.push(id);return true},
    create:async(id,options)=>{if(mode==='fail')throw Error('request rejected');if(mode==='silent')return;sent.push([id,options]);return id}
  };
  const ctx=vm.createContext({browser:api,Date:class extends Date{static now(){return now}},Intl,console,URL,
    setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id),
    fetch:async()=>({json:async()=>({})})});
  ctx.self=ctx;
  vm.runInContext(read('chrome/core.js'),ctx);
  vm.runInContext(read('chrome/reminders.js'),ctx);
  vm.runInContext(read('chrome/bg.js'),ctx);await tick();
  const call=async(pcp='test',sender={id:'extension',url:api.runtime.getURL('planner.html?tk=sample')})=>{
    const replies=[];messages.emit({pcp},sender,v=>replies.push(v));await tick();return replies;
  };
  const scheduled=()=>[...alarms.values()].filter(a=>a.name.startsWith('pcp|ev|'));
  return {sent,cleared,api,data,call,scheduled,alarms,perm,installed,clock,pcp:ctx.PCP,pcr:ctx.PCR,queries:()=>queries,
    advance:async ms=>{
      now+=ms;
      for(const [id,t] of [...timers])if(t.ms<=ms){timers.delete(id);await t.fn()}
      await tick();
    },
    setMode:v=>mode=v,access:async v=>{status=v;level.emit(v);await tick()},
    fire:async a=>{now=a.scheduledTime;alarms.delete(a.name);api.alarms.onAlarm.emit(a);await tick();await tick()},
    set:async o=>{await api.storage.local.set(o);await tick();
      for(const [id,t] of timers)if(t.ms===2000){timers.delete(id);await t.fn()}await tick()}
  };
}
for(const path of ['chrome/manifest.json','manifests/firefox-classic.json']){
  test(path+' install, update, scheduled receipt, pause and opt-out',async()=>{
    const b=await boot(path);
    assert.ok(b.api.notifications,'release missing notifications permission');
    assert.ok(b.scheduled().length);
    const first=b.scheduled()[0];b.alarms.delete(first.name);
    b.installed.emit({reason:'update'});await tick();assert(b.alarms.has(first.name),'restore missing alarm');
    assert.equal((await b.call())[0]?.status,'accepted');assert.equal(b.sent.length,1);
    await b.fire(first);assert(b.sent.some(([id])=>id.startsWith('pcp-egg')));
    const count=b.sent.length;
    await b.set({pcpPaused:true});assert.equal(b.scheduled().length,0);
    assert.equal((await b.call())[0].status,'paused');await b.fire(first);assert.equal(b.sent.length,count);
    await b.set({pcpPaused:false});assert(b.scheduled().length);
    await b.set({pcpRem:{notify:false}});assert.equal(b.scheduled().length,0);
    assert.equal((await b.call())[0].status,'off');await b.fire(first);assert.equal(b.sent.length,count);
  });
}
test('permissions, absent API, denied preference, silent and rejected creates, sender',async()=>{
  const b=await boot('chrome/manifest.json');
  assert.deepEqual(await b.call('test',{id:'foreign',url:'https://example.invalid/'}),[]);
  await b.access('denied');assert.equal((await b.call())[0]?.status,'denied');
  assert.equal(b.scheduled().length,0);assert.equal(b.sent.length,0);
  await b.access('granted');assert.ok(b.scheduled().length>0);
  b.setMode('fail');await b.fire(b.scheduled()[0]);assert(!b.data.pcpSent);
  assert.equal((await b.call('notify-status'))[0].status,'failed');
  for(const mode of ['fail','silent']){b.setMode(mode);assert.equal((await b.call())[0].status,'failed')}
  b.setMode('ok');assert.equal((await b.call())[0].status,'accepted');
  assert.equal((await b.call('notify-status'))[0].status,'ready');
  const original=b.api.notifications;delete b.api.notifications;
  b.perm.emit({permissions:['notifications']});await tick();
  assert.equal((await b.call())[0].status,'unavailable');assert.equal(b.scheduled().length,0);
  b.api.notifications=original;b.perm.emit({permissions:['notifications']});await tick();
  assert.ok(b.scheduled().length>0);assert.equal(b.sent.length,1);
  const n=b.queries();
  for(let i=0;i<120;i++)await b.set({pcpSnap:{...b.data.pcpSnap,money:i}});
  assert.equal(b.queries(),n,'unrelated battle updates must not poll notification permissions');
});

for(const manifest of ['chrome/manifest.json','manifests/firefox-classic.json']){
  test(manifest+' daily raid advances the shared serial, without replacing the daily pity',async()=>{
    const b=await boot(manifest),p=b.pcp,r=b.pcr,now=b.clock,date=p.ugDate(now);
    const seed={id:'synthetic-collector',since:26},snap={client640:true,readAt:now,seed,rst:{padDay:date},bossN:0};
    const pad=s=>r.events(s,{},null,now).find(e=>e.kind==='pad');
    const at=n=>({...snap,bossN:n});
    const notices=()=>b.sent.filter(([id])=>id.startsWith('pcp-pad|'));
    assert.equal(p.bossForecast736({...snap,bossN:undefined}),null);
    // Pick the first throw with room for a full warning interval. Use real
    // streaks so observing the same event from different views is covered.
    let serial=0;
    const thresholds=new Set();
    for(let i=0;i<50;i++){
      const f=p.bossForecast736(at(serial),{mode:'fixed'});
      assert.ok(f?.first);
      const target=serial+f.first;
      if(f.first>10){
        let first;
        for(let n=11;n>=1;n--){
          const e=pad(at(target-n));
          if(!first&&e){first=e;thresholds.add(n);assert.ok(n>=5&&n<=10)}
          if(first){
            assert.equal(e.key,first.key);
            assert.ok(e.body.includes(n+' 球'),e.body);
            assert.ok(!e.key.includes(seed.id));
          }
        }
        assert.ok(first);
      }
      serial=target;
    }
    assert.ok(thresholds.size>=3);
    const n=serial-2,s=at(n);
    assert.ok(pad(s));
    for(const patch of [{client640:false},{bossN:null},{bossN:-1},{bossN:0.2},{seed:null},
        {rst:{}},{rst:{padDay:'yesterday'}},{readAt:now-90000},{readAt:now+1}]){
      assert.equal(pad({...s,...patch}),undefined);
    }
    assert.equal(r.events(s,{on:{pad:false}},null,now).some(e=>e.kind==='pad'),false);
    await b.set({pcpSnap:s,pcpRem:{notify:true,on:{pad:false}}});assert.equal(notices().length,0);
    await b.set({pcpRem:{notify:true},pcpSnap:s});assert.equal(notices().length,1);
    const probes=b.queries();
    assert.notEqual(notices()[0][1].requireInteraction,true);
    for(let i=0;i<120;i++)await b.set({pcpSnap:{...s,money:i}});
    await b.set({pcpSnap:at(n+1)});await b.set({pcpSnap:at(n+1)});
    assert.equal(b.queries(),probes,'same pad target never polls permissions');
    assert.equal(notices().length,1);
    assert.deepEqual(b.cleared,[notices()[0][0]],'hide the obsolete ball count');
    assert.ok(!b.scheduled().some(a=>a.name.includes('pad|')));
    const next=n+2+p.bossForecast736(at(n+2),{mode:'fixed'}).first-1;
    await b.set({pcpSnap:{...at(next),rst:{}}});assert.equal(notices().length,1);
    await b.set({pcpSnap:at(next)});assert.equal(notices().length,2);
    const other={...snap,seed:{...seed,id:'other-party'}};
    other.bossN=p.bossForecast736(other,{mode:'fixed'}).first-1;
    assert.ok(pad(other));
    await b.access('denied');
    await b.set({pcpSnap:other});assert.equal(notices().length,2);
    assert.ok(b.cleared.includes(notices()[1][0]));
    await b.access('granted');
    assert.equal(notices().length,3);
    assert.notEqual(notices()[2][0],notices()[1][0]);
    await b.set({pcpPaused:true});assert.ok(b.cleared.includes(notices()[2][0]));
    await b.set({pcpPaused:false,pcpSnap:s});assert.equal(notices().length,3);
    const later=at(next+1+p.bossForecast736(at(next+1),{mode:'fixed'}).first-1);
    b.setMode('fail');await b.set({pcpSnap:later});
    assert.equal(notices().length,3);
    assert.ok(!b.data.pcpSent[pad(later).key]);
    b.setMode('ok');await b.advance(6000);await b.set({pcpSnap:later});
    assert.equal(notices().length,4,'failed request can retry');
    await b.advance(60000);
    assert.ok(b.cleared.includes(notices()[3][0]));
  });
}

for(const manifest of ['chrome/manifest.json','manifests/firefox-classic.json']){
  for(const stage of ['permission','create']){
    test(manifest+' ignores stale pad '+stage+' responses',async()=>{
      for(const change of ['opt-out','pause','expire','switch','advance','denied']){
        const b=await boot(manifest),now=b.clock,p=b.pcp,api=b.api.notifications;
        const snap={client640:true,seed:{id:'timed-raid',since:239},readAt:now,bossN:0,rst:{padDay:p.ugDate(now)}};
        const target=p.bossForecast736(snap,{mode:'fixed'}).first;
        assert.ok(target>2);
        snap.bossN=target-2;
        const key=p.padCue(snap,now).key,id='pcp-'+key;
        const method=stage==='create'?'create':'getPermissionLevel',real=api[method];
        let resolve;
        api[method]=(...args)=>{
          api[method]=real;
          return new Promise(done=>{resolve=()=>done(stage==='create'?real(...args):'granted')});
        };
        const put=async o=>{await b.api.storage.local.set(o);await tick()};
        await put({pcpSnap:snap});
        assert.equal(typeof resolve,'function',stage);
        if(change==='opt-out')await put({pcpRem:{notify:false}});
        if(change==='pause')await put({pcpPaused:true});
        if(change==='expire')await b.advance(61000);
        if(change==='switch')await put({pcpSnap:{...snap,seed:{id:'next',since:243},rst:{}}});
        if(change==='advance')await put({pcpSnap:{...snap,bossN:target-1}});
        if(change==='denied')await b.access('denied');
        resolve();await tick();await tick();
        const shown=b.sent.filter(([k])=>k===id);
        if(stage==='create')assert.ok(b.cleared.includes(id),change+' must withdraw the stale message');
        if(change==='advance'){
          assert.ok(b.data.pcpSent?.[key],change+' must retry with fresh count');
          assert.match(shown.at(-1)[1].message,/还需 1 球/);
        }else{
          if(stage==='permission')assert.equal(shown.length,0,change+' suppress before displaying');
          assert.ok(!b.data.pcpSent?.[key],change+' must not record a stale receipt');
        }
      }
    });
  }
}
