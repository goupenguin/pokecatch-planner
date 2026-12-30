'use strict';
// Direct advisor entry points, with public game tables and synthetic collections.
// Use separate Node processes for an old and a new package. Count requests for
// simulations as well as durations. A cache hit is not an executed trial.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=path.resolve(process.env.PCP_ROOT689||'chrome');
global.self=global.window=global;
const vm=require('node:vm');
const countTrials=process.argv.includes('--count');
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute','raid417','cf','bloc']){
  const file=path.join(base,f+'.js');
  if(f!=='calc'||!countTrials){require(file);continue}
  const source=fs.readFileSync(file,'utf8');
  const markers=[['ran++;totalTurns+=turn;','bossBattles'],['const r=run(allyU,foeU,na,nf,autoSw,nextRand,elite);','leagueBattles']];
  let instrumented=source;
  for(const [before,key] of markers){
    assert.equal(source.split(before).length,2);
    instrumented=instrumented.replace(before,'globalThis.count689.'+key+'++;'+before);
  }
  vm.runInThisContext(instrumented,{filename:file});
}
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story','boss'].map(k=>[k,require(path.join(base,'data',k+'.json'))]));
PCJ.setData(D);
PCB.set(D.bloc);PCB.setMoves(D.moves);
PCF.set(D.bloc,D.moves,D.species,D.evo);
const C=PCC,day=PCP.ugDate(),limit=+(process.env.PCP_COUNT689||1544),filter=new RegExp(process.env.PCP_MODE689||'.');
const start=[248,473,461,464,471,131,409,142,376,445,130,65,149,143,68,94,59,34,18,3,6,9];
const dex=[...new Set([...start,...Object.keys(D.species.sp).map(Number)])].filter(i=>D.bloc.sp[i]&&D.moves.learn[i]&&D.species.sp[i]);
const mons=[];
for(const s of [0,1])for(const i of dex){
  if(mons.length>=limit)break;
  const j=mons.length;
  mons.push({u:'m'+j,i,l:j<22?100:70+(j*13)%31,r:j<22?5:j%6,s,w:'box',x:j%137,b:[]});
}
const team=mons.slice(0,6).map(m=>m.u);
const snap={seed:{id:'example689',since:11},mons,team,dexCaught:[],dexShiny:[],elite:{},
  story:{chapter:83,unlocked:101,badges:['Forêt']},autoSwitch:true,bossNight:false,
  eventTeams:{'league:kanto':team},ugGoal:'depth',localUnder689:true,
  under:{day,used:{},sent:0,slots:[],next:['dark','crystal','volcanic','ruins'],extra:3,
    regionBlocked:[],best:150,seq:3,seqKnown252:true}};
const loans=[409,142,376,445,130,65,149,143,68,94,59,34].map((i,j)=>({
  u:'lend440-test'+j,i,group:'group'+(j>>1),borrowed:true,r:5,l:100,s:j%2,sb:8,bonus:10,statMult:1.1,quota:3
}));
const gyms=D.story.chapters.filter(c=>c.league&&c.reg==='kanto').flatMap(c=>c.gyms);
let counts;
for(const [obj,name] of [[C,'bossWin'],[C,'storyUnit'],[C,'teamLegal'],[C,'ugDepth'],[C,'ugDepthFast'],[C,'ugFixed252'],[PCB,'todayResult'],[PCF,'run']]){
  const original=obj[name];
  obj[name]=function(...args){
    counts[name]=(counts[name]||0)+1;
    if(name==='bossWin')counts.trials=(counts.trials||0)+args[3];
    return original.apply(this,args);
  };
}
const plan={
  underground:s=>PCJ.run({k:'ugPicker',bay:0,b:'dark',start:1,locked:mons.slice(6,15).map(m=>m.u),
    fixed252:true,offset252:0,lend440:{auto472:true,joint535:true,base:team.slice(0,3),slot:-1,
    rebalance689:mons.slice(6,15).map(m=>m.u),offers:loans}},s,'bench689'),
  league:s=>C.league89(s,gyms,2,'kanto',loans),
  daily:s=>{
    const pair=C.dailyPair(s,179),by=new Map(s.mons.map(m=>[m.u,m]));
    return PCMega417.friends472(s,179,pair.team.map(u=>by.get(u)),loans,{roster:C.raidPool417(s)});
  },
  candy:s=>PCF.best(s.mons,'steel',C.shinyCtx(s).bonus,{today:day,maxDex:721}),
  bloc:s=>PCB.best(71,'atk',PCB.pool(s.mons),C.shinyCtx(s).bonus,{today:day,owner:PCP.ugOwner(s),days:4,cand:14,attempt:1}),
};
for(const [key,bid,elite] of [['boss',145,0],['mega',73831,1],['legend',386,0]]){
  plan[key]=s=>PCJ.run({k:'boss',bid,size:6,rule:elite?C.BOSSRULE.mega:C.BOSSRULE.legend,elite,noUps:1,splitAlt:1},s,'bench689');
  plan[key+'Loans']=s=>{
    C.setTiers(s);
    C.setBattleMode(bid,elite,!!elite);
    const sh=C.shinyCtx(s),rule=elite?C.BOSSRULE.mega:C.BOSSRULE.legend;
    const pace={teams:[],limited:false};
    const pick=C.friends472(bid,C.bossRoster670(s,bid).pool,loans,sh,rule,s.team,0,pace);
    return {pick,top:pace.teams,limited:pace.limited};
  };
}
for(const [name,run] of Object.entries(plan)){
  if(!filter.test(name))continue;
  const results=[];
  for(const phase of ['cold','repeat','tick','change']){
    const s=structuredClone(snap);
    if(phase==='tick'){s.gold=512;s.wildN=10;s.mons[0].x++}
    if(phase==='change'){s.mons[0].r=2;s.mons[0].l=88}
    C.resetUgStats();PCJ.setDeadline(Date.now()+120000);counts={};
    if(countTrials){
      counts.bossBattles=counts.leagueBattles=0;
      global.count689=counts;
    }
    const cpu=process.cpuUsage(),now=performance.now();
    const r=run(s);
    const ms=performance.now()-now,used=process.cpuUsage(cpu);
    assert(r&&!r.err&&!r.error&&!r.invalid,name+' unavailable '+JSON.stringify(r)?.slice(0,150));
    const target=r.team||r.pick?.team||r.borrow440?.team||r.compared514?.after?.floor||r.owned689?.[0]?.team;
    assert(target!=null,name+' incomplete '+JSON.stringify(r).slice(0,220));
    const info={name,phase,n:mons.length,ms:+ms.toFixed(2),cpu:(used.system+used.user)/1000,counts,...(name==='underground'?{stats:{...C.ugStats}}:{}),
      quick:!!r.quick,limited:!!r.limited,trial:r.trial?.n,selected:Array.isArray(target)?target.map(x=>x.u??x):target};
    console.log(JSON.stringify(info));
    results.push({phase,r:structuredClone(r)});
  }
  if(process.env.PCP_OUT689)fs.writeFileSync(path.join(process.env.PCP_OUT689,name+'.json'),JSON.stringify(results));
}