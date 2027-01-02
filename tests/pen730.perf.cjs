'use strict';
// Count indexed reads in the action bar ONLY (not the game, listeners or DOM).
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const current=path.resolve(process.env.PCP_EXT712||'chrome');
const data=Object.fromEntries(['species','nursery','endgame565','evo'].map(k=>[k,require(path.join(current,'data',k+'.json'))]));
const old=process.env.PEN730_OLD;
const contents=(base,f)=>(base&&!old?execFileSync('git',['show','4e5a65e8:chrome/'+f],{encoding:'utf8',windowsHide:true,maxBuffer:12e6}):
  fs.readFileSync(path.join(base?old:current,f),'utf8')).replaceAll('\r\n','\n');
const mon=(u,i,s=false,w='box',r=1,l=80)=>({u,i,w,r,l,s:+s});
function load(base){
  const ctx=vm.createContext({penData678:data,parentTable:null,archive:null,MEM:{},penBusy678:false,penLease893:null,penMsg678:'',escH:String});
  vm.runInContext('globalThis.self=globalThis',ctx);
  for(const f of ['combat-core569.js','core.js','pichu.js'])vm.runInContext(contents(base,f),ctx);
  const js=contents(base,'game.js');
  const cut=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert(i>0&&j>i,a);return js.slice(i,j)};
  const build=vm.runInContext(cut('function activePenLoanMons679(','async function returnToPension679(')+
    cut(base?'function buildActionBar678(':'function actionPlans730(','let lastActionPlan678=')+';buildActionBar678',ctx);
  return {ctx,build,P:ctx.PCP};
}
function trial(instance,n){
  const {ctx,build,P}=instance;
  const residents=[mon('d',132,true,'pension'),mon('pik',25,false,'pension'),mon('r',26,true,'pension'),mon('m',150,false,'pension')].slice(0,n);
  const box=Array.from({length:1544-n},(_,i)=>mon('m'+i,i%721+1,i%7===0,'box',i%5,i%30+70));
  let reads=0;
  const watch=rows=>new Proxy(rows,{get(t,k){if(typeof k==='string'&&/^\d+$/.test(k))reads++;return t[k]}});
  const snap={seed:{id:4,since:123},team:['m2'],mons:watch([...box,...residents]),penSlots107:4,eggs:[],incubators:4,story:{unlocked:101}};
  const set=s=>{ctx.penMemo={snap:s,pen:s.mons.filter(m=>m.w==='pension')};reads=0};
  const picks=r=>[r.ditto.status,r.ditto.mon?.u,Array.from(r.lvPlan.picks,x=>[x.mon.u,x.reason]),Array.from(r.shinyPlan.picks,x=>[x.mon.u,x.reason])];
  set(snap);
  const first=build(snap),cold=reads;
  reads=0;
  for(let i=0;i<30;i++){
    ctx.penBusy678=i%2===1;ctx.penLease893=ctx.penBusy678?{}:null;ctx.penMsg678='busy'+i;
    const result=build(snap);
    assert.deepEqual(picks(result),picks(first));assert(result.html.includes(ctx.penMsg678));
  }
  const warm=reads;reads=0;
  ctx.penBusy678=false;ctx.penLease893=null;ctx.penMsg678='';
  ctx.MEM.pcpCandyWeek=['dark'];build(snap);
  const week=reads;reads=0;
  const actual=P.ugDate;
  P.ugDate=()=> '2099-01-01';build(snap);
  const day=reads;P.ugDate=actual;reads=0;
  ctx.penData678={...data};build(snap);
  const table=reads;ctx.penData678=data;
  if(n<4)assert(week&&day&&table);
  const changed={...snap,seed:{id:5,since:88},mons:watch([mon('new',132,true),mon('loan',25,true)])};
  set(changed);
  assert.equal(build(changed).ditto.mon.u,'new');
  ctx.MEM.pcpPenLoan679={day:P.ugDate(),owner:P.ugOwner(changed),uids:['loan']};
  assert.equal(build(changed).loanMons[0].u,'loan');
  delete ctx.MEM.pcpPenLoan679;
  assert.equal(build(changed).loanMons.length,0);
  return {cold,warm,week,day,table,picks:picks(first)};
}
const before=load(true),after=load(false);
for(const slots of [0,1,2,4]){
  const a=trial(before,slots),b=trial(after,slots);
  assert.deepEqual(a.picks,b.picks);
  assert.equal(b.warm,0);assert(b.cold<=a.cold*.8);
  console.log('PEN730',slots,'cold',a.cold,b.cold,'repeat',a.warm,b.warm,'week/day/table',b.week,b.day,b.table);
}
const P=after.P,p=P.pichu;
const ditto=mon('a',132);
for(const bad of [mon('f:a',132),mon(null,132),mon('',132),{...ditto,lent:true},{...ditto,borrowed:true},{...ditto,link89:1}]){
  const s={mons:[bad,mon('b',132)],penSlots107:4};
  assert.equal(P.pickPensionDitto678(s).mon.u,'b');
  assert.equal(P.pickPensionShinyParents679(s,data).ditto.u,'b');
}
const ps={mons:[mon('a',132,false,'pension'),mon('b',25,false,'pension'),mon('c',99999,true,'pension')]};
const seq={roll:()=>.98,start:0,masks:[0,8,12,14,15]};
assert(p.futureEggs207(ps,seq,5).every(x=>x.result===null));
for(const extra of [{lockOnly:true},{eggEstimated165:true},{eggWait165:1},{eggServer:true}]){
  const s={...ps,mons:ps.mons.slice(0,2),...extra};
  assert(p.futureEggs207(s,seq,5).every(x=>x.result===null));
}
console.log('PASS PEN730 selection, invalidation and unknown inputs');
