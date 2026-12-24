'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core');
const key=require('../chrome/data/wild.json').key;
const source=fs.readFileSync('chrome/pichu.js','utf8');
const load=code=>{
  const ctx={PCP:{...PCP}};
  vm.runInNewContext(code.replace('PCP.pichu={','PCP.pichu={form446:typeof form446==="function"?form446:null,getSequence166,slotResult207,'),ctx);
  return ctx.PCP.pichu;
};
const p=load(source);
const mon=(i,s=0)=>({w:'pension',i,s});
const s={seed:{since:456,id:123},eggLaid:13,belue:4,mons:[mon(132),mon(26,1),mon(25)],eggs:[]};
for(const id of [442,479,47901,47905]){
  const mixed={...s,mons:[mon(132),mon(25),mon(id,1)]};
  assert.equal(p.futureEggs207(mixed,{roll:()=>.99,start:13,masks:[12]})[0].result,null);
}
const seq=p.getSequence166(s,key);
for(const patch of [{eggServer:true},{lockOnly:true},{eggWait165:1},{eggEstimated165:true},{mons:[]}]){
  assert(p.futureEggs207({...s,...patch},seq,24).every(r=>r.result===null));
}
assert.equal(p.slotResult207({k:1,known:true,shiny:false},{roll:()=>0}),false);
assert.equal(p.slotResult207({k:1,known:true,shiny:true},{roll:()=>1}),true);
assert.equal(p.slotResult207({uid:2},seq),null);
assert.match(p.eggTable166({...s,seed:null,eggs:[{id:1,known:true,shiny:true}]},key,true),/已记录.*异色/);
assert.doesNotMatch(p.eggTable166({...s,eggWait165:1},key,true),/data-order303|24 颗内无/);
const table=p.eggTable166(s,key);
assert.equal((table.match(/data-current446/g)||[]).length,24);
const visible=snap=>[...p.eggTable166(snap,key).matchAll(/data-current446="(normal|unknown|shiny)"/g)].map(x=>x[1]);
for(const snap of [s,{...s,mons:[mon(132),mon(442)]},{...s,belue:0},s]){
  const expected=Array.from(p.futureEggs207(snap,seq,24),x=>x.result===null?'unknown':x.result?'shiny':'normal');
  assert.deepEqual(visible(snap),expected);
}
assert(visible({...s,mons:[mon(132),mon(442)]}).every(x=>x==='unknown'));
assert.match(p.form446({id:592},seq),/待核/);
assert.match(p.form446({id:351},seq),/天气/);
assert.match(p.form446({id:664},seq),/花纹/);
assert.match(table,/已产|未产/);
if(process.argv[2]){
  const game=fs.readFileSync(process.argv[2],'utf8');
  const part=(start,end)=>{
    const i=game.indexOf(start),j=game.indexOf(end,i);
    assert(i>=0&&j>i&&j-i<2000,start);return game.slice(i,j);
  };
  const code=part('const ds=g=>as.SHINY_RATE','function On()')+part('function ci(g,Ee=Ne())','const ui=()=>+c().bx')+
    part('function to(g){return"shiny"in g',',bo=(g,Ee=Ne())')+';'+part('function La(D){const E=a.WEATHER','const $e=D=>')+
    part('const ke=Object.fromEntries(N.filter(D=>D.female)','return{LIST:N')+';this.api={ci,to,La,ie,Cn}';
  const as=vm.runInNewContext('({'+part('LAYS:{490:489','NO_EGG_FORMS:')+part('SHINY_RATE:1/512,SHINY_PARENT_RATE','SHINY_BERRY_MAX:')+'})');
  as.HATCH_MIN=240;
  let uid=0,pen;
  const ctx={as,k:{},c:()=>pen,le:()=>++uid,tr:()=>null,Qr:m=>m,To:()=>172,
    N:[{base:592,id:59201,female:true},{base:351,id:35101,weather:['sun']}],a:{WEATHER:{current:()=>'sun'},Game:{}}};
  vm.runInNewContext(code,ctx);
  const {ci,to,La,ie,Cn}=ctx.api;
  ctx.a.Game.fixedRoll=Cn;
  assert.equal(La(351),35101);
  let rare=0,stars=0,ladies=0;
  for(let id=1;id<=64;id++){
    const snap={...s,seed:{...s.seed,id}};
    ctx.k.trainer=snap.seed;
    const q=p.getSequence166(snap,key),future=p.futureEggs207(snap,q,24);
    pen={laid:snap.eggLaid,bx:snap.belue};
    const parents=s.mons.slice(1).map(m=>({mon:{id:m.i,shiny:!!m.s}}));
    for(let i=0;i<24;i++){
      const egg=ci(parents,i*14400000),actual=to(egg);
      assert.equal(egg.k,snap.eggLaid+i);
      assert.equal(egg.id===17201,q.roll('egg',egg.k,2)<.01);
      assert.equal(!!egg.bx,future[i].boost);
      assert.equal(actual,future[i].result);
      assert.equal(actual,p.slotResult207(egg,q));
      assert.equal(ie(592,'h'+egg.uid)===59201,p.form446({id:592,uid:egg.uid},q).includes('雌'));
      rare+=+(egg.id===17201);stars+=+actual;ladies+=+(ie(592,'h'+egg.uid)===59201);
    }
  }
  assert(rare&&stars&&ladies);
  console.log({rare,stars,ladies});
}
if(process.argv[3]){
  const old=load(require('node:child_process').execFileSync('git',['show',process.argv[3]+':chrome/pichu.js'],{encoding:'utf8'}));
  const calls=[0,0];
  for(let id=1;id<=64;id++){
    const snap={...s,seed:{...s.seed,id}};
    const q=p.getSequence166(snap,key);
    const run=(mod,j)=>Array.from(mod.futureEggs207(snap,{...q,roll(...args){calls[j]++;return q.roll(...args)}},24),x=>x.result);
    assert.deepEqual(run(old,0),run(p,1));
  }
  assert(calls[1]<calls[0]*.8);
  console.log({parentRolls:calls});
}
console.log('PASS breed446');
