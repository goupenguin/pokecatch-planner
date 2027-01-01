'use strict';
global.self=global;
for(const name of ['combat-core569','core','calc','bloc','cf','graduation403'])require('../chrome/'+name+'.js');
const {PCF:F,PCC:C,PCB:B,PCGraduate:G}=global;
const D=Object.fromEntries('bloc moves evo species ug boss live taste xp shortlist403 whole403 endgame565'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const snap={seed:{id:846,since:1},client640:true,client641:true,items:{},dexShiny:Object.keys(D.species.sp).map(Number),dexCaught:[],mons:[],story:{badges:['Maître Hoenn','Maître Kalos'],chapter:83,unlocked:101},eventTeams:{},candy:{runs:0},bloc:{runs:0}};
C.setData(D);F.useClient736(snap);B.useClient736(snap);F.set(D.bloc,D.moves,D.species,D.evo);B.set(D.bloc);B.setMoves(D.moves);
const day='2026-12-26',old=require('../scripts/endgame-controls846.json'),eg=D.endgame565;
const assert=require('node:assert/strict');
const failures=[],paid=[];
let beforeCalls=0,afterCalls=0,warmCalls=0,work=0;
const plan=B.plan;
B.plan=(...args)=>{work++;return plan(...args)};
let checked=0,full=0;
for(const [id,team] of Object.entries(eg.bloc)){
 const boss=+id,other=eg.proof846.bloc[id].alternative,prior=old.bloc[0][id];
 const row=new Map([...team,...prior,...other].map(([i,s])=>[i+'-'+s,G.target({i,s,u:i+'-'+s,w:'box'},...eg.tastes[i],snap)]));
 const live={...snap,mons:[...row.values()]},bonus=C.shinyCtx(live).bonus;
 const form=pairs=>pairs.map(([i,s])=>row.get(i+'-'+s));
 for(const taste of ['atk','def','spa','spd','spe','all']){
  const a=G.blocArena({B,day:{day,boss,taste},shb:bonus,left:1});
  const options={days:4,today:day,cand:14,attempt:1,owner:'test'};
  // Also prime the quick-search cache without the actual ordered references.
  work=0;
  const without=B.best(boss,taste,live.mons,bonus,options);
  beforeCalls+=work;work=0;
  const refs846=B.references846(eg,boss);
  const result=B.best(boss,taste,live.mons,bonus,{...options,refs846});
  afterCalls+=work;work=0;
  const reloaded=structuredClone(live.mons);
  const warm=B.best(boss,taste,reloaded,bonus,{...options,refs846});
  warmCalls+=work;
  assert.deepEqual(result,warm);assert(warm.team.every(m=>reloaded.includes(m)));
  assert(B.legal(result.team));assert(result.team.every(m=>live.mons.includes(m)));
  const quick=a.evaluate(result.team),compare=[a.evaluate(form(team)),a.evaluate(form(other)),a.evaluate(form(prior))];
  const best=compare.slice().sort((x,y)=>y.reward-x.reward||y.score-x.score)[0];
  checked++;
  const initial=a.evaluate(without.team);
  const ahead=(x,y)=>x.reward>y.reward||x.reward===y.reward&&x.score>y.score+1e-9;
  if(ahead(best,quick)||ahead(initial,quick))failures.push([boss,taste,'picker',quick.reward,best.reward]);
  if(quick.reward>initial.reward)paid.push({boss,taste,live,refs846,team:result.team.map(m=>m.u),payout:quick.reward});
  if(ahead(best,initial)){
   // Check the separate training path even when the panel supplied its old quick team.
   const g=G.bloc({kind:'bloc',snap:live,taste,day,boss,arg:boss,left:1,used:0,team:without.team.map(m=>m.u)},D);
   const grad=g.now&&a.evaluate(g.now.team.map(m=>row.get(m.u)));
   if(!grad||ahead(best,grad))failures.push([boss,taste,'training',grad?.reward,best.reward]);
   full++;
  }
 }
}
assert.equal(checked,96);
assert.deepEqual(failures,[]);
assert.equal(warmCalls,0);
B.plan=plan;
console.log({beforeCalls,afterCalls,warmCalls,higherRewards:paid.length});
console.log('PASS',checked,'Pokeblock picker controls including cold versus warm,',full,'training comparisons');

// Use the actual panel summary, event worker and MV3 fallback, including the
// packaged catalog loader. Both browsers should receive the same ordered UIDs.
async function verify(){
 const fs=require('node:fs'),source=f=>fs.readFileSync(require.resolve('../chrome/'+f+'.js'),'utf8');
 const bg=source('bg'),runtime={getURL:x=>x};
 const fetch=async path=>({ok:true,json:async()=>structuredClone(D[path.split('/').pop().slice(0,-5)])});
 const inline=new Function('B','calcData','fetch','bgSwallow588',bg.slice(bg.indexOf('const EVT_BUSY='),bg.indexOf('// One dedicated replay at a time.'))+
   'return {runEvtInline,blocRefs846}')({runtime},async()=>{},fetch,(_,e)=>{throw e});
 let out;
 const receive=new Function('self','importScripts','postMessage','fetch','onmessage',source('evtworker')+';return onmessage')(
   global,()=>{},r=>{if(r.t!=='progress')out=r},fetch);
 const send=async data=>{
   out=null;await receive({data:structuredClone(data)});
   assert(out&&!out.err&&out.t==='done',out?.err);return out.res||out.r;
 };
 const today=F.today;
 F.today=()=>day;
 try{
  assert(paid.length>0);
  for(const {boss,taste,live,refs846,team,payout} of paid){
    const refs=await inline.blocRefs846(boss);
    assert.deepEqual(refs,refs846);
    const run=await inline.runEvtInline('bloc',boss,live,0,undefined,taste,refs);
    assert.deepEqual(run.team,team);assert.equal(run.got+run.rb,payout);
    const event=await send({t:'run',base:'data/',kind:'bloc',arg:boss,taste,snap:live,refs846:refs});
    assert.deepEqual(event.team,team);assert.equal(event.got+event.rb,payout);
    const ctx=C.shinyCtx(live),bonus=Object.fromEntries(live.mons.map(m=>[m.u,ctx.bonus(m)||0]));
    const panel=await send({t:'blocSummary581',bid:boss,taste,today:day,tastes:[[taste]],attempt:1,
       client640:true,owner:'panel',mons:live.mons,refs846:refs,bonus});
    assert.deepEqual(panel.team,team);assert.equal(panel.rows[0].s.got+panel.rows[0].s.rb,payout);
    for(const patch of [{w:'pension'},{w:'under0'},{link89:true},{u:'f:ally'}]){
     const pool=live.mons.map(m=>team[0]===m.u?{...m,...patch}:m);
     for(const t of B.rivals846(refs,pool))assert(!t.some(m=>m.u===team[0]||m.u==='f:ally'));
    }
  }
  console.log('PASS current, background, inline and busy checks for every reward improvement');
 }finally{F.today=today}
}
verify().catch(e=>{console.error(e);process.exitCode=1});
