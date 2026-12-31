'use strict';
// Exercise the actual shared worker, including early returns for the two training pages.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY),out=[];
const load=f=>vm.runInContext(fs.readFileSync('chrome/'+f,'utf8'),ctx,{filename:f});
Object.assign(ctx,{self:ctx,onmessage:null,performance,structuredClone,console,CustomEvent,postMessage:q=>out.push(q),
  importScripts:(...files)=>files.forEach(load),
  fetch:async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('chrome/'+f,'utf8'))})});
load('evtworker.js');load('core.js');
const {PCP:P,PCB:B,PCF:F}=ctx;
const day=P.ugDate(),whole=require('../chrome/data/whole403.json');
const forms=[493,...Array.from({length:16},(_,j)=>49301+j)];
const ids=[49317,184,289,308,660,716,500,486,505,73061];
const mons=ids.map((i,j)=>({i,l:100,r:j?5:4,u:'m'+j,s:j%2,w:'box',taste:{up:{atk:25},h:'spa',n:25,sw:{}},...(j?{}:{god736:.17})}));
const base={seed:{id:736,since:1},mons,dexShiny:[],dexCaught:[],eventTeams:{},items:{},story:{chapter:83,unlocked:101,badges:[]}};
const modern={...base,client640:true,god736:{bonus:.17,mastered:forms,count:17}};
const run=async(snap,opts)=>{
  out.length=0;
  await ctx.onmessage({data:{t:'run',base:'data/',day,snap,kind:'bloc',arg:71,taste:'atk',left:1,used:0,team:mons.map(m=>m.u),...opts}});
  const last=out.at(-1);
  assert.equal(last?.t,'done',JSON.stringify(last)?.slice(0,200));
  const m=mons[1],a=F._ally(m,()=>0);
  assert.equal(a.st.atk,Math.floor((2*(snap.client640?90:50)+5)*1.15**5*1.2));
  assert.equal(B.templates403(71,[m],()=>0).get(m).st.atk,a.st.atk);
  return last.res;
};
(async()=>{
  const invested=await run(modern,{invest:true});
  assert.equal(invested.kind,'bloc');
  const actual=B.plan(mons,{day,boss:71,taste:'atk',attempt:1},()=>0);
  const enhanced=mons.with(0,{...mons[0],r:5,god736:.2});
  const after=B.plan(enhanced,{day,boss:71,taste:'atk',attempt:1},()=>0);
  assert.equal(invested.base.mean,actual.step);
  assert.equal(invested.rows.find(x=>x.u==='m0').mean,after.step);
  await run(base,{invest:true});
  await run(modern,{graduate403:true,picks:['49317:1']});
  const G=ctx.PCGraduate;
  assert(!G.open408({i:49317,s:1},whole,false,base));
  assert(G.open408({i:49317,s:1},whole,false,modern));
  assert.equal(G.target(mons[0],'atk','spa',modern).god736,.2);
  assert.equal(G.target({...mons[0],s:1,i:493},'atk','spa',modern).god736,.17);
  assert.equal(F.promoted736(modern,mons[0]).god736,.17);
  const t=mons.slice(0,6).with(0,{...mons[0],r:5});
  assert.equal(F.experiment414(modern,t,day,'rock',12).mons[0].god736,.2);
  const known={...modern,god736:{bonus:.17,mastered:forms.with(0,49317),count:17}};
  assert.notEqual(F.replay404(modern,t,day,'rock',12).key,F.replay404(known,t,day,'rock',12).key);
  assert.notEqual(P.candyStamp150(base,t.map(x=>x.u)),P.candyStamp150(modern,t.map(x=>x.u)));
  assert.notEqual(P.eventSignature(base,'bloc'),P.eventSignature(modern,'bloc'));
  await run(base,{graduate403:true});
  await run(modern,{kind:'candy',arg:'rock',invest:true,team:mons.slice(0,6).map(x=>x.u)});
  assert.equal(mons[0].god736,.17);
  console.log('PASS same worker, training / graduation / candy, promotions, duplicate shiny and legacy cache isolation');
})().catch(e=>{console.error(e);process.exitCode=1});
