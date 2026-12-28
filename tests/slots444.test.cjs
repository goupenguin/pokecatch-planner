'use strict';
// #73. Offline only. Optional argument: previously verified local game440.js.
// No profile, game API, external requests or persistent storage.
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const mults=[1,5,10,50,100,250],key=m=>m+'x3';
const snap=()=>({seed:{id:'fixture444',since:42},money:20000000,
  casino:{coins:50,sq:Object.fromEntries(mults.map((m,i)=>[key(m),i*13]))}});
const copy=structuredClone;
function batch(s,picks){
  return {owner:PCP.ugOwner(s),sq:{...s.casino.sq},reserve:500,turns:0,won:0,
    picks:picks.map(mult=>({mult,steps:1}))};
}
function official(file){
  const bytes=fs.readFileSync(file);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),
    'ed54d3cde596c9e0a5de48061fb86935bd22705a10fcb1f356622d1901241d35');
  const source=bytes.toString('utf8');
  const cut=(a,b,from=0)=>{
    const i=source.indexOf(a,from),j=source.indexOf(b,i);
    assert(i>=0&&j>i,a);return source.slice(i,j);
  };
  const start=source.indexOf('const Ne=()=>W.S.casino||=');
  const area=cut('const Ne=()=>W.S.casino||=','}(),a.WORLD_POP=',start);
  assert.match(area,/let Ve="slots",me=3,Xe=1/);
  assert.deepEqual(area.match(/\bqt\([^)]*\)/g),['qt(C)','qt(me)','qt(3)','qt(me)']);
  assert(area.includes('Q=['+mults+']'));
  assert.deepEqual(source.match(/\bbet:\d+/g),Array(6).fill('bet:2500'));
  assert.match(area,/localhost\|127.*?force\(C\).*?Ka=C/);
  assert.deepEqual(area.match(/\bKa\b/g),['Ka','Ka','Ka','Ka']);
  assert(area.includes('C.free?He.free=Math.max(0,(He.free||0)-1):He.balls='));
  const defs=cut('const Ne=()=>W.S.casino||=',';let k=0',start)+';'+
    cut('const ne={seven:{pay:',',R=()=>',start)+';'+cut('function ks(){','let ps=null,Ks=',start);
  // Execute only the accounting prefix with synthetic balances. Stop before UI,
  // animation, persistence or any game integration. Supply deterministic stops.
  const spin=cut('async function Qs(){','const vt=Se()*Xe',start).replace(/^async /,'')+'}';
  assert(!spin.includes('free'));
  const factory=vm.runInNewContext(`(function(W){
    let ps,me=3,Xe=1,Ya=false,Ka=null,sa=0,Ts=false,Ks=0;
    const R=()=>2500,y=(a,b)=>(a+b)%b,noop=()=>{},Be={unlock:noop},
      Dt=noop,ro=noop,lt=noop,Ae=noop,N=noop,e=noop,clearTimeout=noop,ao=noop;
    ${defs}
    ${spin}
    return (m,busy=false)=>{Xe=m;Ya=busy;let stops=0;const before=W.S.money;
      ps=()=>stops++;
      Qs();return [before-W.S.money,stops]};
  })`);
  const W={S:{casino:{free:7}},fixedRoll:(name,k,i)=>{
    assert.equal(name,'slot');assert.equal(k,token);return roll[i];
  },spend:(n,reason)=>{assert.equal(reason,'casino');W.S.money-=n},coinIn:n=>coins+=n};
  const play=factory(W);
  let token,roll,coins=0,sevens=0,bars=0;
  for(const m of mults){
    W.S.money=m*2500-1;
    assert.deepEqual([...play(m)],[0,0]);assert.deepEqual([...play(m,true)],[0,1]);
  }
  assert.equal(W.S.casino.n,undefined);
  W.S.money=1e12;
  const steps=Object.fromEntries(mults.map(m=>[key(m),0]));
  for(let j=0;j<8000;j++){
    roll=[j%20,Math.floor(j/20)%20,Math.floor(j/400)].map(v=>(v+.5)/20);
    for(const m of mults){
      token=key(m)+':'+steps[key(m)]++;
      const r=PCP._csSlotEval((name,k,i)=>{assert.equal(k,token);return roll[i]},m,j);
      const prev=coins;
      assert.deepEqual([...play(m)],[m*2500,0]);
      assert.equal(coins-prev,r.coins);
      assert.equal(W.S.casino.n.sq[key(m)],j+1);
      if(r.hasSeven)sevens++;
      if(r.hasBar)bars++;
    }
  }
  const n=W.S.casino.n;
  assert.deepEqual({...n.sq},steps);assert.equal(n.spins,48000);
  assert.equal(n.won,coins);assert.equal(n.spent,1e12-W.S.money);
  assert.equal(W.S.casino.free,7);assert(sevens&&bars);
  console.log('PASS 0.6.313 six independent lanes, 48000 stops, free balls preserved', {sevens,bars});
}
if(process.argv[2])official(process.argv[2]);
else console.log('Official differential not run. Pass the local 0.6.313 JS path to enable it.');
function checkReceipt(s,a,b,result){
  const before=copy([s,a,b]);
  assert.equal(PCP.slotReceipt212(s,a,b),result);
  if(result!=='ok')assert.deepEqual([s,a,b],before);
}
let spins=0;
for(const pilot of [false,true])for(const m of mults)for(const other of mults){
  const s=snap(),b=batch(s,[m,other,m]),a=pilot?{turns:0,won:0}:b;
  const initial=copy(s);
  for(const mult of [m,other,m]){
    const debit=PCP.slotDebit212(s,b),cost=mult*2500,k=key(mult),at=b.sq[k],coins=s.casino.coins;
    assert.deepEqual(debit,{m:mult,key:k,cost});
    for(const money of [b.reserve+cost-1,NaN,Infinity,-1])assert.equal(PCP.slotDebit212({...s,money},b),null);
    assert.deepEqual(PCP.slotDebit212({...s,money:b.reserve+cost},b),debit);
    a.wait={m:mult,key:k,coins,...(pilot?{at,cost}: {})};
    for(let i=0;i<3;i++)checkReceipt(s,a,b,'pending');
    const stale=copy(s);
    s.money-=cost;s.casino.sq[k]++;s.casino.coins+=PCP.slotWin164(s,mult,at);
    for(const change of [-1,1]){
      const wrong=copy(s);wrong.casino.coins+=change;
      checkReceipt(wrong,a,b,'invalid');
      const jump=copy(s);jump.casino.sq[k]=at+2*change;
      checkReceipt(jump,a,b,'invalid');
    }
    for(const alt of mults)if(alt!==mult){
      const jumped=copy(s);jumped.casino.sq[key(alt)]++;
      checkReceipt(jumped,a,b,'invalid');
      jumped.casino.sq[k]=at;
      checkReceipt(jumped,a,b,'invalid');
      assert.equal(PCP.slotDebit212(jumped,b),null);
    }
    checkReceipt({...s,seed:{id:99,since:42}},a,b,'invalid');
    checkReceipt(s,a,b,'ok');checkReceipt(s,a,b,'invalid');
    checkReceipt(stale,a,b,'invalid');
    assert.equal(a.wait,null);spins++;
  }
  assert.equal(a.turns,3);assert.equal(a.won,s.casino.coins-initial.casino.coins);
  assert.equal(initial.money-s.money,(2*m+other)*2500);
  assert.equal(PCP.slotDebit212(s,b),null);
}
// Exercise the real manual stop/timeout path without native buttons or a browser.
const game=fs.readFileSync('chrome/game.js','utf8');
const start=game.indexOf('function spin166(){'),end=game.indexOf('a.balance=coin;a.spinMs=',start);
assert(start>=0&&end>start);
const screen={dataset:{tab:'slots'},querySelector:q=>q==='.cs-slots .cs-mult'||q==='.cs-slots .cs-start'
  ?{disabled:false,getClientRects:()=>[1]}:null};
