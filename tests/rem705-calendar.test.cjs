'use strict';
// Inject only the wall clock. Use the shipped timezone conversions, event
// selectors, background schedule and notification listeners unchanged.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base=process.argv.includes('--baseline'),root=process.env.CHROME515||'chrome';
const read=name=>base?require('node:child_process').execFileSync('git',['show','c3120c2e:chrome/'+name],{encoding:'utf8',windowsHide:true}):fs.readFileSync(root+'/'+name,'utf8');
const bg=read('bg.js'),source=read('reminders.js'),min=60000,hour=60*min;
const at=s=>Date.parse(s+'+08:00'),tick=()=>new Promise(r=>setImmediate(r));
const t=at('2026-12-29T07:00:00'),sun=at('2026-07-07T06:00:00');
const snap={seed:{since:701,id:7},eggs:[],tradeDeadlines214:[]};
const prefs={notify:true,on:{daily:true,weekly:true,berry:false,trade:false,egg:true,world:false,mega:false}};
function calendar(){
  const c={Intl};vm.runInNewContext(source,c);
  const p=c.PCR;
  let rows=0;
  for(const [when,weekly] of [[t,true],[sun,true],[at('2026-03-29T07:00:00'),false],
       [at('2026-03-30T06:00:00'),false],[at('2026-10-25T06:00:00'),false],[at('2026-10-26T07:00:00'),false]]){
    for(const offset of [-1,0,10,20*min,hour-1,hour,2*hour,3*hour-1,3*hour]){
      const now=when+offset,ev=p.events(snap,prefs,null,now);
      const active=Array.from(p.due(ev,now),e=>e.key);
      const expected=[];
      if(!base&&offset>=0){
        if(offset<hour)expected.push('daily|'+when);
        if(weekly&&offset<3*hour)expected.push('weekly|'+when);
      }
      assert.deepEqual(active,expected,new Date(now).toISOString());
      assert.equal(ev.filter(e=>e.kind==='daily'&&e.at>now).length,1);
      assert.equal(ev.filter(e=>e.kind==='weekly'&&e.at>now).length,1);
      assert.equal(p.nextParis(null,0,0,now),ev.find(e=>e.at>now&&e.kind==='daily').at);
      assert.equal(new Set(ev.map(e=>e.key)).size,ev.length);rows++;
    }
  }
  for(const kind of ['daily','weekly']){
    const cfg={on:{daily:false,weekly:false,[kind]:true}};
    const active=p.due(p.events(snap,cfg,null,t),t);
    assert.deepEqual(Array.from(active,e=>e.kind),base?[]:[kind]);
  }
  assert.deepEqual(Array.from(p.events(null,prefs,null,t)),[]);
  console.log('PASS',rows,'calendar instants, winter, summer, clock changes, toggles; active at Tuesday reset',base?0:2);
}
function create(now=t-min){
  const alarms=new Map(),notes=[],callbacks=[],saved={},failures=[],watchers=[];
  const stats={reads:0,writes:0,events:0};
  let state=structuredClone(snap),settings=structuredClone(prefs);
  const ctx={Intl,console,BG_PAUSED:false,BG_REV:1,Date:class extends Date{static now(){return now}},
    bgSwallow588:(k,e)=>failures.push([k,String(e)]),bgActive:async()=>!ctx.BG_PAUSED,load:async()=>({snap:state,prefs:settings,data:{}}),
    P:async k=>{if(k==='pcpSent')stats.reads++;return structuredClone(saved)},
    B:{runtime:{getURL:q=>q},storage:{local:{set:async x=>{stats.writes++;Object.assign(saved,structuredClone(x))}},
      onChanged:{addListener:fn=>watchers.push(fn)}},notifications:{create:async id=>{notes.push(id);return id}},
      alarms:{onAlarm:{addListener:fn=>callbacks.push(fn)},
        getAll:async()=>[...alarms.values()],clear:async k=>alarms.delete(k),
        create:(name,o)=>alarms.set(name,{name,scheduledTime:o.when})}}};
  vm.createContext(ctx);vm.runInContext(source,ctx);
  const real=ctx.PCR.events;ctx.PCR.events=(...args)=>{stats.events++;return real(...args)};
  const i=bg.indexOf('let RSIG='),j=bg.indexOf('// 扩展刚装上',i);
  assert.ok(i>=0&&j>i);
  vm.runInContext(bg.slice(i,j),ctx);
  assert.equal(callbacks.length,1);
  return {ctx,alarms,notes,saved,failures,stats,state,settings,watchers,
    time:v=>{now=v},schedule:()=>ctx.reschedule(),
    due:v=>{now=v;const rows=[...alarms.values()].filter(x=>x.scheduledTime<=v);
      for(const a of rows)alarms.delete(a.name);
      for(const a of rows)callbacks[0](a);return rows.length},
    pulse:(name='pcp|ev|old')=>callbacks[0]({name,scheduledTime:now})};
}
async function cold(){
  const gets=[],listeners=[];
  const c={P:keys=>new Promise(ok=>gets.push(ok)),PCR:{norm:v=>v},
    B:{storage:{onChanged:{addListener:f=>listeners.push(f)}}},megaData:async()=>({})};
  const start=bg.indexOf('// 0.2.9.6：快照和提醒设置读一次'),end=bg.indexOf('let RSIG=',start);
  assert.ok(start>0&&end>start);
  vm.runInNewContext(bg.slice(start,end),c);
  const requests=[c.load(),c.load()];
  await tick();
  for(const f of listeners)f({pcpSnap:{newValue:{id:2}}},'local');
  for(const ok of gets)ok({pcpSnap:{id:1},pcpRem:{leadMin:10}});
  const results=await Promise.all(requests);
  assert.equal(gets.length,base?2:1);
  for(const r of results){assert.equal(r.snap.id,base?1:2);assert.equal(r.prefs.leadMin,10)}
  console.log('PASS concurrent cold reads',gets.length,'and pending account change',results[0].snap.id);
}
async function check(){
  calendar();
  await cold();
  const a=create();
  a.state.eggs=[{id:1,laidAt:t-10*min,hatchAt:t,shiny:true},{id:2,laidAt:t-9*min,hatchAt:t}];
  await a.schedule();
  const rings=a.due(t+10);await tick();await tick();
  const out={rings,notices:a.notes.length,unique:new Set(a.notes).size,reads:a.stats.reads,writes:a.stats.writes};
  if(base){
    assert.equal(rings,4);assert.equal(out.unique,2);assert.ok(out.notices>out.unique);
  }else{
    assert.deepEqual(out,{rings:1,notices:4,unique:4,reads:1,writes:1});
    assert.ok([...a.alarms.values()].some(x=>x.scheduledTime===t+24*hour));
    assert.ok([...a.alarms.values()].some(x=>x.scheduledTime===t+168*hour));
    assert.equal(Object.keys(a.saved.pcpSent).length,4);
    const before=a.notes.length;
    for(let i=0;i<8;i++)a.pulse();
    await tick();await tick();
    assert.equal(a.notes.length,before);assert.equal(a.stats.reads,2);
    assert.equal(a.due(t+24*hour),1);
    await tick();await tick();assert.equal(a.notes.length,5);
  }
  assert.deepEqual(a.failures,[]);
  if(!base){
    const twins=create(t);
    twins.settings.on={...twins.settings.on,daily:false,weekly:false};
    twins.state.eggs=[{id:4,uid:3,hatchAt:t},{id:4,uid:2,hatchAt:t,shiny:true}];
    await twins.ctx.fire();
    assert.equal(new Set(twins.notes).size,2);
    twins.state.eggs.reverse();await twins.ctx.fire();assert.equal(twins.notes.length,2);
    const eggs=when=>twins.ctx.PCR.due(twins.ctx.PCR.events(twins.state,twins.settings,{},when),when);
    assert.equal(eggs(t+hour-1).length,2);assert.equal(eggs(t+hour).length,0);
    const legacy=eggs(t)[0].legacyKey;twins.saved.pcpSent={[legacy]:t};
    await twins.ctx.fire();assert.equal(twins.notes.length,2,'old receipts survive update');
    for(const egg of twins.state.eggs)delete egg.uid;
    assert.equal(new Set(eggs(t).map(e=>e.key)).size,2);
    console.log('PASS same-species eggs, reorder, legacy receipt, full display window');
    const denied=create(t),allowed=[];
    denied.ctx.B.notifications.create=async(id,opts)=>{
      if('requireInteraction' in opts||id.includes('weekly'))throw Error('not supported');
      allowed.push(id);return id;
    };
    await denied.ctx.fire();
    assert.deepEqual(allowed,['pcp-daily|'+t]);
    assert.deepEqual(Object.keys(denied.saved.pcpSent),['daily|'+t]);
    denied.ctx.B.notifications.create=async id=>{allowed.push(id);return id};
    await denied.ctx.fire();
    assert.deepEqual(allowed,['pcp-daily|'+t,'pcp-weekly|'+t]);
    const changed=create(t),calls=[];
    changed.ctx.B.notifications.create=async id=>{
      calls.push(id);changed.ctx.load=async()=>({snap:{seed:{id:5}},prefs,data:{}});throw Error('blocked');
    };
    await changed.ctx.fire();
    assert.equal(calls.length,2);assert.equal(changed.stats.writes,0);
    console.log('PASS only accepted notifications recorded, retry after failure and account switch');
  }
  const b=create();
  await b.schedule();b.alarms.clear();b.ctx.BG_REV+=2;
  await b.schedule();
  assert.equal(b.alarms.size,base?0:1);
  const c=create(at('2026-10-20T06:00:00'));
  await c.schedule();
  if(!base)assert.ok([...c.alarms.values()].some(x=>x.scheduledTime===at('2026-10-27T07:00:00')),'169-hour week');
  const p=create();
  await p.schedule();p.time(t);p.pulse();p.ctx.BG_PAUSED=true;p.ctx.BG_REV++;
  await tick();assert.deepEqual(p.notes,[]);
  const q=create();q.settings.notify=false;
  await q.schedule();q.time(t);q.pulse();await tick();
  assert.equal(q.alarms.size,0);assert.deepEqual(q.notes,[]);
  const r=create();await r.schedule();r.due(t+21*min);await tick();
  assert.deepEqual(r.notes,[],'20-minute notification limit stays in force');
  const s=create(t);s.state.eggs=[{id:1,hatchAt:t}];
  s.ctx.P=async()=>{
    s.ctx.load=async()=>({snap:s.state,prefs:{...prefs,notify:false},data:{}});
    return {};
  };
  s.pulse();await tick();
  assert.equal(s.notes.length,base?1:0,'disabled during receipt read');
  const x=create();
  await x.schedule();
  for(let n=1;n<=120;n++){
    x.state.under={sent:n};x.state.story={unlocked:n};x.state.candy={n};
    await x.schedule();
  }
  assert.equal(x.stats.events,base?121:1);
  console.log('PASS',x.stats.events,'computations for initial schedule + 120 unrelated changes');
  const y=create(),timers=new Map();let counter=0,stamp=0;
  Object.assign(y.ctx,{RQ:0,cancelBgTimer:id=>timers.delete(id),
    bgTimer(fn,ms){timers.set(++counter,{fn,at:stamp+ms});return counter}});
  for(let n=0;n<20;n++){
    stamp=n*90;
    for(const f of y.watchers)f({pcpSnap:{newValue:{money:n}}},'local');
  }
  assert.equal(timers.size,1);
  const timer=[...timers.values()][0];
  assert.equal(counter,base?20:1);assert.equal(timer.at,base?3710:2000);
  y.state.eggs=[{id:1,hatchAt:t-100}];
  timers.clear();await timer.fn();await tick();
  assert.ok([...y.alarms.values()].some(x=>x.scheduledTime===t-100));
  for(const f of y.watchers)f({pcpRem:{newValue:{notify:false}}},'local');
  assert.equal(timers.size,1);
  console.log('PASS burst',counter-1,'timers, first wake',timer.at,'ms, includes most recent egg');
  console.log('PASS',base?'baseline':'current',out,'rearmed after resume',b.alarms.size);
}
check().catch(e=>{console.error(e);process.exitCode=1});
