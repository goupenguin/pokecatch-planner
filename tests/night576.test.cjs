'use strict';
// Run the product's local decision functions with a controlled clock. A
// permission to advance the game is intentionally absent from this fixture.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../chrome/game.js'),'utf8');
const take=(from,to)=>{
  const a=src.indexOf(from),b=src.indexOf(to,a+from.length);
  assert(a>=0&&b>a,from);
  return src.slice(a,b);
};
const start=Date.UTC(2026,11,26,22),end=start+28800000;
let now=start;
const team=[1,2,3,4,5,6];
function make(){
  const p={start,end,on:true,owner:'a',saved216:['xp'],revision216:1};
  const s={team,seed:{},owner:'a',wildN:1,battles:1,items:{'rare-candy':12},mons:team.map(u=>({u,w:'box',l:50,r:1}))};
  const h={qs588:sel=>h.document.querySelector(sel),Date:{now:()=>now},PCP:{ugOwner:s=>s.owner},pilot7:p,saveSnapshot:s,tabOwner:{blocked:false},snapshot20:()=>true,
    document:{hidden:false,querySelector:()=>null},navigator:{onLine:true},wildFresh:()=>true,wildData:{},paused:false,pureAFK:false,
    pilotLive7:()=>false,pilotUntil7:0,pilotLast7:0,pilotBusy7:false,huntBusy:false,wildNav:false,conflict103:()=>false,conflictMsg103:'存档冲突',
    pilotNote7:m=>p.note=m,pilotSend7(){},pilotSave7(){},pending105:null,reads:[],offerSave:(...args)=>h.reads.push(args)};
  h.window=h;
  vm.runInNewContext([
    take('function wait96()', 'function pilotSend7('),take('function pilotStop7(', 'function pilotHuman7('),
    take('async function pilotTick7()', 'function pilotCommand7('),
    take('function pilotCommand7(', 'let travelling=false;')
  ].join('\n'),h);
  return {p,s,h};
}
(async()=>{
  const {p,s,h}=make();
  function sample(dt,n){
    now+=dt;s.battles++;s.wildN++;s.items['rare-candy']+=n;
    const wait=h.wait96();
    h.measure216(p,now,wait?null:s,wait);
    return wait;
  }
  sample(0,0);sample(5000,1);
  const clock=p.clock216;
  for(const [obj,key,value,pattern] of [[h,'pureAFK',true,/省电/],[h.document,'hidden',true,/前台/],
    [h.navigator,'onLine',false,/网络/],[s,'training',{paused:true},/恢复游戏/],[h.document,'querySelector',()=>({}),/弹窗/],
    [h,'pilotUntil7',end,/手动/],[s,'rst',{battleShiny:true},/异色/]]){
    const old=obj[key];obj[key]=value;
    assert.match(sample(5000,8),pattern);assert.match(sample(5000,8),pattern);
    obj[key]=old;assert.equal(sample(5000,8),'');
  }
  sample(300000,90);sample(5000,1);
  assert.equal(clock.run,10000);assert.equal(clock.wait,35000);
  assert.equal(clock.received216.counts[0],2);
  assert.equal(clock.fights,2);
  assert.match(h.clockReport216(p,now),/暂停或未核实 6分/);
  assert.deepEqual(h.reads,[]);
  for(const reason of ['tab','conflict','swap','short','sent','end']){
    const {p,s,h}=make();now=start+2000;
    if(reason==='tab')h.tabOwner.blocked=true;
    if(reason==='conflict')h.conflict103=()=>true;
    if(reason==='swap')s.owner='other';
    if(reason==='short')s.team=team.slice(1);
    if(reason==='sent')s.under={slots:[{mons:[team[2]]}]};
    if(reason==='end')now=end+1;
    await h.pilotTick7();
    assert.equal(p.on,false,reason);
    assert.equal(p.interrupted,!['swap','end'].includes(reason),reason);
    if(p.interrupted){
      h.pilotCommand7({action:'stop',owner:'a'});
      assert(!p.interrupted);
      h.pilotCommand7({action:'resume',owner:'a'},true);
      assert(!p.on);
    }
    assert.deepEqual(h.reads,[]);
  }
  for(const block of ['missing','conflict','outdated','no-lease']){
    const {p,s,h}=make();now=start+5000;
    p.on=false;p.interrupted=true;
    h.tabOwner.tick=()=>block!=='no-lease';
    if(block==='missing')delete s.mons;
    if(block==='conflict')h.conflict103=()=>true;
    if(block==='outdated')h.snapshot20=()=>false;
    h.pilotCommand7({action:'resume',owner:'a'});
    assert(!h.pilot7.on,'retired panel cannot resume a shift');
    const resume=()=>h.pilotCommand7({action:'resume',owner:'a'},true);
    resume();
    assert(!h.pilot7.on&&h.pilot7.interrupted,block);
    assert.equal(h.pilot7.end,end);
    assert.deepEqual(h.reads,[]);
    h.conflict103=()=>false;h.snapshot20=()=>true;h.tabOwner.tick=()=>true;
    s.mons=make().s.mons;
    resume();
    assert(h.pilot7.on&&!h.pilot7.interrupted);
    assert.equal(h.pilot7.end,end);
  }
  console.log('PASS resume waits for roster, conflict resolution, current receipt and tab ownership');
  for(const gap of ['wait','freeze','manual','rollback','reset']){
    const {p,s,h}=make();now=start;
    const advance=(dt,reason='')=>h.measure216(p,now+=dt,reason?null:s,reason);
    advance(0);p.run454=0;
    for(let i=0;i<8;i++)advance(30000);
    assert.equal(p.clock216.idle,240000);
    if(gap==='wait')advance(4000,'等待网络恢复');
    if(gap==='freeze')now+=60000;
    if(gap==='manual')h.interruptClock216(p,now);
    if(gap==='rollback')advance(-1000);
    if(gap==='reset'){s.wildN=0;s.battles=0}
    advance(2000);
    advance(30000);advance(30000);
    assert.equal(p.clock216.idle,300000,gap);
    assert.equal(p.clock216.idle-(p.idleBase454||0),60000,gap);
    for(let i=0;i<7;i++)advance(30000);
    now+=30000;await h.pilotTick7();
    assert(!p.on&&p.interrupted,gap);
    assert.match(p.note,/连续 5 分钟/);
  }
  console.log('PASS contiguous idle only across wait, freeze, manual intervention, clock rollback and counter reset');
  console.log('PASS seven wait reasons, frozen clock and inventory gaps, tab/conflict/account, short and dispatched teams, cutoff and stop/resume');
})().catch(e=>{console.error(e);process.exitCode=1});
