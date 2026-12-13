// Synthetic inputs only. No save or network required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('./core.js');require('./calc.js');require('./compute.js');require('./save-worker.js');
const data=Object.fromEntries(['species','ug','taste','evo','bloc','moves'].map(k=>[k,require('./data/'+k+'.json')]));
PCC.validateCombat(data);PCJ.setData(data);
const packed={fmt:2,mz:{dx:1,r:['kanto','johto'],m:[
  ['m1234567',25,45,500,1,0,42,{shiny:true,wk:16}],['b',4,25,1],['c',5,1,0,0,0,0,{id:6,shiny:true,wk:18}],
  {id:133,shiny:true,wk:17}]},dex:{25:[1,12,3,1],6:[0,0,2,1],4:[0,0,0],9:{caught:1,regs:{kanto:1}}},
  pension:{mons:[{mon:{id:9,shiny:true,wk:19}}]},under:{slots:[{mons:[{id:150,shiny:true,wk:51}]}]}};
const strip=s=>({...s,readAt:0});
assert.deepEqual(strip(PCP.lockSnapshot(packed)),strip(PCP.lockSnapshot(PCP.unpack(packed))));
const source={adv:{chapter:1,unlocked:83,badges:[],nodes:[]},team:[],dex:{},
  mons:[643,445,149,376,248,6,9,3,448,130,94,143].map((id,i)=>({uid:'q'+i,id,level:100,rank:4,shiny:true})),
  under:{day:PCP.ugDate(),sent:7,best:258,slots:[],extra:0,used:{},next:['dark']},
  eventTeams:{'under:0':['q0','q4','q3']}};
