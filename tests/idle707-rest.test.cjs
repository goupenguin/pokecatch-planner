'use strict';
// Run the real game queue, policy, alarm clock and event listeners with
// a deterministic wall clock. Only the two worker results are fixtures.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=process.argv.includes('--baseline'),dir=process.env.CHROME515||'chrome';
const read=f=>base?require('node:child_process').execFileSync('git',['show','def663b6:chrome/'+f],{encoding:'utf8',maxBuffer:8e6,windowsHide:true}):fs.readFileSync(dir+'/'+f,'utf8');
const game=read('game.js'),i=game.indexOf('  if(globalThis.PCPIdle416&&'),j=game.indexOf('\n})();',i);
assert.ok(i>0&&j>i);
const min=60000,h=60*min,day=24*h,flush=()=>new Promise(resolve=>setImmediate(resolve));
function make(start,night=false){
  let t=Date.parse(start+'+08:00'),seq=0,wakes=0;
  const events={},pending=new Map(),runs=[],writes=[],battery={level:.8,charging:false,
    addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]};
  const snap=id=>({seed:{since:id*8,id},mons:[{u:1,i:4,l:30}],money:7});
  const dom={addEventListener(k,f){events[k]=f},removeEventListener:k=>delete events[k]};
  const ctx=vm.createContext({AbortController,Intl,Date:class extends Date{static now(){return t}},
    setTimeout(fn,ms){pending.set(++seq,{fn,at:t+ms});return seq},clearTimeout:id=>pending.delete(id),
    ...dom,__pcpOnCh:f=>events.storage=f,document:{...dom,hidden:false,documentElement:{dataset:{}},querySelector:()=>null},
    B:{runtime:{getURL:x=>x},storage:{local:{set:x=>writes.push(x.pcpIdleStatus575.status)}}},
    PLAN:{},PCInvestView:{request:(kind,s)=>({kind,id:s.seed.id})},
    PCGraduateView:{signature:j=>j.kind+'|'+j.id,precompute416:j=>{runs.push(j.kind+j.id);return j.kind==='bloc'?'hit':true}},
    readBattery220:()=>battery,pendingBattery489:false,dayL:()=>ctx.PCP.ugDate(),
    program8:()=>0,DAY:null,dead:()=>false,paused:false,saving110:()=>false,tabOwner:{blocked:false},
    panelActive:false,towerBusy:false,roamBusy222:false,wildFastTimer:0,AUTO:{},conflict103:()=>false,saveSnapshot:snap(1)});
  ctx.window=ctx.self=ctx;
  for(const f of ['core.js','idle416.js','reminders.js'])vm.runInContext(read(f),ctx);
  if(night){
    Object.assign(ctx,{CompressionStream,DecompressionStream,PCF:{TYPES:['fire']},readToday689(){},
      smooth74:{limited:()=>false,noPrecompute:()=>ctx.safe},loadDataOnce:async()=>({bosses:{}})});
    Object.assign(ctx.PCGraduateView,{
      nightItem689:(s,now,boxes,kind)=>kind==='candy'?null:({key:'next'+s.seed.id+(s.mons[0].l===30?'':'.'+s.mons[0].l),jobs:{bloc:true},reset:ctx.PCP.resetAt479(t)}),
      warmNight689:(item,{valid,signal})=>{
        assert.ok(valid());runs.push(item.key);
        if(!ctx.hold)return true;
        return new Promise(resolve=>signal.addEventListener('abort',()=>{runs.push('aborted');resolve(false)},{once:true}));
      }
    });
  }
  assert.equal(typeof ctx.PCP.resetAt479,'function');
  assert.equal(ctx.PCR.nextParis(null,0,0,t),ctx.PCP.resetAt479(t));
  vm.runInContext(game.slice(i,j),ctx);
  async function advance(ms){
    const end=t+ms;
    for(let n=0;n<1700;n++){
      const row=[...pending.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!row||row[1].at>end){t=end;return}
      pending.delete(row[0]);t=row[1].at;wakes++;row[1].fn();await flush();
    }
    throw Error('unbounded idle timer');
  }
  return {runs,writes,advance,events,ctx,pending,battery,now:()=>t,wakes:()=>wakes,
    save(id){ctx.saveSnapshot=snap(id);events['pcp-save-ready']({type:'pcp-save-ready'})},
    touch(){events.pointerdown({type:'pointerdown',isTrusted:true})}};
}
const threshold=(base?5:10)*min;
async function complete(q){
  await q.advance(threshold-1);assert.deepEqual(q.runs,[]);
  await q.advance(1);assert.deepEqual(q.runs,['bloc1']);
  await q.advance(901);
  assert.deepEqual(q.runs,['bloc1','candy1']);assert.equal(q.writes.at(-1),'idle');assert.equal(q.pending.size,1);
}
(async()=>{
  if(!base){
    const s=make('2026-12-30T12:00:00');
    const {ctx}=s,save=()=>s.events['pcp-save-ready']({type:'pcp-save-ready'});
    ctx.saveCalcSig='stable';
    ctx.PCInvestView.request=(kind,s)=>({kind,id:s.seed.id+(kind==='candy'&&s.mons[0].l!==30?'.'+s.mons[0].l:'')});
    await complete(s);
    const start=s.wakes();
    for(let i=0;i<90;i++){
      ctx.saveSnapshot={...ctx.saveSnapshot,money:i,battles:i,wildN:i,mons:[{...ctx.saveSnapshot.mons[0],x:i}]};
      save();await s.advance(2*min);
    }
    assert.equal(s.wakes(),start,'XP and money alone must not wake daytime work');
    for(let l=31;l<=38;l++){
      ctx.saveSnapshot={...ctx.saveSnapshot,mons:[{...ctx.saveSnapshot.mons[0],l}]};
      ctx.saveCalcSig='roster'+l;save();
    }
    assert.equal(s.pending.size,1);
    await s.advance(min-1);assert.equal(s.runs.length,2);
    await s.advance(1);assert.deepEqual(s.runs,['bloc1','candy1','candy1.38'],'refresh just the affected event after idle growth');
    await s.advance(1000);
    for(let l=39;l<=48;l++){
      ctx.saveSnapshot={...ctx.saveSnapshot,mons:[{...ctx.saveSnapshot.mons[0],l}]};
      ctx.saveCalcSig='roster'+l;save();await s.advance(30000);
    }
    assert.equal(s.runs.length,3,'frequent growth cannot monopolize idle work');
    await s.advance(5*min);assert.deepEqual(s.runs.slice(3),['candy1.48']);
    s.events.storage({pcpGradTarget441_bloc:{newValue:'changed'}},'local');
    await s.advance(1);s.touch();
    await s.advance(threshold-1);assert.equal(s.runs.length,4);
    await s.advance(1000);assert.equal(s.runs.at(-1),'bloc1');
    s.events.pagehide();assert.equal(s.pending.size,0);
    console.log('PASS daytime: 90 irrelevant saves, two bursts of level-ups, one timer, only affected jobs');
  }
  const q=make('2026-12-30T18:00:00');await complete(q);
  const begin=q.wakes();
  for(let n=0;n<120;n++){q.save(1);await q.advance(4*min)}
  const count=q.wakes()-begin;
  assert.equal(q.runs.length,2);assert.equal(q.writes.filter(x=>x==='idle').length,1);
  if(base)assert.ok(count>=470);else assert.equal(count,0);
  console.log('PASS 8h virtual clock',count,'extra timer callbacks, 120 unrelated saves, one idle receipt');
  q.save(2);await q.advance(threshold+901);
  assert.equal(q.runs.length,base?2:4,'owner must not inherit prior rest');
  if(!base)assert.deepEqual(q.runs.slice(2),['bloc2','candy2']);
  q.touch();q.events.storage({pcpGradTarget441_bloc:{newValue:'target'}},'local');
  await q.advance(threshold-1);assert.equal(q.runs.length,base?2:4);
  await q.advance(1000);assert.deepEqual(q.runs.slice(-1),base?['candy2']:['bloc2']);
  q.events.pagehide();assert.equal(q.pending.size,0);
  console.log('PASS account switch',base?'blocked before touch':'fresh cycle after idle','target change + pagehide');
  if(base)return;
  for(const [start,wait] of [['2026-12-30T06:45:00',15*min],['2026-07-07T05:45:00',15*min],
        ['2026-03-29T07:00:00',day-h],['2026-10-25T06:00:00',day+h]]){
    const s=make(start),reset=s.now()+wait;await complete(s);
    assert.equal([...s.pending.values()][0].at,reset,'reset '+start);
    await s.advance(reset-s.now()-1);assert.equal(s.runs.length,2);
    await s.advance(902);assert.deepEqual(s.runs,['bloc1','candy1','bloc1','candy1']);
    assert.equal(s.writes.filter(x=>x==='idle').length,2);
    s.ctx.idleQueue416.stop();assert.equal(s.pending.size,0);
  }
  console.log('PASS exact next Paris midnight, summer, winter, 23h/25h days, no duplicate work');
  {
    const s=make('2026-12-30T06:45:00'),midnight=s.now()+15*min;await complete(s);
    let aborted=0;
    s.ctx.PCGraduateView.precompute416=(_,opts)=>new Promise(resolve=>{
      opts.signal.addEventListener('abort',()=>{aborted++;resolve(false)},{once:true});
    });
    await s.advance(midnight-s.now());
    assert.equal(s.ctx.idleQueue416.state().running,'bloc');
    s.save(1);assert.equal(aborted,0);
    s.ctx.saveSnapshot.rst={battleShiny:true};
    s.events['pcp-save-ready']({type:'pcp-save-ready'});
    assert.equal(aborted,1,'a shiny encounter must interrupt even after day rollover');
    assert.equal(s.ctx.idleQueue416.state().running,'');
  }
  {
    const s=make('2026-12-30T15:30:00');await complete(s);
    s.events.pagehide();s.save(2);assert.equal(s.pending.size,0,'a hidden tab stays asleep');
    s.events.pageshow();await s.advance(threshold-1);assert.equal(s.runs.length,2);
    s.battery.level=.25;s.events.levelchange();await s.advance(min);assert.equal(s.runs.length,2);
    s.battery.charging=true;s.events.chargingchange();await s.advance(min+902);
    assert.deepEqual(s.runs.slice(2),['bloc2','candy2']);
    s.events.pagehide();s.events.pageshow();await s.advance(threshold+min);
    assert.equal(s.writes.filter(x=>x==='idle').length,2,'no same-day wake just for showing a tab');
    s.touch();await s.advance(threshold+901);
    assert.equal(s.runs.length,4,'same-day unchanged jobs stay cached after touching the page');
    assert.equal(s.writes.filter(x=>x==='idle').length,3);
  }
  console.log('PASS day rollover interruption, suspended account switch, battery and same-day cache');
  if(!game.includes('nightItem689'))return;
  {
    const s=make('2026-12-30T23:10:00',true);
    await s.advance(threshold-1);assert.deepEqual(s.runs,[]);
    await s.advance(1);assert.deepEqual(s.runs,['next1'],'skip expiring jobs before the night window');
    s.events.pagehide();
  }
  {
    const s=make('2026-12-30T23:10:00',true);
    const {ctx}=s;
    // Reinstall the real host with all four overnight modes eligible.
    ctx.idleQueue416.stop();
    ctx.B.runtime.getManifest=()=>({version:'test'});
    ctx.PCT={report418:()=>true};ctx.towerIdle418=null;
    const item=key=>({key,reset:ctx.PCP.resetAt479(s.now())});
    ctx.PCPIdle416.nextTower689=()=>item('tower');
    ctx.PCPIdle416.prepareTower418=async()=>{s.runs.push('tower');return true};
    ctx.idleUnder418={kind:'under',next:()=>item('route'),run:async()=>{s.runs.push('route');return true}};
    ctx.PCGraduateView.nightItem689=(snap,now,boxes,kind)=>({
      ...item(kind),jobs:{[kind]:{}},day:ctx.PCP.ugDate(ctx.PCP.resetAt479(s.now()))
    });
    ctx.PCGraduateView.warmNight689=async it=>{s.runs.push(it.key);return true};
    vm.runInContext('(function(){'+game.slice(i,j)+'})();',ctx);
    await s.advance(threshold+4000);
    assert.deepEqual(s.runs,['bloc','tower','route','candy'],'long factory sweep cannot starve the two shorter jobs');
    s.events.pagehide();
  }
  for(const [start,delay] of [['2026-12-30T20:00:00',2*h],['2026-07-06T20:00:00',h],['2026-12-30T23:00:00',threshold]]){
    const s=make(start,true);
    s.ctx.document.hidden=true;s.events.visibilitychange();
    await s.advance(delay-1);assert.deepEqual(s.runs,[]);
    await s.advance(1);assert.deepEqual(s.runs,['next1']);
    await s.advance(2*min);assert.equal(s.writes.at(-1),'idle');
    const midnight=s.ctx.PCP.resetAt479(s.now());
    assert.equal([...s.pending.values()][0].at,midnight);
    await s.advance(midnight-s.now()+h);
    assert.deepEqual(s.runs,['next1']);assert.equal(s.pending.size,1);
    assert.equal([...s.pending.values()][0].at,s.ctx.PCP.resetAt479(s.now())-9*h);
    s.events.pagehide();assert.equal(s.pending.size,0);
  }
  for(const start of ['2026-12-30T23:10:00','2026-07-06T23:10:00']){
    for(const level of [30,31]){
      const s=make(start,true);
      s.ctx.document.hidden=true;s.events.visibilitychange();
      await s.advance(threshold+2*min);
      const reset=s.ctx.PCP.resetAt479(s.now()),review=reset-90*min;
      assert.deepEqual(s.runs,['next1']);
      const save=()=>{
        const prev=s.ctx.saveSnapshot;
        s.ctx.saveSnapshot={...prev,money:prev.money+1,mons:[{...prev.mons[0],l:level}]};
        s.events['pcp-save-ready']({type:'pcp-save-ready'});
      };
      const before=s.wakes();
      for(let i=0;i<180;i++){save();await s.advance(min)}
      assert.equal(s.wakes(),before);assert.equal(s.pending.size,1);
      await s.advance(review-s.now()-1);assert.deepEqual(s.runs,['next1']);
      await s.advance(1);
      const wanted=level===31?['next1','next1.31']:['next1'];
      assert.deepEqual(s.runs,wanted,'a new level must update the morning board exactly once');
      await s.advance(2*min);save();
      assert.equal([...s.pending.values()][0].at,reset);
      await s.advance(reset-s.now()+min);assert.deepEqual(s.runs,wanted);
      s.events.pagehide();assert.equal(s.pending.size,0);
    }
  }
  {
    const s=make('2026-12-30T23:10:00',true);
    s.ctx.hold=true;s.ctx.document.querySelector=k=>k==='#screen-underground.active';
    s.battery.level=.25;await s.advance(16*min);assert.deepEqual(s.runs,[]);
    s.battery.charging=true;s.events.chargingchange();
    s.ctx.safe=true;await s.advance(2*min);assert.deepEqual(s.runs,[]);
    s.ctx.safe=false;await s.advance(min);assert.deepEqual(s.runs,['next1']);
    s.touch();assert.equal(s.runs.at(-1),'aborted');
    await s.advance(threshold-1);assert.equal(s.runs.at(-1),'aborted');
    await s.advance(1);assert.equal(s.runs.at(-1),'next1');
    s.save(2);assert.equal(s.runs.at(-1),'aborted');
    await s.advance(min);assert.equal(s.runs.at(-1),'next2');
    const pause=()=>s.events['pcp-pause']({type:'pcp-pause',detail:s.ctx.paused});
    s.ctx.paused=true;pause();assert.equal(s.runs.at(-1),'aborted');
    assert.equal(s.pending.size,0);
    const before=s.runs.length;
    s.touch();s.save(2);await s.advance(30*min);
    assert.equal(s.pending.size,0);assert.equal(s.runs.length,before);
    s.ctx.paused=false;pause();await s.advance(threshold-1);
    assert.equal(s.runs.length,before);
    await s.advance(1);assert.equal(s.runs.at(-1),'next2');
    s.battery.charging=false;s.events.chargingchange();assert.equal(s.runs.at(-1),'aborted');
    s.events.pagehide();assert.equal(s.pending.size,0);
  }
  {
    let t=0,waiting,cleared=false;
    const q=make('2026-12-31T23:10:00',true),c=new AbortController();
    const rest=q.ctx.PCPIdle416.nightPace689(c.signal,()=>t,(fn,ms)=>{waiting={fn,ms};return 1},()=>{cleared=true});
    t+=100;await rest();assert.ok(!waiting);
    t+=40;const p=rest();assert.equal(waiting.ms,1260);
    t+=waiting.ms;waiting.fn();await p;
    t+=500;const pause=rest();assert.equal(waiting.ms,4500);c.abort();await assert.rejects(pause,/interrupted/);
    assert.equal(cleared,true);
  }
  {
    // A result can be delivered right after the tab thaws. The suspended
    // hour was not an hour of calculations, and must not delay the next job.
    const s=make('2026-12-31T23:10:00',true),c=new AbortController(),page=new EventTarget();
    let t=0,waiting;
    const rest=s.ctx.PCPIdle416.nightPace689(c.signal,()=>t,(fn,ms)=>{waiting={fn,ms};return 1},()=>{},page);
    t+=85;page.dispatchEvent(new Event('freeze'));
    t+=h;page.dispatchEvent(new Event('resume'));
    t+=50;const task=rest();
    assert.equal(waiting.ms,135*9);
    t+=waiting.ms;waiting.fn();await task;c.abort();
  }
  console.log('PASS overnight 10min threshold, summer/winter, deep sleep, 10% work schedule, touch, account, low power, pause');
})().catch(e=>{console.error(e);process.exitCode=1});
