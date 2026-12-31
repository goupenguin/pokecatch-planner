'use strict';
/* Only offline, synthetic fixtures. No browser profiles or network. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const variant='GAME761';
const read=name=>fs.readFileSync(path.join(__dirname,'..','chrome',name+'.js'),'utf8');
const source=read('game');
function slice(a,b){const x=source.indexOf(a),y=source.indexOf(b,x);assert(x>0&&y>x,a);return source.slice(x,y)}
const logic=slice('  function wake218(a,','  function move224(')+slice('  function feed218(','  function shown217(');
const worker={console,Date,Math,JSON,Map,Set,WeakMap,setTimeout,clearTimeout,fetch:async()=>({ok:false}),postMessage(m){this.last=m}};
worker.self=worker;
for(const f of ['core','calc','save-worker'])vm.runInNewContext(read(f),worker);
const {PCP}=worker,handler=worker.__pcpCreateSaveProcessor(worker);let seq=0;
const rawState=(coins,paidBalls,paid,free,fly,extra={})=>({trainer:{id:509,since:651},adv:{unlocked:48,chapter:1},items:{coin:coins},money:2500,mons:[],casino:{free,balls:paid,n:{sq:{},spins:0,spent:0,won:0,balls:paidBalls,paid:paidBalls*5,mys:0},bonus:0,shotN:2000,fly,sess:{pachi:{items:{}}}},...extra});
const flights=(n,free=0)=>Array.from({length:n},(_,i)=>({n:i+1,...(i<free?{f:1}:{})}));
async function parse(v){
 worker.last=null;
 await handler({data:{type:'save',id:++seq,raw:JSON.stringify(v),rewards174:false,delta174:false,active:false,device:'offline-test',pageHour221:12}});
 const {save,snapshot,error}=worker.last;assert(save&&snapshot,error);
 return {saveObject:save,saveSnapshot:snapshot,saveApplied:seq,saveSequence:seq};
}
const log={variant,trials:[],timers:{},failed:[]};
const check=(condition,label)=>{if(!condition)log.failed.push(label)};
function harness(snapshot,slot=false){
 const {saveSnapshot:s}=snapshot,owner=PCP.ugOwner(s),stats={costs:[],end:null,done:false,reads:0,offers:0,bets:0,readsPending:0};
 const a={autoBalls:true,owner,at:10,ballWait:0,batches229:0,balance:s.casino.coins,played:0,sugar:0,pachi:!slot,started229:10,turns:0,won:0,totalTurns:0,totalWon:0,loop:false};
 const queue=new Map(),events={},q=[1,5,10,50,100];let id=0,now=10,current=3;
 const mult={isConnected:true,disabled:false,textContent:'×1'},bet={getClientRects:()=>[1],isConnected:true,click:()=>stats.bets++,querySelector:()=>({textContent:'2500'})};
 const qty={get textContent(){return '×'+q[current]},disabled:false,click(){current=(current+1)%q.length}},zero={textContent:'0'};
 const btn={getClientRects:()=>[1],isConnected:true,querySelector:()=>({textContent:''+(5*q[current])}),click(){stats.costs.push(q[current]*5)}};
 const root={querySelector:k=>({'.cs-pqty':qty,'.cs-launch':btn,'.cs-auto':{},'.cs-ballsv':zero}[k])};
 const screen={dataset:{tab:slot?'slots':'pachi'},querySelector:k=>({'.cs-pachi':root,'.cs-slots .cs-mult':mult,'.cs-slots .cs-start':bet}[k])};
 const query=q=>q==='#screen-casino.active'?screen:null;
 const stop=msg=>{stats.end=msg;env.manual166=null};
 const env={...snapshot,PCP,manual166:a,manualSafe166:()=>true,Date:{now:()=>now},saveBusy:false,dead:()=>false,paused:false,pureAFK:false,panelActive:false,
 document:{hasFocus:()=>true,querySelector:query,hidden:false},qs588:query,navigator:{onLine:true},window:{},AUTO:{},tabOwner:{tick:()=>true},candyOwns166:()=>false,casinoBattle461:()=>'',conflict103:()=>false,reason169:()=>'',onWin:(n,f)=>events[n]=f, end166:stop,finish224:()=>{stats.done=true;env.manual166=null},draw166(){},
 setTimeout:(fn,ms)=>{queue.set(++id,{fn,time:now+ms});return id},clearTimeout:key=>queue.delete(key),saveRaw:'x'.repeat(1048576),rawSave(){stats.reads++;if(env.saveBusy)stats.readsPending++;return env.saveRaw},offerSave(){stats.offers++}};
 vm.runInNewContext(logic,env);
 const run=()=>env.spin166();
 const to=t=>{let runs=0;while(queue.size){const [key,item]=[...queue].sort((a,b)=>a[1].time-b[1].time)[0];if(item.time>t)break;if(++runs>2500)throw Error('timer overflow');queue.delete(key);now=item.time;item.fn()}now=t};
 if(slot)Object.assign(a,{sq:{...s.casino.sq,'1x3':0},picks:[{mult:1,steps:1}],wait:{owner,key:'1x3',at:0,coins:s.casino.coins,m:1,cost:2500}});
 return {env,a,stats,run,to,events,queue,zero,qty,btn,mult,apply:snap=>{Object.assign(env,snap);events['pcp-save-ready']()}};
}
async function checkBalls(){
 for(const [name,coins,balls,free,fly,want,change] of [
  ['downshift100to50',750,64,0,flights(64),250],
  ['downshift100to1',505,109,0,flights(109),5],
  ['tube110',1000,110,0,flights(110),500],
  ['tube132',1000,132,0,flights(132),500],
  ['tube192',1000,192,0,flights(192),500],
  ['tube193invalid',1000,193,0,flights(193),0],
  ['partial',1000,111,0,flights(110),0],
  ['queuedFree',1000,110,1,flights(110),0],
  ['airFree',1000,110,1,flights(111,1),0],
  ['oneFree',505,0,1,flights(1,1),0],
  ['lostFreeFlag',1000,2,1,flights(3),0],
  ['lostFreeFlagLarge',1000,110,1,flights(111),0],
  ['lastPaid',500,1,0,flights(1),0],
  ['lastBonus',500,0,1,flights(1,1),0],
  ['waitingDOM',1000,109,0,flights(109),0,h=>h.zero.textContent='1'],
  ['starredDOM',1000,110,0,flights(110),0,h=>h.zero.textContent='1★'],
  ['buttonDisabled',1000,110,0,flights(110),0,h=>h.btn.disabled=true],
  ['changedOwner',1000,110,0,flights(110),0,h=>h.env.saveSnapshot.seed.id++],
  ['counterMismatch',1000,110,0,flights(110),0,h=>h.env.saveSnapshot.casino.paidBalls++],
  ['qtyMismatch',1000,110,0,flights(110),0,h=>h.a.buy486.qty=50],
  ['wrongCost',1000,110,0,flights(110),0,h=>h.a.buy486.cost=1],
  ['hidden',1000,110,0,flights(110),0,h=>h.env.document.hidden=true],
  ['focusLost',1000,110,0,flights(110),0,h=>h.env.document.hasFocus=()=>false],
  ['paused',1000,110,0,flights(110),0,h=>h.env.paused=true]
 ]){
  const h=harness(await parse(rawState(coins,200,0,0,[])));h.run();assert.deepEqual(h.stats.costs,[500]);
  h.to(380);const s=await parse(rawState(coins-500,300,balls,free,fly));h.apply(s);change?.(h);h.run();
  check(h.stats.costs.length===1,name+' early');
  h.to(820);for(let j=0;j<8;j++){h.events['pcp-save-ready']();h.run()}h.to(1500);
  const got=h.stats.costs.slice(1);check(JSON.stringify(got)===JSON.stringify(want?[want]:[]),name+' wanted '+want+' actual '+JSON.stringify(got));
  if(['lastPaid','lastBonus'].includes(name)){
    check(!h.stats.done,name+' early finish');h.apply(await parse(rawState(0,300,0,0,[])));h.to(1600);h.run();check(h.stats.done&&h.a.played===100,name+' missing final receipt');
  }
  log.trials.push({name,want,got,end:h.stats.end,done:h.stats.done});
 }
}
async function checkPoll(){
 for(const name of ['slot','pachi','busy','queue','cancel','changedTicket']){
  const h=harness(await parse(rawState(1000,0,0,0,[])),name==='slot');
  h.run();h.to(1010);h.run();
  if(name==='busy'){h.env.saveBusy=true;h.env.saveSequence++}
  if(name==='queue'){h.zero.textContent='87';h.apply(await parse(rawState(500,100,100,0,flights(13))))}
  if(name==='cancel')h.env.manual166=null;
  if(name==='changedTicket'){h.a.buy486={...h.a.buy486};h.a.at=1050}
  const initialReads=h.stats.reads;
  for(let i=2;i<=60;i++){
    h.to(10+i*1000);
    if(!['cancel','changedTicket'].includes(name))h.run();
  }
  h.to(60011);
  log.timers[name]={reads:h.stats.reads,readWhenBusy:h.stats.readsPending,queued:h.queue.size,clicks:h.stats.costs.length,bets:h.stats.bets};
  check(h.stats.reads<=1,name+' extra storage reads '+h.stats.reads);
  if(['cancel','changedTicket','busy'].includes(name))check(h.stats.reads===initialReads,name+' stale');
  check(h.stats.costs.length<2&&h.stats.bets===0,name+' duplicate charge');
 }
}
(async()=>{await checkBalls();await checkPoll();console.log(variant,log.trials.length,log.timers,log.failed);if(log.failed.length)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=2});
