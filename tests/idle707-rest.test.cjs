'use strict';
// Run the real game queue, policy, alarm clock and event listeners with
// a deterministic wall clock. Only the two worker results are fixtures.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=process.argv.includes('--baseline'),dir=process.env.CHROME515||'chrome';
const read=f=>base?require('node:child_process').execFileSync('git',['show','def663b6:chrome/'+f],{encoding:'utf8',maxBuffer:8e6,windowsHide:true}):fs.readFileSync(dir+'/'+f,'utf8');
const game=read('game.js'),i=game.indexOf('  if(globalThis.PCPIdle416&&'),j=game.indexOf('\n})();',i);
assert.ok(i>0&&j>i);
const min=60000,h=60*min,day=24*h,flush=()=>new Promise(resolve=>setImmediate(resolve));
function make(start){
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
async function complete(q){
  await q.advance(5*min+901);
  assert.deepEqual(q.runs,['bloc1','candy1']);assert.equal(q.writes.at(-1),'idle');assert.equal(q.pending.size,1);
}
(async()=>{
  const q=make('2026-12-30T18:00:00');await complete(q);
  const begin=q.wakes();
  for(let n=0;n<120;n++){q.save(1);await q.advance(4*min)}
  const count=q.wakes()-begin;
  assert.equal(q.runs.length,2);assert.equal(q.writes.filter(x=>x==='idle').length,1);
  if(base)assert.ok(count>=470);else assert.equal(count,0);
  console.log('PASS 8h virtual clock',count,'extra timer callbacks, 120 unrelated saves, one idle receipt');
  q.save(2);await q.advance(5*min+901);
  assert.equal(q.runs.length,base?2:4,'owner must not inherit prior rest');
  if(!base)assert.deepEqual(q.runs.slice(2),['bloc2','candy2']);
  q.touch();q.events.storage({pcpGradTarget441_bloc:{newValue:'target'}},'local');
  await q.advance(5*min-1);assert.equal(q.runs.length,base?2:4);
  await q.advance(1000);assert.deepEqual(q.runs.slice(-1),base?['candy2']:['bloc2']);
  q.events.pagehide();assert.equal(q.pending.size,0);
  console.log('PASS account switch',base?'blocked before touch':'fresh cycle after idle','target change + pagehide');
  if(base)return;
  for(const [start,wait] of [['2026-12-30T06:50:00',10*min],['2026-07-07T05:50:00',10*min],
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
    const s=make('2026-12-30T06:50:00'),midnight=s.now()+10*min;await complete(s);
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
    s.events.pageshow();await s.advance(5*min-1);assert.equal(s.runs.length,2);
    s.battery.level=.25;s.events.levelchange();await s.advance(min);assert.equal(s.runs.length,2);
    s.battery.charging=true;s.events.chargingchange();await s.advance(min+902);
    assert.deepEqual(s.runs.slice(2),['bloc2','candy2']);
    s.events.pagehide();s.events.pageshow();await s.advance(6*min);
    assert.equal(s.writes.filter(x=>x==='idle').length,2,'no same-day wake just for showing a tab');
    s.touch();await s.advance(5*min+901);
    assert.equal(s.runs.length,4,'same-day unchanged jobs stay cached after touching the page');
    assert.equal(s.writes.filter(x=>x==='idle').length,3);
  }
  console.log('PASS day rollover interruption, suspended account switch, battery and same-day cache');
})().catch(e=>{console.error(e);process.exitCode=1});
