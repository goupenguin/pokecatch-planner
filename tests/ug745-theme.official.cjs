'use strict';
// The public client is run locally against a new synthetic trainer on every draw.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP||(process.env.PCP_DIST633&&path.join(process.env.PCP_DIST633,'public-0640b-app.js'));
if(!file){console.log('SKIP optional UG745 theme public client');process.exit(0)}
const build=require('./client673.cjs').client(file);assert.equal(build.id,'0640');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0),random:()=>.5}).win;
A.Cloud={eggServer:false,touch(){}};
const G=A.Game,U=A.Underground,X=A.CONFIG.UNDERGROUND;
global.self=global;require('../chrome/core');require('../chrome/calc');
const catalog=X.THEMES,keys=Array.from(catalog,t=>t.key);
assert.deepEqual(PCC.UG_THEMES,keys);
const local={localUnder689:true},idle=keys.slice(0,4);
let sends=0,reveals=0;
function make(next,occupied=[],extra=3){
  const s=G.reset();
  Object.assign(s,{trainer:{...s.trainer,id:1,since:2},adv:{chapter:101,unlocked:101,badges:[X.OPEN_BADGE]},
    travel:{to:A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows).map(r=>r.key)},mega:{g:{},s:{}},
    mons:[64602,373,716].map((id,i)=>({id,uid:'m'+i,rank:5,level:100,reg:'sinnoh'})),
    under:{day:PCP.ugDate(),used:{},sent:0,extra,n:2,top:170,geodes:[0,0,0,0,0],
      slots:occupied.map(([bay,theme])=>({bay,theme,mons:[],end:Date.now()+100000})),
      opened:[0,0,0,0,0],next:{...next}}});
  return s;
}
async function verify(next,occupied,bay,expected,{server=false,extra=3}={}){
  const create=()=>make(next,occupied,extra);
  const state=PCP.slim(create(),{client640:true}).under,before=JSON.stringify(state);
  const fc=PCC.ugThemeForecast(state,server?{eggServer:true,localUnder689:false}:local);
  assert.equal(JSON.stringify(state),before,'read-only forecast');
  const f=fc.future.find(r=>r.bay===bay);
  assert(f);assert.equal(f.prob,1/f.pool.length);
  assert.deepEqual(f.pool,expected);
  if(server)assert.equal(fc.note,'server');
  for(let i=0;i<f.pool.length;i++){
    const s=create();
    if(f.waiting)s.under.slots=s.under.slots.filter(slot=>slot.bay!==bay);
    // Check the actual code's bin order, including the end points.
    A.Math.random=()=>i===0?0:i===f.pool.length-1?1-Number.EPSILON:(i+.5)/f.pool.length;
    if(f.after){
      A.Cloud.eggServer=server;
      if(server){A.Cloud.underSeed=async({n})=>({n,s:'fixture'});A.Cloud.pushNow=async()=>{}}
      const receipt=await U.send(s.mons.map(m=>m.uid),bay,100);
      assert.equal(receipt?.theme,f.after,receipt?.error);
      assert.equal(s.under.next[bay],f.pool[i],'official draw after dispatch');sends++;
    }else{
      assert.equal(U.theme(bay).key,f.pool[i],'official new or conflicting theme');reveals++;
    }
    A.Cloud.eggServer=false;
  }
  return fc;
}
(async()=>{
  const first=PCC.ugThemeForecast({extra:3,next:idle,slots:[]},3);
  assert.deepEqual(first.future.map(f=>f.bay),[0,1,2,3]);
  for(let bay=0;bay<4;bay++)await verify(idle,[],bay,keys.slice(4));
  const busy=[[1,keys[4]],[2,keys[5]]];
  await verify(idle,busy,0,keys.slice(6));
  await verify(idle,busy,1,[keys[4],...keys.slice(6)]);
  const missing=await verify({1:keys[1],2:keys[2],3:keys[3]},busy,0,[keys[0],...keys.slice(6)]);
  assert.equal(missing.future[0].after,null);
  const dup=[keys[0],keys[0],keys[2],keys[3]];
  const duplicate=await verify(dup,[],1,[keys[1],...keys.slice(4)]);
  assert(!duplicate.known.some(r=>r.bay===1));assert(duplicate.future[1].reroll);
  await verify(dup,[],0,[keys[1],...keys.slice(4)]);
  await verify(idle,[[3,keys[0]]],0,keys.slice(4));
  await verify(idle,[],0,keys.slice(4),{server:true});
  const blank=await verify({},[],0,keys,{extra:0});assert.equal(blank.bays.length,1);
  assert.equal(PCC.ugThemeForecast({extra:3,next:idle},{localUnder689:false}).future.length,0);
  // Twelve themes and four bays normally leave candidates. Shrink only the
  // synthetic catalog to exercise the same client's priority fallback.
  for(const n of [6,4,1]){
    X.THEMES=catalog.slice(0,n);PCC.UG_THEMES=keys.slice(0,n);
    if(n===6)await verify(idle,busy,0,[keys[1],keys[2]]);
    if(n===4)await verify(idle,[],0,keys.slice(1,4));
    if(n===1)await verify([keys[0]],[],0,[keys[0]],{extra:0});
  }
  console.log('PASS',build.hash.slice(0,10),{sends,reveals},'4 idle bays, mixed, missing, duplicate, server, three fallback levels');
})().catch(e=>{console.error(e);process.exitCode=1});
