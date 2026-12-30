'use strict';
// Run the actual click handler, listener cleanup and deadline without a live profile.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('chrome/game.js','utf8');
function slice(a,b){
  const i=source.indexOf(a),j=source.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return source.slice(i,j);
}
const user={isTrusted:true,stopPropagation(){}};
let completed=0;
function setup(kind='new'){
  const t=100000,game={trainer:{id:1,since:11},link:{side:'to'},team:['u'],lastTick:t,adv:{zone:{id:150},speed:4}};
  const job={cancel312(){c.cancelled++}},select={value:'5',isConnected:true},zone={zid:'150',foe:'150',c2:false},info={};
  const hooks=new Map(),clock=new Map(),carry=new Map();
  const c={
    now:t,Date:{now:()=>c.now},performance:{now:()=>c.now},document:{body:{classList:{contains:()=>false}},querySelector:()=>null},
    window:{setTimeout(fn,ms){const id=++c.timers;clock.set(id,{fn,ms});return id},clearTimeout:id=>clock.delete(id)},
    navigator:{onLine:true},PCP:{inputHash:x=>x,megaIds417:[]},legName:()=>'',known677:()=>true,paused:false,
    dead:()=>false,saving110:()=>false,conflict103:()=>false,tabOwner:{tick:()=>true},
    sessionStorage:{setItem:(k,v)=>carry.set(k,v),getItem:k=>carry.get(k),removeItem:k=>carry.delete(k)},
    location:{reload(){c.reloads++;assert.equal(carry.size,0);dispatch('pagehide',{persisted:false})}},AUTO:{},search310:null,away306:job,
    saveObject:{trainer:{...game.trainer},linkSide308:'to'},saveSequence:2,saveApplied:kind==='pending'?1:2,
    raw:JSON.stringify(game),rawSave(){c.reads++;return c.raw},
    offerSave(reason,force,raw){
      c.offers++;assert.equal(reason,'away-start');assert.equal(force,false);assert.equal(raw,c.raw);
      if(kind==='refused')return false;
      c.saveRaw=raw;c.saveSequence++;
      if(kind==='instant')c.saveApplied=c.saveSequence;
      return true;
    },
    timers:0,offers:0,reloads:0,reads:0,cancelled:0
  };
  c.saveRaw=['new','instant','refused'].includes(kind)?'older':c.raw;
  for(const target of [c.window,c.document]){
    target.addEventListener=(ev,fn,opts)=>{
      const set=hooks.get(ev)||new Set();
      const once=data=>{set.delete(once);fn(data)};
      set.add(opts?.once?once:fn);hooks.set(ev,set);
    };
    target.removeEventListener=(ev,fn)=>hooks.get(ev).delete(fn);
  }
  const dispatch=(ev,data={})=>{for(const fn of hooks.get(ev)||[])fn(data)};
  vm.runInNewContext(slice('let stopped588=false','function rawFrame588(')+
    slice('  const carry685=', '  function pane685(')+
    'this.cleanup=()=>{stopped588=true;for(const fn of cleanups588)fn()};this.left=()=>cleanups588.size;',c);
  const start=(e=user)=>c.start685(e,job,select,info,zone);
  const done=()=>{c.saveApplied=c.saveSequence;dispatch('pcp-save-ready')};
  const timeout=()=>{assert.equal(clock.size,1);const {ms,fn}=clock.values().next().value;assert.equal(ms,2500);c.now+=ms;clock.clear();fn()};
  const check=(launch,offers=1)=>{
    assert.equal(c.offers,offers);assert.equal(c.reloads,+launch,info.textContent);
    assert.equal(clock.size,0);assert(!job.starting686);assert.equal(c.left(),0);
    assert([...hooks.values()].every(set=>!set.size),'leaked listener');
    assert.equal(carry.size,+launch);
    if(launch){
      const row=JSON.parse(carry.get('pcp.away685'));
      assert.equal(row.fromLaunch709,true);assert.equal(row.round,1);assert.equal(row.id,150);assert.equal(row.mode,select.value);
      assert.equal(row.min,t);assert.equal(row.until,t+600000);
      assert(!('raw' in row)&&!('trainer' in row));
    }
    completed++;
  };
  return {c,job,select,zone,info,start,done,timeout,check,dispatch};
}
(async()=>{
  for(const value of ['5','10','first']){
    const r=setup('read');r.select.value=value;await r.start();r.check(true,0);
    assert.equal(r.c.reads,1);assert.equal(r.c.timers,0);
  }
  for(const kind of ['new','pending','instant']){
    const r=setup(kind),w=r.start();
    if(kind!=='instant'){
      r.dispatch('pcp-save-ready');await Promise.resolve();
      assert(r.job.starting686);assert.equal(r.c.reloads,0);
      await r.start();assert.equal(r.c.cancelled,1);
      r.dispatch('pointerdown',{isTrusted:false});r.dispatch('storage',{key:'unrelated'});
      r.dispatch('pointerdown',{type:'pointerdown',isTrusted:true,target:{closest:()=>null}});
      r.dispatch('keydown',{type:'keydown',isTrusted:true,key:'ArrowDown'});
      r.c.now+=29;r.done();
    }
    await w;r.check(true,kind==='pending'?0:1);assert.equal(r.c.reads,2);
    assert.equal(r.c.timers,kind==='instant'?0:1);
  }
  const refused=setup('refused');await refused.start();refused.check(false);
  const slow=setup();const w=slow.start();slow.timeout();await w;slow.done();slow.check(false);
  assert.equal(slow.c.timers,1);assert.match(slow.info.textContent,/已停止/);
  for(const act of [
    r=>r.c.now+=2500,r=>r.c.saveRaw+=' ',r=>r.c.raw+=' ',r=>r.c.away306=null,
    r=>r.c.saveObject.trainer.id++,r=>r.c.saveObject.linkSide308='from',r=>r.select.value='10',r=>r.select.isConnected=false,
    r=>r.c.document.hidden=true,r=>r.c.paused=true,r=>r.c.tabOwner.tick=()=>false,r=>r.c.conflict103=()=>true,
    r=>r.c.document.querySelector=()=>true,r=>r.c.known677=()=>false,r=>r.c.navigator.onLine=false,
    r=>r.c.AUTO={who:'another',until:1e6},r=>r.c.search310={until:1e6},r=>r.c.cleanup(),
    r=>r.dispatch('pointerdown',{...user,type:'pointerdown',target:{closest:()=>true}}),
    r=>r.dispatch('keydown',{...user,type:'keydown',key:'Escape'}),
    ...['visibilitychange','pagehide','offline'].map(ev=>r=>r.dispatch(ev,user)),
    r=>r.dispatch('storage',{key:null}),r=>r.dispatch('storage',{key:'gachamon-save-v1'})
  ]){
    const r=setup(),pending=r.start();act(r);r.done();await pending;r.check(false);
  }
  for(const change of [r=>r.zone.foe++,r=>r.zone.zid++,r=>r.zone.c2=true,r=>r.select.value='7',
    r=>r.c.saveObject.linkSide308='from',r=>r.c.saveObject.trainer.since++,r=>r.select.isConnected=false,
    r=>r.c.away306=null,r=>r.c.search310={until:1e6},r=>r.c.document.hidden=true]){
    const r=setup();change(r);await r.start();r.check(false,0);
  }
  const untrusted=setup();await untrusted.start({...user,isTrusted:false});untrusted.check(false,0);
  const report={Date:{now:()=>600000}};
  vm.runInNewContext(slice('  function receipt685(', '  async function resume685('),report);
  const caught={id:150,uid:'new',tries:14,caughtAt:500000},j={tick:350000,id:150,shiny:false,before:0,old:new Set(['old'])};
  const base={legTries:{150:10},stats:{awayMs:10000}},now={stats:{awayMs:160001},mons:[caught]};
  const d={elapsed:150000,balls:4};
  assert.equal(report.receipt685(now,j),caught);
  assert.equal(report.throwReport686(caught,base,now,d,j),' · 离线第 4 球');
  assert.equal(report.throwReport686({...caught,tries:11},base,now,{...d,balls:1},j),' · 离线第 1 球');
  for(const tries of [null,undefined,12,13,15,'14'])
    assert.match(report.throwReport686({...caught,tries},base,now,d,j),/未核实/);
  for(const awayMs of [0,10000,159999])
    assert.match(report.throwReport686(caught,base,{stats:{awayMs}},d,j),/未核实/);
  assert.equal(report.throwReport686(caught,base,now,{...d,elapsed:null},j),'');
  assert.equal(report.throwReport686(caught,base,now,d,{...j,shiny:true}),'');
  assert.equal(report.elapsed686(756130),'从点击到停止共 7 分 24 秒。');
  assert.equal(report.elapsed686(1199991),'从点击到停止共 1 秒。');
  console.log('PASS BOSS686',completed,'entry cases, 1 deadline, 0 polling, 0 leaked listeners');
})().catch(e=>{console.error(e);process.exitCode=1});
