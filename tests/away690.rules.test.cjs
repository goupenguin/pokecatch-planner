'use strict';
// Deterministic unit checks. No real player data and no changing the game clock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global.window=global;
require('../chrome/core.js');
const src=fs.readFileSync('chrome/game.js','utf8');
function section(a,b){
  const lo=src.indexOf('  function '+a+'('),hi=src.indexOf('  '+b,lo);
  assert(lo>=0&&hi>lo);return src.slice(lo,hi);
}
const rows=new Map(),now=2e12;
const ctx={PCP,legName:String,localStorage:{getItem:k=>rows.get(k),setItem:(k,v)=>{assert(k.startsWith('pcp.awayLog690.'));rows.set(k,v)}}};
vm.runInNewContext(section('legBuff','function legCatch(')+section('berry690','function target308(')+
  section('faster690','async function sample690(')+section('count690','function close690(')+
  section('plainMiss690','async function land690('),ctx);
const {legBuff,berry690,estimate307,window308,faster690,count690,record690,history690,historyText690,plainMiss690}=ctx;
const s={adv:{zone:{foe:150}},legTries:{150:249},buffs:{capture:{key:'golden-razz-berry',until:now+120000,side:'from'}},
  bag166:{'razz-berry':2,'golden-razz-berry':5},lastTick:now};
let total=0;
for(const side of ['from','to'])for(const raw of [0,248,249,250,500,900]){
  for(const end of [0,1,59999,60000,60001,119999,120000,120001,3600000]){
    const x=structuredClone(s);x.legTries[150]=raw;x.buffs.capture.until=now+end;x.linkSide308=side;
    const old=JSON.stringify(x);
    const result=window308(x,60,5,now);
    let left=1;
    for(let k=0;k<5;k++){
      const mult=side==='from'&&end>(k+1)*60000?1.5:1;
      const p=Math.min(.6,3/255+Math.max(0,raw+k-249)*.001)*mult;
      left*=1-p;
    }
    assert.equal(result.n,5);assert(Math.abs(result.keep-(1-left))<1e-12);
    if(side==='from'&&end>0)assert(!/手动使用|可达五成|换果|取消|无果|蔓莓果 /.test(result.report+result.note));
    assert.equal(JSON.stringify(x),old);total++;
  }
}
assert.equal(legBuff({...s,link:{side:'to'}},now).mult,1);
assert.equal(legBuff(s,now).mult,1.5);
assert.equal(legBuff({...s,buffs:{capture:{key:'razz-berry',until:now+1}}},now).mult,1.25);
assert.match(berry690(s,true,now),/每球 1%/);
assert.match(berry690(s,false,now),/金色蔓莓果还剩/);
assert.match(berry690(s,false,now+120000),/无捕获加成/);
assert.equal(estimate307({rate:60,balls:4},2,s,now).n,69);
assert.equal(estimate307({rate:60,balls:4},2,s,now).high,230);
assert.equal(estimate307({rate:60,balls:4},0,{...s,legTries:{150:820}},now).n,1);
assert.equal(estimate307({rate:60,balls:2},0,s,now),null);
const j={started:now-3200,hiddenAt:now-200,mode:'fast',minutes:30,turn:3,round:2,until:now+590000,misses:0,cost:1500};
const shot=(n,p=.012)=>({shots:Array.from({length:n},(_,i)=>[(i+1)*60000,p]),elapsed:60000*n,balls:n});
const hit=shot(24);
const expected=faster690(j,hit,s,now);
assert(expected>0&&expected<1440);
for(const patch of [{mode:'5'},{mode:'10'},{mode:'first'},{round:29},{until:now+1000},{turn:30},{cost:80000}]){
  assert.equal(faster690({...j,...patch},hit,s,now),0);
}
assert.equal(faster690(j,shot(1,.8),s,now),0);
assert.equal(faster690(j,shot(2,.001),s,now),0);
assert.equal(faster690(j,shot(4,NaN),s,now),0);
assert.equal(faster690(j,{...hit,shots:[]},s,now),0);
assert.equal(faster690(j,{...hit,elapsed:null},s,now),0);
assert(faster690(j,hit,s,now)<=faster690({...j,cost:9000},hit,s,now));
assert.equal(faster690({...j,misses:1},shot(12),s,now),0);
const t={id:150,zone:150,shiny:true};
assert.equal(count690({elite:{150:{cx:{tries:22},cxf:{150:{tries:15}}}}},t),15);
assert.equal(count690({elite:{150:{cx:{tries:9}}}},t),9);
assert.equal(count690(s,{...t,shiny:false}),249);
const task=()=>({...j,...t,started:Date.now()-3000,owner:'A',before:45});
const r=task();
assert.equal(record690(r,'caught',s,{tries:51}),6);
record690(r,'stop');
assert.equal(history690('A').length,1);
assert.equal(history690('B').length,0);
record690(task(),'stop');record690(task(),'miss',{...s,elite:{150:{cx:{tries:46}}}});
assert.match(historyText690('A'),/50%.*中断 1 次/);
record690(task(),'miss',{...s,elite:{150:{cx:{tries:45}}}});
assert.equal(history690('A')[0].state,'stop');
record690(task(),'miss',{...s,elite:{150:{cx:{tries:46}}}});
assert.equal(history690('A')[0].state,'miss');
assert.equal(history690('A')[0].balls,1);
for(let i=0;i<38;i++)record690(task(),'stop');
assert.equal(history690('A').length,30);
assert.equal(history690('A')[0].balls,null);
const close={disabled:false,getClientRects:()=>[{}]};
const config={extra:false,count:1,other:false};
const modal={querySelector:q=>q==='.modal-actions button.gold'?close:q.startsWith('.oc-trophy')?config.extra:true,
  querySelectorAll:()=>[close]};
ctx.document={querySelector:q=>q.startsWith('.cu-veil')?config.other:modal,querySelectorAll:()=>Array(config.count).fill(modal)};
const base={mons:[1],stats:{caught:0,battles:10,throws:0},legTries:{150:1}};
const after={mons:[1],stats:{caught:0,battles:20,throws:1},legTries:{150:2}};
const trial=()=>plainMiss690({id:150,shiny:false},base,after);
assert.equal(trial(),close);
assert.equal(plainMiss690(t,base,after),null);
assert.equal(plainMiss690({id:150},base,base),null);
for(const key of ['extra','other','count']){
  const old=config[key];config[key]=key==='count'?2:true;assert.equal(trial(),null);config[key]=old;
}
close.disabled=true;assert.equal(trial(),null);close.disabled=false;
after.mons.push(5);assert.equal(trial(),null);
const code=src.slice(src.indexOf('  function count690('),src.indexOf('  function show306('));
assert(!/location[.](?:replace|reload|assign)|[.]save\(|setItem\(['"]gachamon|[.]remove\(game\)/.test(code));
console.log('PASS AWAY690',total,'expiry/side/pity cases, timing risks, receipts, local history and modal guards');
