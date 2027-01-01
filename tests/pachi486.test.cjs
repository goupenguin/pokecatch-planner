'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const mod=require('../src/core/casino-slot-planner.js');
const read=name=>fs.readFileSync('chrome/'+name,'utf8'),game=read('game.js');
function cut(a,b){const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i,a);return game.slice(i,j)}
const initial=(c={})=>({trainer:{id:1,since:2},adv:{unlocked:48,chapter:1},items:{coin:750},money:60000,
  mons:[],travel:{to:['johto','hoenn']},casino:{n:{paid:0,balls:0,mys:0},shotN:0,got:[],...c}});
const slim=c=>PCP.slim(initial(c));
test('first visit, invalid counters, lock and linked profiles',()=>{
  const first=PCP.slim({...initial(),casino:undefined,adv:undefined});
  assert.equal(PCP.casinoAnalyze(first,{tab:'pachi'}).pachi.maxStages,2);
  const s=PCP.slim({...initial(),casino:undefined});
  assert.equal(PCP.pachiRecovery446(s)[0].n,1);
  assert.equal(PCP.prizePreview221(s,'pachi')[0].seq,0);
  for(const f of [{lockOnly:true},{linkSide:'to'},{linkSide:'from'}]){
    const blocked={...slim(),...f};
    for(const tab of ['push','pachi'])assert.deepEqual(PCP.prizePreview221(blocked,tab),[]);
    assert.deepEqual(PCP.pachiRecovery446(blocked),[]);
    assert.deepEqual(mod.predictNextMysteryPrizes(blocked),[]);
    assert.deepEqual(mod.predictNextPushSkyDrops(blocked),[]);
  }
  for(const fly of [[{n:4},{n:3}],[{n:3},{n:3}],[{n:5}],{},[null],[{n:0}]]){
    const c=slim({shotN:4,fly});assert.equal(c.casino.invalidFly,true);
    assert.deepEqual(PCP.pachiRecovery446(c),[]);
    assert.equal(PCP.pachiDebit486(c,1),null);
  }
  for(const n of [-1,0.5,'1',Infinity,NaN]){
    assert.deepEqual(PCP.pachiRecovery446(slim({shotN:n})),[]);
    assert.deepEqual(PCP.prizePreview221(slim({n:{mys:n}}),'pachi'),[]);
  }
});
test('only pending shot IDs are read, and mystery preview is never consumed',()=>{
  const s=slim({shotN:510,fly:[{n:492},{n:498,f:1},{n:510}],n:{mys:300}});
  const before=structuredClone(s.casino),r=PCP.pachiRecovery446(s);
  assert.deepEqual(r.map(x=>[x.n,x.free]),[[492,false],[498,true],[510,false]]);
  for(const x of r)assert.equal(x.name,PCP.pachiRecovery446(slim({shotN:x.n-1}))[0].name);
  assert.equal(PCP.prizePreview221(s,'pachi')[0].seq,300);
  assert.deepEqual(s.casino,before);
});
test('a new chapter alone does not grant badges in an unopened region',()=>{
  const s=slim(),open={...s,travelTo:[...s.travelTo,'sinnoh']};
  const prizes=(snap,tab)=>Array.from({length:50},(_,i)=>PCP.prizePreview221({...snap,casino:{...snap.casino,mys:i*12,push:{k:i*8}}},tab)).flat().map(x=>x.item);
  for(const snap of [s,open]){
    assert.deepEqual(prizes(snap,'pachi'),mod.predictNextMysteryPrizes(snap,600).map(x=>x.item));
    assert.deepEqual(prizes(snap,'push'),mod.predictNextPushSkyDrops(snap,400).map(x=>x.item??x.kind));
  }
  assert(!prizes(s,'pachi').includes('ice-stone'));
  assert(prizes(open,'pachi').includes('ice-stone'));
  assert(prizes(s,'pachi').includes('exp-candy-m'));
  assert(!prizes(open,'pachi').includes('exp-candy-m'));
  assert.equal(PCP.casinoAnalyze(s,{tab:'pachi'}).pachi.maxStages,3);
});
test('paid totals, free receipts, session reset and mixed records',()=>{
  const store=new Map();
  const env={PCP,hourly217:()=>0,mode217:()=>'quick',saveObject:{trainer:{id:1,since:2}},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null}};
  vm.runInNewContext(cut('const evo224=', 'let advisor217;')+cut('  function rate217(s){','  function depth217(')+
    cut('  function sugar225(','  function batch166(')+cut('  function batches222(','  function pending224(')+
    cut('  function slotBucket558(', '  function select217(')+
    cut('  const preview229=new Map();','  function duration229('),env);
  const p={picks:[{steps:1,mult:1}],cost:2500,out:20};
  const f=s=>env.forecast229(s,p,2500,true,true,false,250);
  const n={prizes:10700,mid:2,shiny:4,items:{'rare-candy':8},balls:250,paid:1250,mys:10};
  const sess={pachi:{balls:250,paid:1250,money:20000,mid:1,items:{'rare-candy':4,'exp-candy-s':20,'exp-candy-m':10,'exp-candy-xl':3,'exp-candy-big':2}}};
  const a=slim({n,sess,shotN:250}),mixed=slim({n,sess,shotN:251});
  assert.equal(a.casino.ledger.sales,0);assert.equal(a.casino.ledger.candy,39);
  assert.equal(env.rate217(a),80);assert.equal(env.rate217(mixed),250);
  assert.equal(f(a).observed,true);assert.equal(f(mixed).observed,false);assert.equal(f(a).observed,true);
  assert.equal(PCP.casinoAnalyze(mixed,{tab:'slots'}).slots.portfolio.net,null);
  assert.equal(mixed.casino.ledger.paid,1250);
  const b=slim({n,shotN:251,sess:{pachi:{items:{'rare-candy':1},mid:1},push:{items:{'rare-candy':7}}}});
  assert.equal(b.casino.ledger.rare,1);assert.match(env.sugar225(b),/买球 0 颗.*升级糖 1 颗/);
  const c=slim({n,shotN:251}).casino;
  assert.deepEqual([c.mid,c.ledger.rare,c.totalMid,c.totalRare,c.prizes,c.shiny],[0,0,2,8,10700,4]);
});
test('wallet, cumulative paid balls, cost, account, and linked side must all match',()=>{
  for(const qty of [1,5,10,50,100]){
    const s=slim(),w=PCP.pachiDebit486(s,qty),r=()=>PCP.pachiReceipt486(s,w);
    assert.equal(r(),'pending');s.casino.coins-=qty*5;assert.equal(r(),'invalid');
    s.casino.paid+=w.cost;assert.equal(r(),'invalid');
    s.casino.paidBalls+=qty;assert.equal(r(),'ok');
    for(const k of ['paid','paidBalls','coins']){s.casino[k]++;assert.equal(r(),'invalid');s.casino[k]--}
    for(const f of [{seed:{id:3,since:4}},{linkSide:'from'},{lockOnly:true}])
      assert.equal(PCP.pachiReceipt486({...s,...f},w),'invalid');
    assert.equal(PCP.pachiReceipt486(s,{...w,cost:1}),'invalid');
    assert.equal(PCP.pachiReceipt486(s,{...w,owner:null}),'invalid');
  }
  for(const q of [0,-1,3,150,Infinity])assert.equal(PCP.pachiDebit486(slim(),q),null);
});
test('worker subtracts linked storage and only offers a refill when all remaining paid balls are in flight',async()=>{
  const ctx={console,Date,Math,JSON,Map,Set,WeakMap,setTimeout,clearTimeout,fetch:async()=>({ok:false}),postMessage(m){this.last=m}};
  ctx.self=ctx;
  for(const name of ['core.js','calc.js','save-worker.js'])vm.runInNewContext(read(name),ctx);
  const handler=ctx.__pcpCreateSaveProcessor(ctx);
  let id=0;
  for(const [paid,free,storedPaid,storedFree,flight,expected,air] of [
    [5,0,5,0,[],0,0],[10,5,7.8,5,[{n:4},{n:7}],2,2],[0,5,0,1,[],4,0],
    [2,1,0,0,[{n:4},{n:7,f:1}],3,0],[3,0,0,0,[{n:4},{n:7}],3,0],
    [2,0,0,0,[{n:5},{n:4}],null,0],[2,0,0,0,[{n:4},{n:7}],2,2]
  ]){
    const raw=initial({balls:paid,free,shotN:7,fly:flight});
    if(storedPaid||storedFree)raw.link={side:'from',from:'kanto',to:'johto',at:1000,stash:{money:0,items:{},team:[],balls:{balls:storedPaid,free:storedFree}}};
    ctx.last=null;
    await handler({data:{type:'save',id:++id,raw:JSON.stringify(raw),rewards174:false,delta174:false,active:false,device:'offline-test',pageHour221:12}});
    const s=ctx.last.save;assert(s,ctx.last.error);assert.equal(s.flying166,expected!==0);
    assert.equal(s.hand486??null,expected||null);assert.equal(s.airborne218||0,air);
  }
});
function machine(){
  const s=slim(),bag={coin:750},a={phase:'sell',owns:false,coins:750,stock:{},pct:100,spent:0,cash:s.money,round:0,balls:0,sold:0,next:0};
  s.team=['own'];s.cur=null;
  const p={cycle166:a,owner:PCP.ugOwner(s),plan:{leadUid:'own',ci:s.story.chapter},end:5000000};
  const log=[];let where='adventure',saved,err,on=false,shiny=false;
  const btn={getClientRects:()=>[1],isConnected:true,querySelector:()=>({textContent:'500'}),click:()=>log.push('buy')};
  const qty={textContent:'100'},zero={textContent:'0'};
  const root={querySelector:q=>({'.cs-pqty':qty,'.cs-launch':btn,'.cs-auto':{},'.cs-ballsv':zero}[q])};
  const tab={classList:{contains:()=>false},click(){log.push('tab');cs.dataset.tab='pachi'}};
  const cs={dataset:{tab:'slots'},querySelector:q=>({'.cs-pachi':root,'.cs-ballsv':zero,'[data-cs-tab="pachi"]':tab}[q]),querySelectorAll:()=>on?[{getAttribute:()=>'true'}]:[]};
  const yes=()=>true;
  const env={PCP,pilot7:p,saveSnapshot:s,saveObject:{bag166:bag,trainer:s.seed},panelActive:false,travelling:false,sellable224:()=>false,autoRules886:()=>undefined,autoQty886:()=>0,
    pilotNote7:m=>err=m,pilotSave7:()=>{saved=structuredClone(p.cycle166);return true},
    document:{hasFocus:yes,querySelector:q=>{
      if(q==='#screen-casino.active')return where==='casino'?cs:null;
      if(q==='#screen-adventure.active')return where==='adventure'?{}:null;
      if(q.startsWith('#side '))return {getAttribute:()=>'',click(){where=q.includes('adventure')?'adventure':'casino';log.push(where)}};
      return null;
    }},pilotReady7:yes,gap83:yes,wildDomGuard207:()=>shiny,wildFresh:yes,autoTake:yes,autoFree:()=>{}};
  env.qs588=q=>env.document.querySelector(q);
  vm.runInNewContext(cut('function cycle166(', 'function slots164('),env);
  return {s,a,cs,p,bag,log,env,put:()=>{where='casino';cs.dataset.tab='pachi'},flag:k=>{if(k==='shiny')shiny=true;else on=true},
    tick:(now=1000)=>env.cycle166(p,s,now),reload:()=>p.cycle166=structuredClone(saved),get error(){return err}};
}
test('unlaunched balls on adventure drain through the native tab, never through a new purchase',()=>{
  for(const type of ['ok','timeout','changed','switch','auto','shiny','no time','link','hidden','reload']){
    const h=machine(),save=h.env.saveObject,s=h.s;
    save.hand486=2;save.flying166=true;s.casino.free=2;
    if(type==='shiny')h.flag(type);
    if(type==='link')s.linkSide='from';
    if(type==='hidden')h.env.document.hidden=true;
    if(type==='no time')h.p.end=18000;
    h.tick();
    if(['shiny','link','hidden','no time'].includes(type)){assert.deepEqual(h.log,[],type);continue}
    assert.deepEqual(h.log,['casino'],type);
    if(type==='reload')h.reload();
    h.tick(3000);h.tick(4000);assert.deepEqual(h.log,['casino','tab'],type);
    if(type==='timeout')h.tick(100000);
    if(type==='changed'){h.bag.coin--;s.casino.coins--}
    if(type==='switch')h.cs.dataset.tab='push';
    if(type==='auto')h.flag('auto');
    s.casino.free=0;save.flying166=false;h.tick(5000);h.tick(6000);
    if(type==='ok'||type==='reload')assert.deepEqual(h.log,['casino','tab','adventure'],type+' '+h.error);
    else assert(h.p.cycle166.off,type+' '+h.error);
    assert(!h.log.includes('buy'));
  }
});
test('paid cycle persists the receipt, reconciles both counters and stops after an interrupted batch',()=>{
  for(const type of ['ok','reload','legacy','missing','debit','wallet','locked','expiry']){
    const h=machine(),s=h.s;h.put();Object.assign(h.a,{phase:'pachi',owns:true,coins:250});
    h.tick();assert.deepEqual(h.log,['buy']);h.tick(1800);assert.equal(h.log.length,1);
    if(type==='reload')h.reload();
    if(type==='legacy')delete h.a.wait.paid;
    s.casino.coins=h.bag.coin=type==='wallet'?255:250;s.casino.paidBalls=type==='missing'?0:100;s.casino.paid=type==='debit'?5:500;
    if(type==='locked')s.lockOnly=true;
    h.env.saveObject.flying166=true;h.tick(2000);assert.equal(h.p.cycle166.balls,0);
    h.env.saveObject.flying166=false;h.tick(type==='expiry'?100000:3000);
    if(['ok','reload'].includes(type))assert.equal(h.p.cycle166.balls,100);
    else if(type!=='locked')assert(h.p.cycle166.off,type);
    assert.deepEqual(h.log,['buy']);
  }
});
test('manual refill overlaps only a fully launched paid batch with exact receipts',()=>{
  for(const type of ['ok','partial','pending','paid','wallet','auto','owner','single']){
    const h=machine(),{s,env,cs,bag}=h;
    h.put();
    const a={balance:750,autoBalls:true,owner:PCP.ugOwner(s),at:0,ballWait:0,batches229:0,played:0,sugar:0};
    let end,done;
    Object.assign(env,{manual166:a,manualSafe166:()=>true,setTimeout:()=>{},draw166:()=>{},end166:x=>end=x,finish224:()=>done=true});
    vm.runInNewContext(cut('  function feed218(', '  function spin166('),env);
    const qty=cs.querySelector('.cs-pachi').querySelector('.cs-pqty');
    const btn=cs.querySelector('.cs-pachi').querySelector('.cs-launch');
    if(type==='single')a.balance=s.casino.coins=bag.coin=500;
    if(type==='owner')a.owner='other';
    const spin=t=>env.balls222(a,cs,bag.coin,t);
    spin(1000);
    if(type==='owner'){assert(end);assert.deepEqual(h.log,[]);continue}
    assert.deepEqual(h.log,['buy']);
    spin(1100);assert.deepEqual(h.log,['buy']);
    if(type==='pending'){spin(2400);assert.equal(a.played,0);assert.deepEqual(h.log,['buy']);continue}
    s.casino.coins=bag.coin-=500;s.casino.paid=type==='paid'?400:500;s.casino.paidBalls=100;
    if(type==='wallet')s.casino.coins++;
    if(type==='auto'){
      const old=cs.querySelector;
      cs.querySelector=k=>k.startsWith('.cs-auto.')?{}:old(k);
    }
    env.saveObject.flying166=true;env.saveObject.airborne218=type==='partial'?0:16;
    qty.textContent='50';btn.querySelector=()=>({textContent:'250'});
    spin(1700);
    if(['paid','wallet','auto'].includes(type)){assert(end,type);assert.deepEqual(h.log,['buy']);continue}
    if(type==='single'){
      assert(!done);env.saveObject.flying166=false;spin(2300);
      assert(done);assert.equal(a.played,100);assert.deepEqual(h.log,['buy']);continue;
    }
    if(type==='partial'){assert.equal(a.played,0);assert.deepEqual(h.log,['buy']);continue}
    assert.equal(a.played,100);assert.deepEqual(h.log,['buy','buy']);
    s.casino.coins=bag.coin=0;s.casino.paid=750;s.casino.paidBalls=150;env.saveObject.flying166=false;
    spin(2500);assert(done);assert.equal(a.played,150);assert(!end);
  }
});