const snap=PCP.slim(source),roster=PCP.ugRoster(snap),ids=snap.eventTeams['under:0'];
const suggest={b:'dark',team:ids,start:50};
assert.equal(PCP.ugSelection(snap,roster,0,'dark',50,suggest),null);
const pick=PCP.ugSelection(snap,roster,0,'dark',150,suggest);
assert.equal(pick.job.start,150);
assert.notEqual(pick.key,PCP.ugSelection(snap,roster,0,'dark',25,suggest).key);
assert.equal(PCP.ugSelection(snap,roster,0,'ancient',150,suggest),null);
assert.equal(PCP.ugSelection(snap,roster,0,'dark',151,suggest),null);
const changed=structuredClone(snap);changed.eventTeams['under:0'].reverse();
assert(PCP.ugSelection(changed,PCP.ugRoster(changed),0,'dark',50,suggest));
const samples=[],team=ids.map(id=>roster.byUid.get(id)),meta={};
const mean=PCC.ugDepth('dark',team,PCC.shinyCtx(snap),150,128,7,samples,meta);
const actual=PCJ.run(pick.job,snap,'test');
samples.sort((a,b)=>a-b);
assert.equal(actual.d,mean);assert.equal(actual.seconds,meta.seconds);
assert.deepEqual(actual.range,[samples[12]+1,samples[115]+1]);
assert.equal(PCP.slim({under:{slots:[{from:150,res:{floors:257}}]}}).under.slots[0].trip.reach,258);
// Compare every threshold boundary with a direct search in learn order.
// Expose internal functions only inside this isolated test context.
function checkFinishingMoves(){
  const ctx=vm.createContext({atob,PCP});
  const code=fs.readFileSync(__dirname+'/calc.js','utf8').replace('G.PCC=C;',
    'G.PCC=C;G.test={ugFinisher,ugEncounter,ugCompilePair,ugCompileAlly,engLearnOf,clampEff,ENG_MH};');
  vm.runInContext(code,ctx);
  ctx.PCC.setData(data);
  const {ugFinisher,ugEncounter,ugCompilePair,ugCompileAlly,engLearnOf,clampEff,ENG_MH}=ctx.test;
  let checks=0;
  for(const biome of Object.values(data.ug.biomes))for(let i=0;i<28;i++){
   const m={i:[643,149,445,448,3,6,376,9,130][i%9],r:i%6,l:i%2?100:63,s:1};
   const ally=ugCompileAlly(m,{bonus:()=>.16}),foeId=biome.wild[(i*7)%biome.wild.length];
   if(foeId===132)continue;
   const foe=ugEncounter([ally],foeId,i%3?100:51,1.15**(i%6)*(i%4?1:2)).foe,pair=ugCompilePair(ally,foe);
   for(const [side,factor]of [[pair.a,1],[pair.f,.9]])for(let status=0;status<9;status++){
    const {att,def}=side,opts=[];
    for(const [lv,mv]of engLearnOf(att.id,att.lv,null)){
     if(lv>att.lv||mv[5]||!mv[3])continue;
     const eff=clampEff(mv[1],def.ty);if(!eff)continue;
     const phys=mv[2]==='phys',atk=phys?att.st.atk:att.st.spa,df=phys?def.st.def:def.st.spd;
     const a=atk*(Math.floor(status/3)===(phys?1:2)?.75:1),d=df*(status%3===(phys?1:2)?.75:1);
     const pow=ENG_MH[mv[0]]==='2-5'?2*Math.round(mv[3]/3.1):mv[3];
     const min=Math.max(1,Math.round(factor*Math.max(1,Math.floor(((2*att.lv/5+2)*pow*a/d/50+2)*(att.ty.includes(mv[1])?1.5:1)*eff*1.06**(att.lv-def.lv)*.85))));
     opts.push({mv,min});
    }
    for(const hp of new Set([1,def.maxHp,...opts.flatMap(row=>[row.min,row.min+1])])){if(hp>def.maxHp)continue;
     let best=null;
     for(const {mv,min} of opts)if(min>=hp&&(!best||mv[4]>best[4]||(mv[4]===best[4]&&mv[3]>best[3])))best=mv;
     assert.equal(ugFinisher(side,status,hp,factor)?.info.key,best?.[0]);checks++;
    }
   }
  }
  console.log('PASS full move enumeration vs pruned',checks);
  assert(checks>40000);
}
checkFinishingMoves();
{
  // Compare extended runs to fresh calculations, including every floor
  // and the accumulated time. A different seed or lineup must not reuse it.
  const fresh=vm.createContext({PCP,atob});
  vm.runInContext(fs.readFileSync(__dirname+'/calc.js','utf8'),fresh);
  fresh.PCC.setData(data);
  const run=(calc,n,seed)=>{
    const floors=[],meta={};
    const value=calc.ugDepth('dark',team,calc.shinyCtx(snap),150,n,seed,floors,meta);
    return {value,floors,meta};
  };
  run(PCC,24,100);
  assert.deepEqual(run(PCC,128,100),run(fresh.PCC,128,100));
  assert.deepEqual(run(PCC,60,100),run(fresh.PCC,60,100));
  assert.deepEqual(run(PCC,160,101),run(fresh.PCC,160,101));
  const state={...snap,seed:{id:'test',since:1}};
  const trip={bay:0,from:150,theme:'dark',start:2100,end:4000,trip:{reach:258},mons:ids};
  const row={owner:PCP.ugOwner(state),team:PCP.ugTeamKey(team),bay:0,b:'dark',from:150,at:2000,range:[200,275],estimate:239};
  assert.equal(PCP.ugPair(row,trip,state,3000).done,false);
  const done=PCP.ugPair(row,trip,state,4000);
  assert(done.done&&done.inside);assert.equal(done.delta,19);
  for(const diff of [{rc:3000},{theme:'crystal'},{mons:ids.slice().reverse()},{from:1},{start:1000},{trip:null}])
    assert.equal(PCP.ugPair(row,{...trip,...diff},state),null);
  assert.equal(PCP.ugPair(row,trip,{...state,seed:{id:'other'}}),null);
}
async function check(){
  let result;
  const run=__pcpCreateSaveProcessor({PCP:{...PCP,unpack(){throw Error('full unpack in power saver')}},PCC,postMessage:m=>result=m});
  const send=async state=>{
    await run({data:{type:'save',lockOnly:true,raw:JSON.stringify(state)}});
    assert.equal(result.type,'result',result.message);return result.snapshot;
  };
  for(const updatedAt of [1,100,2]){
    const state={...packed,updatedAt};
    assert.deepEqual(strip(await send(state)),strip(PCP.lockSnapshot(PCP.unpack(state))));
  }
  const nested={...packed,adv:{updatedAt:1,nodes:[]},updatedAt:9};
  await send(nested);nested.adv.updatedAt=2;await send(nested);
  assert.equal(result.save.adv.updatedAt,2);
  packed.mz.m[0][7].wk=23;
  assert.equal((await send(packed)).mons[0].wk,23);
  // Simulate a lost reply, a changed regional mask and a new shiny with
  // the same number of owned species. No lossy cache key is involved.
  const delta=async(id,lockAck)=>{
    await run({data:{type:'save',lockOnly:true,id,lockAck,raw:JSON.stringify(packed)}});
    assert.equal(result.type,'result',result.message);
    return result;
  };
  const first=await delta(1);
  packed.wildN=45;
  const second=await delta(2,1);
  assert.equal(second.lockRef,1);assert(!second.snapshot.mons);
  assert.deepEqual(strip({...first.snapshot,...second.snapshot}),strip(PCP.lockSnapshot(packed)));
  packed.dex[25][2]=1;
  assert((await delta(3,1)).snapshot.dexHere);
  assert((await delta(4,1)).snapshot.mons);
  assert.equal((await delta(5,4)).lockRef,4);
  packed.mz.m[0][7].wk=99;
  assert.equal((await delta(6,4)).snapshot.mons[0].wk,99);
  const events=[],loaded=[];
  const ctx=vm.createContext({console,setTimeout,clearTimeout,atob,postMessage:m=>events.push(m),
    fetch:async path=>{loaded.push(path);return {ok:true,json:async()=>require('./'+path)}}});
  ctx.self=ctx;ctx.importScripts=(...paths)=>paths.forEach(p=>vm.runInContext(fs.readFileSync(__dirname+'/'+p,'utf8'),ctx));
  ctx.importScripts('worker.js');
  await ctx.onmessage({data:{t:'run',id:1,gen:1,base:'data/',snap,ver:'test',jobs:[{tag:'ugday',job:{k:'ugday',routeOnly:true}}]}});
  const day=events.find(e=>e.t==='done')?.res;
  assert(day?.route,day?.err||events.at(-1)?.err);assert(roster.matches({tag:'ugday',res:day},'ugday'));
  assert.equal(day.train,undefined);assert.equal(day.route.length,1);
  assert(!loaded.some(x=>/boss|story|farm|ug-ult/.test(x)));
  const row=day.route[0],forecast=PCJ.run({...pick.job,uids:row.team,start:row.start},snap,'test');
  assert.equal(row.floor,forecast.d);assert.equal(row.seconds,forecast.seconds);
  assert.deepEqual(Array.from(row.range),forecast.range);
  console.log('PASS packed lock, selection, worker, independent final forecast and floor bounds');
}
check().catch(e=>{console.error(e);process.exitCode=1});
