'use strict';
// Replay the production loop through saved pending receipts. No network or game state.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;
const bank=new Map();
global.localStorage={getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)};
require('../chrome/core.js');
const file=fs.readFileSync('chrome/game.js','utf8');
function cut(a,b){const i=file.indexOf(a),j=file.indexOf(b,i);assert(i>=0&&j>i,a);return file.slice(i,j)}
// Run the same root lookup and combined modal selectors as the injected script.
function installDom(env){
  env.stopped588=false;
  env.document.getElementById=id=>{
    const state=id.startsWith('screen-')?'active':'open';
    const node=env.document.querySelector('#'+id+'.'+state);
    if(node)node.classList={contains:name=>name===state};
    return node;
  };
  vm.runInNewContext(cut('const nodes588=new Map()', 'const pcpDomCache588='),env);
}
const logic=cut('function cycle166(', 'function slots164(');
const select=cut('  function batches222(','  function pending224(')+cut('  const budgetMemo424=','  function wait217(');
const decide={PCP,rate217:()=>254,hourly217:()=>0};
vm.runInNewContext(select,decide);
function state(){
  return PCP.slim({trainer:{id:'cycle484',since:440},money:500000,items:{coin:15},
    casino:{n:{sq:{},spins:0,spent:0,won:0},free:0,bonus:0}});
}
function fixture(){
  const s=state(),bag={coin:15};
  const route217={rules:216,owner:PCP.ugOwner(s),reserve:0,policy:'optimal',sq:{...s.casino.sq},slotN:{...s.casino.slotN},
    bonus:0,free:0,turns:0,won:0,picks:[{steps:1,mult:5}]};
  const a={phase:'slots',owns:true,next:0,coins:15,stock:{},pct:100,spent:0,cash:0,round:0,route217};
  const p={cycle166:a,owner:route217.owner,end:8000000};
  let bets=0,saved,err,focused=true,shiny=false;
  const mult={textContent:'×5'},btn={getClientRects:()=>[1],isConnected:true,
    querySelector:()=>({textContent:'12500'}),click:()=>{assert.equal(saved?.wait?.cost,12500);bets++}};
  const root={querySelector:q=>({'.cs-mult':mult,'.cs-start':btn,'.cs-auto':{}}[q])};
  const cs={dataset:{tab:'slots'},querySelector:q=>q==='.cs-slots'?root:null,querySelectorAll:()=>[]};
  const yes=()=>true,env={PCP,pilot7:p,saveSnapshot:s,saveObject:{bag166:bag},panelActive:false,travelling:false,
    pilotNote7:m=>{err=m},pilotSave7:()=>{saved=structuredClone(p.cycle166);return true},
    document:{hasFocus:()=>focused,querySelector:q=>q==='#screen-casino.active'?cs:null},
    pilotReady7:yes,gap83:yes,wildDomGuard207:()=>shiny,wildFresh:yes,autoTake:yes,autoFree:()=>{}};
  installDom(env);
  vm.runInNewContext(logic,env);
  return {p,s,a,bag,env,cs,mult,get bets(){return bets},get err(){return err},
    flag(k,v){if(k==='focus')focused=v;else shiny=v},
    tick(now=4000){return env.cycle166(p,s,now)},
    reload(){p.cycle166=structuredClone(saved)},
    land(){
      const win=PCP.slotWin164(s,5,0);
      s.casino.sq['5x3']=1;s.money+=777-12500;bag.coin+=win;s.casino.coins+=win;
      s.casino.slotN={spins:1,spent:12500,won:win};mult.disabled=true;
    }};
}
for(const type of ['normal','reload','wrong cost','wrong win','jump','other','free','wallet','switch','timeout','old','blocked']){
  const h=fixture();h.tick();assert.equal(h.bets,1);h.tick(4800);assert.equal(h.bets,1);
  if(type==='reload')h.reload();
  if(type==='blocked'){h.flag('focus',false);h.tick();h.flag('focus',true);h.flag('shiny',true);h.tick();h.flag('shiny',false);assert.equal(h.bets,1)}
  h.land();
  const c=h.s.casino,a=h.p.cycle166;
  if(type==='wrong cost')c.slotN.spent=0;
  if(type==='wrong win')c.slotN.won++;
  if(type==='jump')c.sq['5x3']++;
  if(type==='other')c.sq['10x3']++;
  if(type==='free')c.free++;
  if(type==='wallet')h.bag.coin++;
  if(type==='switch')h.cs.dataset.tab='push';
  if(type==='old'){delete a.wait.time;a.wait.at=4000}
  h.tick(type==='timeout'?99000:8000);
  assert.equal(h.bets,1,type);assert.equal(a.wait,null);
  if(['normal','reload','blocked'].includes(type)){
    assert.equal(a.spent,12500,type);assert.equal(a.turns,1);assert.equal(a.won,c.slotN.won);
    h.tick(9000);assert.equal(a.spent,12500);assert.equal(h.bets,1);
  }else{assert(a.off,type);assert.equal(a.spent,0);assert.equal(a.route217.picks[0].steps,1)}
}
for(const type of ['quota','focus','shiny','lockOnly','owner']){
  const h=fixture();
  if(type==='quota')h.env.pilotSave7=()=>false;
  if(type==='focus')h.flag(type,false);
  if(type==='shiny')h.flag(type,true);
  if(type==='lockOnly')h.s.lockOnly=true;
  if(type==='owner')h.s.seed.id='changed';
  h.tick();assert.equal(h.bets,0,type);
}
const s=state();assert(PCP.setSlotPolicy213(s,'optimal'));
const pick=s=>decide.select217(s,500000,'quick',false,false);
assert(pick(s));
for(const v of [-1,null,2.5,'5',false,Number.MAX_SAFE_INTEGER+1]){
  const raw={trainer:{...s.seed},money:500000,items:{coin:15},casino:{n:{sq:{'1x3':v}}}};
  assert.equal(pick(PCP.slim(raw)),null);
  raw.casino.n.sq={};raw.items.coin=v;
  if(v!==null)assert.equal(pick(PCP.slim(raw)),null);
}
for(const f of [x=>x.lockOnly=true,x=>x.casino.bonus=1,x=>x.casino.slotN.spent=-1]){
  const t=structuredClone(s);f(t);assert.equal(pick(t),null);
}
const t=structuredClone(s);t.casino.free=8;t.casino.slotN.spent=2500;
assert.equal(pick(t).free,8);assert.equal(pick(t).slotN.spent,2500);
assert.equal(pick(s).free,0);
const virgin=PCP.slim({trainer:{...s.seed},money:500000}),b=pick(virgin),d=PCP.slotDebit212(virgin,b);
assert(d);b.wait={...d,coins:0,at:0};
assert.equal(PCP.slotReceipt212(virgin,b,b),'pending');
const win=PCP.slotWin164(virgin,d.m,0);
virgin.casino={sq:{[d.key]:1},slotN:{spins:1,spent:d.cost,won:win},coins:win,free:0,bonus:0};
assert.equal(PCP.slotReceipt212(virgin,b,b),'ok');
assert.equal(b.fresh484,undefined);
const sample=[1,5,10,50,100,250].map(mult=>({mult,steps:2}));
assert.equal(decide.spinTime484(sample),2*(3902+3410+4*3400));
assert.equal(decide.spinTime484(sample,true),2*(5650+4039+3604+3504+3501+3500));
console.log('PASS 17 cycle and interruption scenarios, corrupt snapshots, forecast cache, first visit, 2x6 timings');