const state=snap(),b=batch(state,[5]);
Object.assign(b,{at:0,wait:{key:'5x3',coins:state.casino.coins,m:5}});
const env={PCP,manual166:b,saveSnapshot:state,Date:{now:()=>2000},dead:()=>false,paused:false,
  pureAFK:false,panelActive:false,document:{querySelector:q=>q==='#screen-casino.active'?screen:null,hasFocus:()=>true},
  navigator:{onLine:true},tabOwner:{tick:()=>true},conflict103:()=>false,window:{},candyOwns166:()=>false,
  wildDomGuard207:()=>false,AUTO:{},reason169:()=>'',end166:msg=>{env.manual166=null;return msg}};
env.qs588=q=>env.document.querySelector(q);
vm.runInNewContext(game.slice(game.indexOf('function casinoBattle461('),game.indexOf('function pushGuard425('))+
  game.slice(start,end)+'throw Error("unexpected advance")}throw Error("unexpected next spin")}',env);
const factory={tower:{kind:'candy'},battle:{kind:'tower'}};
assert.equal(env.casinoBattle461(PCP.wildProgress({adv:factory})),'');
assert.match(env.casinoBattle461(PCP.wildProgress({adv:{...factory,tower:{}}})),/对战塔/);
assert.match(env.casinoBattle461({...PCP.wildProgress({adv:factory}),battleShiny:true}),/野生异色/);
assert.equal(env.spin166(),undefined);
state.casino.sq['1x3']++;
assert.match(env.spin166(),/进度异常/);
assert.equal(env.manual166,null);
state.casino.sq['1x3']--;
env.manual166=b;
env.Date.now=()=>60001;
assert.match(env.spin166(),/超时/);
state.casino.coins+=PCP.slotWin164(state,5,state.casino.sq['5x3']++);
assert.equal(env.spin166(),undefined);assert.equal(b.turns,0);
console.log('PASS #73',spins,'manual + pilot receipts, wrong lanes, duplicate/late results, timeout');
