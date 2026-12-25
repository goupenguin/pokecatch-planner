'use strict';
// node tests/boss472.test.cjs (offline, no checkout changes)
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8');
const src=read('calc.js');
const data=Object.fromEntries(['species','boss','bloc','moves','taste','live','evo','xp'].map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
const core=read('core.js');
function load(code){
  const ctx=vm.createContext({console});ctx.self=ctx;
  vm.runInContext(core,ctx);vm.runInContext(code,ctx);
  ctx.PCC.setData(data);return ctx.PCC;
}
const old=load(src),C=load(src);
const mon=(i,k,l=100,r=5)=>({u:'m'+k,i,l,r,s:false});
const own=[10,13,129,265,396,16,9,130,134,365,389,272].map((i,k)=>mon(i,k,k<6?20:100,k<6?0:5));
const base=own.slice(0,6).map(m=>m.u);
const offers=[248,149,184,423,465,186].map((i,k)=>({...mon(i,20+k),borrowed:true,taste:{up:{spa:10}}}));
offers.push({...offers[0]}, {...offers[1],u:'m0'});
const input=JSON.stringify({own,base,offers});
let improved=0;
for(const [id,kind] of [[145,'legend'],[145,'elite'],[73831,'mega']]){
  const snap={dexCaught:kind==='elite'?[id]:[],elite:{}};
  old.setTiers(snap);C.setTiers(snap);
  if(kind!=='legend')assert(C.zoneInfo(id)?.tier);
  const sh=C.shinyCtx(snap),rule=C.BOSSRULE[kind],calls=[],real=C.bossWin;
  C.bossWin=(...args)=>{
    const [,t,,n,opt]=args;
    assert.equal(t.length,6);assert(C.teamLegal(t,rule));
    assert(t.filter(m=>m.borrowed).length<=1);
    calls.push([n,opt.trialSeed]);return real(...args);
  };
  const pick=(o=offers,b=base)=>C.friends472(id,own,o,sh,rule,b);
  const x=pick();assert(x);assert(calls.length<=32+Math.max(0,x.eligible-4));assert.equal(x.checked,x.eligible);
  assert(calls.filter(([n])=>n===512).every(([,s])=>s===x.seed));
  const roster=[...own,...offers],team=Array.from(x.team,u=>roster.find(m=>m.u===u));
  const sim=t=>old.bossWin(id,t,old.shinyCtx(snap),x.n,{trialSeed:x.seed}).win;
  assert.equal(x.baseWin,sim(own.slice(0,6)));assert.equal(x.win,sim(team));
  assert(x.win>=x.baseWin);
  if(x.win>x.baseWin){improved++;assert(team.some(m=>m.borrowed&&m.u===x.borrowed));}
  else {assert.deepEqual(Array.from(x.team),base);assert.equal(x.borrowed,null);}
  console.log(kind,x.baseWin,'->',x.win,'calls',calls.length);
  assert.deepEqual(pick(),x);
  assert.equal(pick([],base.map(()=>base[0])),null);
  const none=pick([{...offers[0],u:'m0'},{...offers[0],i:id},{...offers[1],borrowed:false}]);
  assert.deepEqual(Array.from(none.team),base);assert.equal(none.screened,0);
  C.bossWin=real;
}
assert(improved>0);assert.equal(JSON.stringify({own,base,offers}),input);

const extra=[70061,9,10,13,129,265,134,365].map((i,k)=>mon(i,k));
const guest={...mon(70091,30),borrowed:true};
assert(C.isMegaForm(70061)&&C.isMegaForm(70091));
const rule=C.BOSSRULE.mega;
assert(C.teamLegal(extra.slice(0,6),rule));
for(let j=0;j<6;j++)assert(!C.teamLegal(extra.slice(0,6).with(j,guest),rule));
const sh=C.shinyCtx({}),real=C.bossWin;
C.bossWin=(_,t)=>({win:t.some(m=>m.borrowed)?.75:.25,dealt:1});
const rebuild=()=>C.friends472(73831,extra,[guest,guest],sh,rule,base);
const x=rebuild();assert.equal(x.screened,1);assert.equal(x.borrowed,guest.u);
assert(x.team.some(u=>u==='m6'||u==='m7'));
C.bossWin=()=>({win:.25,dealt:1});
assert.deepEqual(Array.from(rebuild().team),base);
C.bossWin=real;
console.log('rebuild and tie OK');