// An expired route cannot abandon a wager. Verify its receipt before yielding.
for(const event of ['ok','zeroSpent','pending','expired','lock','newUser','modal','timeout']){
  const s=state(),now=13000;
  const batch={rules:216,owner:PCP.ugOwner(s),policy:'optimal',sq:{...s.casino.sq},slotN:{...s.casino.slotN},
    free:0,bonus:0,reserve:0,picks:[{mult:5,steps:1}]};
  const a={owns:true,pct:25,next:0,batch,spent:0,turns:0,won:0,wait:{time:now-2000,owner:batch.owner,key:'5x3',m:5,cost:12500,coins:15,at:0}};
  const p={objective:'auto',owner:batch.owner,slots164:a,active:now,end:now+300000,nextMap:now+80000,
    plan:{task:'home',ci:s.story?.chapter,until:event==='expired'?now:now+80000}};
  const env={PCP,pilot7:p,saveSnapshot:s,pilotSave7:()=>true,pilotNote7:()=>{},pilotReady7:()=>!s.lockOnly,
    gap83:()=>true,travelling:false,wildDomGuard207:()=>false,panelActive:false,Date:{now:()=>now},
    document:{hasFocus:()=>true,querySelector:q=>q==='#screen-casino.active'?{querySelector:()=>null}:q.startsWith('#evt-pick')&&event==='modal'?{}:null}};
  installDom(env);
  vm.runInNewContext(cut('function slots164(','async function pilotTick7('),env);
  if(event==='lock')s.lockOnly=true;
  if(event==='newUser')s.seed.id='changed';
  if(event==='timeout')a.wait.time=now-60000;
  if(!['pending','timeout'].includes(event)){
    const won=PCP.slotWin164(s,5,0);s.casino.coins+=won;
    s.casino.sq['5x3']=1;s.casino.slotN={spins:1,spent:event==='zeroSpent'?0:12500,won};
    s.money-=12500;
  }
  env.slots164(p,s,now);
  if(event==='ok'||event==='expired'){assert.equal(a.spent,12500);assert.equal(a.turns,1);assert.equal(a.wait,null)}
  else if(event==='zeroSpent'||event==='timeout'){assert(a.off);assert.equal(a.spent,0)}
  else {assert(a.wait,event);assert.equal(a.spent,0)}
}
console.log('PASS 8 pilot receipts, yield and timeout cases');
