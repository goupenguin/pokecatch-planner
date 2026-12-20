'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const file=fs.readFileSync(__dirname+'/game.js','utf8');
const code=file.slice(file.indexOf('function cycle166('),file.indexOf('function slots164('));
assert(code.length>5000);
function fixture(phase){
 let screen=phase==='sell'?'shop':'casino',returns=0,presses=0,t=10000,note='';
 const s={money:251000,seed:{id:1,since:1},story:{chapter:12},team:[11],casino:{sq:{}}};
 const bag={coin:phase==='pachi'?500:0,'exp-candy-s':7};
 const a={owns:true,phase,stock:{'exp-candy-s':5},cash:1000,coins:0,pct:100,spent:0,sold:0,balls:0,round:0,next:0};
 const p={on:true,end:600000,owner:'A',cycle166:a,plan:{ci:12,leadUid:11}};
 const control={ok:true,free:true,ready:true,locked:false,flying:false};
 const records=[];
 const press={getClientRects:()=>[1],isConnected:true,click(){
   assert.equal(records.at(-1)?.kind,phase,'receipt must be recorded before the action');
   presses++;
 },querySelector:()=>({textContent:phase==='slots'?'250000':'500'})};
 const group={querySelector:q=>q==='.cs-ballsv'?{textContent:'0'}:q==='.cs-mult'||q==='.cs-pqty'?{textContent:'100'}:press};
 const cs={dataset:{tab:phase},querySelectorAll:()=>[],querySelector:q=>q==='.cs-slots .cs-mult:disabled'?null:q==='.cs-ballsv'?{textContent:'0'}:group};
 const shop={querySelector:q=>q.startsWith('[data-sh')?{classList:{contains:()=>true}}:{querySelector:k=>k==='button.sell'?press:{max:7,dispatchEvent:()=>{}}}};
 const nav={getAttribute:()=>null,click(){returns++;screen='adventure'}};
 const doc={hasFocus:()=>true,querySelector:q=>q.startsWith('#side')?nav:q==='#screen-'+screen+'.active'?screen==='shop'?shop:cs:null};
 const c={saveSnapshot:s,saveObject:{bag166:bag,get flying166(){return control.flying}},pilot7:p,document:doc,Event:class{},
  PCP:{ugOwner:()=>p.owner,slotDebit212:()=>({m:100}),slotWin164:()=>500},advisor217:{mode:()=>'full',select:()=>({picks:[{steps:2}],sq:{}})},
  pilotReady7:()=>control.ready,gap83:()=>control.free,wildDomGuard207:()=>control.locked,sellable224:k=>k==='exp-candy-s',
  pilotSave7(){if(!control.ok)return false;records.push(a.wait&&{...a.wait});return true},
  wildFresh:()=>true,autoTake:()=>({}),autoFree:()=>{},panelActive:false,travelling:false,pilotNote7:m=>note=m};
 vm.runInNewContext(code,c);
 return {a,p,s,bag,control,records,tick(ms=4000){t+=ms;c.cycle166(p,s,t)},get returns(){return returns},get presses(){return presses},get note(){return note}};
}
for(const phase of ['sell','slots','pachi']){
 const idle=fixture(phase);idle.control.free=false;idle.tick();
 assert.equal(idle.returns,1,'reserved encounter must not be blocked by an owned idle screen');
 assert(!idle.a.owns);assert.equal(idle.presses,0);
 const denied=fixture(phase);denied.control.ok=false;denied.tick();
 assert.equal(denied.presses,0);assert(denied.a.off);assert.match(denied.note,/记录/);
 const f=fixture(phase);
 f.tick();assert.equal(f.presses,1);
 f.control.free=false;f.tick();
 assert(f.a.wait);assert.equal(f.returns,0);assert.equal(f.presses,1);
 if(phase==='sell')f.bag['exp-candy-s']=5;
 else if(phase==='slots'){f.s.casino.sq['100x3']=1;f.bag.coin=500}
 else{f.bag.coin=0;f.control.flying=true;f.tick();assert.equal(f.returns,0);f.control.flying=false}
 f.control.ready=false;f.tick();assert.equal(f.returns,0);
 f.control.ready=true;f.control.locked=true;f.tick();assert.equal(f.returns,0);
 f.control.locked=false;f.tick();
 assert(!f.a.owns&&!f.a.wait);assert.equal(f.returns,1);assert.equal(f.presses,1);
 assert.equal(phase==='sell'?f.a.sold:phase==='slots'?f.a.spent:f.a.balls,phase==='sell'?2:phase==='slots'?250000:100);
 const late=fixture(phase);late.tick();late.control.free=false;late.tick(91000);
 assert(late.a.off&&!late.a.owns);assert.equal(late.presses,1);assert.equal(late.returns,0);
}
console.log('PASS foreground reinvest yields to reservations after a single saved receipt, storage faults, timeout and real wild protection');
