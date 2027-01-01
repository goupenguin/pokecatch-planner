'use strict';
// Offline, deterministic endgame solver (no trainer save).
// Computes globally consistent canonical tastes and endgame teams in two scopes
// across all 18 Candy Factory types, 16 Pokeblock bosses, 12 Underground biomes, and Raid cores.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../chrome');
const data=k=>JSON.parse(fs.readFileSync(path.join(root,'data',k+'.json'),'utf8'));
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
function undergroundWorkers(tastes){
  return Promise.all([false,true].map(all=>new Promise((resolve,reject)=>{
    new Worker(__filename,{workerData:{all,tastes}}).once('message',resolve).once('error',reject);
  })));
}

// The timed underground suites exercise both of the same production workers.
// The separate Mega/endgame suite still verifies the entire file, including
// all 14-day factory searches and multi-day native comparisons.
if(isMainThread&&process.argv.includes('--ug')){
  if(!process.argv.includes('--check'))throw Error('--ug is only supported with --check');
  const published=data('endgame565');
  undergroundWorkers(published.tastes).then(results=>{
    const keys=['ug','ugFloors','ugWaves','ugBench','ugTrips','ugTripKey','ugSamples'];
    for(const [index,result] of results.entries()){
      const tier=index?published.allMega:published;
      if(JSON.stringify(Object.keys(result))!==JSON.stringify(keys))throw Error('unexpected underground tables');
      for(const key of keys)if(JSON.stringify(tier[key])!==JSON.stringify(result[key]))
        throw Error('endgame565.json out of date: '+(index?'allMega.':'')+key);
    }
    console.log('endgame565: both underground scopes match including trips, waves and bench');
  });
  return;
}

global.self=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403'])require(path.join(root,f+'.js'));
const {PCC:C,PCB:B,PCF:F,PCGraduate:G}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','guides'])D[n]=data(n);
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

const current846={client640:true,client641:true};
const DAY='2026-12-26';
const CANDY_DAYS678=['2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20','2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29'];
const minusFor=(id,plus)=>{
  if(plus==='atk')return 'spa';
  if(plus==='spa')return 'atk';
  const st=D.bloc.sp[id]?.[0];
  return st&&st[1]>=st[3]?'spa':'atk';
};
function neutralPlus(id){
  const row=D.moves.learn[id],form=D.bloc.sp[id];
  if(!row||!form)return 'atk';
  const [base,types]=form;
  let best=null,score=-1;
  for(let j=0;j<row.length;j+=2){
    if(row[j]>100)continue;
    const mv=D.moves.mv[row[j+1]];
    if(!mv||mv[3]<=0||mv[5])continue;
    const v=mv[3]*mv[4]/100*(types.includes(mv[1])?1.5:1)*base[mv[2]==='phys'?1:3];
    if(v>score){score=v;best=mv}
  }
  return best?(best[2]==='phys'?'atk':'spa'):(base[1]>=base[3]?'atk':'spa');
}
function solveCandy(type,includeAllMega,tastes,nativePolish=false){
  const entries=D.shortlist403.candy[type];
  const pool=G.collect(entries,D.whole403,F.supports140,false,tastes,includeAllMega,tastes?current846:undefined);
  const weights=new Map(entries.map(([id,,s])=>[id,s]));
  pool.sort((a,b)=>(weights.get(b.i)||0)*(b.s?1:.79)-(weights.get(a.i)||0)*(a.s?1:.79));
  // Bring dual-type, super-effective attack-type specialists & wallbreakers into the search window.
  const shb=()=>.2;
  const specs=F.specialists678(pool,type,shb,721,DAY,new Set(pool.slice(0,6).map(m=>m.u)),6);
  const enriched=[...pool.slice(0,14),...specs.filter(m=>!pool.slice(0,14).includes(m)),...pool.slice(14)];
  const arenas=CANDY_DAYS678.map(day=>G.candyArena({F,type,day,shb,maxDex:721}));
  const evalFast=team=>{
    if(!team||team.length!==6||!F.legal(team))return null;
    let reward=0,score=0;
    for(const a of arenas){
      const r=a.evaluate(team);if(!r)return null;
      reward+=r.reward;score+=r.score;
    }
    return {team,reward:reward/arenas.length,score:score/arenas.length};
  };
  const win0=arenas[10].search(enriched,null,[],true);
  if(!win0)return [];
  let best=evalFast(win0.team);
  const wb=F.wallbreakers679(pool.slice(0,36),best.team,DAY,type,shb,721,null,4)?.breakers||[];
  const widePool=[...new Set([...enriched.slice(0,22),...wb])];
  const betterFast=(r,b)=>r&&(r.reward>b.reward+1e-6||(Math.abs(r.reward-b.reward)<=1e-6&&r.score>b.score+1e-6));
  for(let pass=0;pass<3;pass++){
    let imp=false;
    for(let i=0;i<6;i++)for(const m of widePool){
      if(best.team.includes(m))continue;
      const t=best.team.slice();t[i]=m;
      const r=evalFast(t);
      if(betterFast(r,best)){best=r;imp=true}
    }
    if(!imp)break;
  }
  // 2-swap local search across top 10 reserves into non-lead / pair slots to escape 1-swap local optima.
  const pairCands=widePool.filter(m=>!best.team.includes(m)).slice(0,10);
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    for(let aIdx=0;aIdx<pairCands.length;aIdx++)for(let bIdx=aIdx+1;bIdx<pairCands.length;bIdx++){
      const t=best.team.slice();t[i]=pairCands[aIdx];t[j]=pairCands[bIdx];
      const r=evalFast(t);
      if(betterFast(r,best))best=r;
    }
  }
  // Lead position optimization in fast 14-day model.
  for(let j=1;j<6;j++){
    const t=best.team.slice();[t[0],t[j]]=[t[j],t[0]];
    const r=evalFast(t);
    if(betterFast(r,best))best=r;
  }
  return nativePolish?{pool:enriched,best,evalFast}:best.team;
}
function solveBloc(boss,includeAllMega,tastes,refine=false){
  const entries=D.shortlist403.bloc[boss];
  const byDmg=new Map(entries.map(([i,,s])=>[i,s]));
  const pool=G.collect(entries,D.whole403,m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i],false,tastes,includeAllMega,tastes?current846:undefined);
  pool.sort((a,b)=>(byDmg.get(b.i)||0)*(b.s?1.2:1)-(byDmg.get(a.i)||0)*(a.s?1.2:1));
  const wr=G.blocArena({B,day:{day:DAY,boss:+boss,taste:'all'},shb:()=>.2,world:true,samples:6});
  const win=wr.search(pool,null,[],{width:26,rounds:2});
  return refine?{pool,win,wr}:win?win.team:[];
}

// Each worker owns one scope's caches while the parent solves candy/bloc.
function underground({all,tastes}){
  // This is a separate worker. It does not inherit the parent's selected rules.
  useCurrent();
  const ids=Object.keys(D.species.sp).map(Number),biomes=C.ugBiomes();
  // Apply the exact boost AND penalty shown by the trainer. A blanket
  // multiplier used to boost both attacks on forms without a legacy row.
  function graduate(i,s){
    const plus=tastes[i]?.[0]||neutralPlus(i),h=tastes[i]?.[1]||minusFor(i,plus);
    return {i,s,u:i+':'+s,l:100,r:5,w:'box',taste:{h,up:{[plus]:25}}};
  }
  const mons=ids.flatMap(i=>[1,0].map(s=>graduate(i,s)))
    .filter(m=>G.open408(m,D.whole403,all,current846));
  const faces=mons.filter(m=>m.s&&PCP.isGod736(m.i));
  const god736={faces,count:faces.length,bonus:PCP.godBonus736(faces.length),mastered:faces.map(m=>m.i)};
  const sh=C.shinyCtx({...current846,dexShiny:ids,god736});
  // Keep the all-shiny target obtainable without a second copy of a
  // legendary. In particular all same-colour Arceus share one departure.
  // Today's mixed teams and the bench still distinguish both colours.
  const slot=m=>{
    const sp=D.species.sp[m.i];
    return sp.L?(sp.b||m.i)+':'+m.s:m.u;
  };
  function distinct(pool,excluded){
    const used=new Set(excluded),out=[];
    for(const m of pool){
      const k=slot(m);
      if(!used.has(k)){out.push(m);used.add(k)}
    }
    return out;
  }
  const pair=m=>[m.i,m.s],legal=t=>F.legal(t)&&C.teamLegal(t,C.BOSSRULE.ug);
  // Transfers repeatedly revisit the same ordered trio. The two budgets
  // and scopes must never share results, even for an identical roster.
  function depths(run,n){
    const scores=new Map();
    return (b,t)=>{
      const k=b+'|'+t[0].u+'|'+t[1].u+'|'+t[2].u;
      if(!scores.has(k))scores.set(k,run(b,t,sh,1,n,7));
      return scores.get(k);
    };
  }
  const ugSamples=64;
  const fast=depths(C.ugDepthFast,16),exact=depths(C.ugDepth,ugSamples);
  const ranked={},full={},open={},teams={},used=new Set();
  function candidates(b,excluded,pool=ranked[b]){
    const p=distinct(pool,excluded).slice(0,16),rows=[];
    for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)for(let k=j+1;k<p.length;k++){
      const t=[p[i],p[j],p[k]];
      if(legal(t))rows.push({t,v:fast(b,t)});
    }
    return rows.sort((a,b)=>b.v-a.v);
  }
  for(const b of biomes){
    // Full ranking avoids the diversity quotas of small pools.
    full[b]=C.ugPool(b,mons,sh,mons.length);
    ranked[b]=full[b].filter(m=>m.s);
    if(all)ranked[b]=ranked[b].filter(m=>G.open408(m,D.whole403,false,current846));
    open[b]=ranked[b];
    teams[b]=candidates(b,used)[0].t;
    for(const m of teams[b])used.add(slot(m));
  }
  // Strict ascent on total depth. Try unused individuals, all pairwise
  // transfers and whole-team swaps. Never reserve a species or family.
  let changed;
  do{
    changed=false;
    for(const [index,b] of biomes.entries()){
      let best=teams[b],score=fast(b,best);
      for(const m of distinct(ranked[b],used).slice(0,16)){
        for(let j=0;j<3;j++){
          const t=teams[b].with(j,m);
          if(!legal(t))continue;
          const v=fast(b,t);
          if(v>score){best=t;score=v}
        }
      }
      if(best!==teams[b]){
        for(const m of teams[b])used.delete(slot(m));
        for(const m of best)used.add(slot(m));
        teams[b]=best;changed=true;
      }
      for(const c of biomes.slice(index+1)){
        const x=teams[b],y=teams[c];
        let total=fast(b,x)+fast(c,y);
        function swap(t,u){
          if(!legal(t)||!legal(u))return;
          const v=fast(b,t)+fast(c,u);
          if(v>total){teams[b]=t;teams[c]=u;total=v;changed=true}
        }
        swap(y,x);
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)swap(x.with(i,y[j]),y.with(j,x[i]));
      }
    }
  }while(changed);
  // Start both scopes at the same verified solution. Opening the remaining
  // Megas can then only improve the total, even if the greedy seed was worse.
  for(const expand of all?[false,true]:[false]){
    if(expand)for(const b of biomes)ranked[b]=full[b].filter(m=>m.s);
    // Re-rank the closest exchanges with the combat engine. Rebuild the
    // shortlist after each round and accept only strict gains in the total.
    do{
      changed=false;
      const proposals=[];
      for(const [index,b] of biomes.entries()){
        const x=teams[b],swaps=[],subs=[];
        const base=fast(b,x);
        for(const m of distinct(ranked[b],used).slice(0,16)){
          for(let i=0;i<3;i++){
            const t=x.with(i,m);
            if(legal(t))subs.push({b,x,t,delta:fast(b,t)-base});
          }
        }
        for(const c of biomes.slice(index+1)){
          const y=teams[c],total=base+fast(c,y);
          function offer(t,u){
            if(legal(t)&&legal(u))swaps.push({b,x,t,c,y,u,delta:fast(b,t)+fast(c,u)-total});
          }
          offer(y,x);
          for(let i=0;i<3;i++)for(let j=0;j<3;j++)offer(x.with(i,y[j]),y.with(j,x[i]));
        }
        for(const list of [subs,swaps])proposals.push(...list.sort((a,b)=>b.delta-a.delta).slice(0,2));
      }
      for(const p of proposals){
        p.gain=exact(p.b,p.t)-exact(p.b,p.x)+(p.c?exact(p.c,p.u)-exact(p.c,p.y):0);
      }
      for(const {b,x,t,c,y,u,gain} of proposals.sort((a,b)=>b.gain-a.gain)){
        if(gain<=0||teams[b]!==x||(c?teams[c]!==y:t.some(m=>!x.includes(m)&&used.has(slot(m)))))continue;
        if(c)teams[c]=u;
        else{
          for(const m of x)used.delete(slot(m));
          for(const m of t)used.add(slot(m));
        }
        teams[b]=t;changed=true;
      }
    }while(changed);
  }
  const ug={},ugFloors={},ugWaves={},ugBench={};
  for(const b of biomes){
    const lead=teams[b],blocked=new Set(lead.map(slot));
    const wave=t=>({team:t.map(pair),floor:Math.round(exact(b,t)*10)/10});
    const waves=ugWaves[b]=[wave(lead)];
    ug[b]=waves[0].team;ugFloors[b]=waves[0].floor;
    ugBench[b]=distinct(full[b],blocked).slice(0,15).map(pair);
    // Keep every verified trio in contention. A third-trip search can
    // uncover a better second trip by removing an overrepresented lead.
    const verified=new Map(),byId=new Map(mons.filter(m=>m.s).map(m=>[m.i,m]));
    function bestTrip(excluded){
      const available=t=>t.every(m=>m&&!excluded.has(slot(m)))&&new Set(t.map(slot)).size===3;
      const options=candidates(b,excluded).slice(0,12).map(row=>row.t);
      if(all)options.push(...candidates(b,excluded,open[b]).slice(0,12).map(row=>row.t));
      for(const {ids} of D.guides.underground[b].withLegend)options.push(ids.map(i=>byId.get(i)));
      for(const t of options){
        if(!available(t)||!legal(t))continue;
        const key=t.map(m=>m.u).sort().join(',');
        if(!verified.has(key))verified.set(key,{t,floor:exact(b,t)});
      }
      return [...verified.values()].filter(row=>available(row.t)).sort((a,b)=>b.floor-a.floor)[0];
    }
    let second=bestTrip(blocked),third;
    for(;;){
      third=bestTrip(new Set([...lead,...second.t].map(slot)));
      if(third.floor<=second.floor)break;
      second=third;
    }
    waves.push(wave(second.t),wave(third.t));
  }
  // Keep the full integer sums. Rounding per trip first can flip close assignments.
  // The app can match up to ten themes without starting a combat simulation.
  const ugTrips=Object.fromEntries(biomes.map(b=>[b,biomes.map(k=>Math.round(ugSamples*exact(b,teams[k])))]));
  return {ug,ugFloors,ugWaves,ugBench,ugTrips,ugTripKey:JSON.stringify(ug),ugSamples};
}
const search846=require('./team-search846.cjs');
function useCurrent(){
  F.useClient736(current846);B.useClient736(current846);C.setTiers(null,undefined,current846);
}
if(!isMainThread&&workerData?.jobs){
  useCurrent();
  const solve=search846.candySolver(D);
  const rows={};
  for(const type of workerData.jobs){
    const res=solve(type,solveCandy,workerData.tastes);
    rows[type]=res.result;
    console.log('candy',type,res.screened,'screened,',res.finalists,'finalists');
  }
  parentPort.postMessage(rows);
  return;
}
if(!isMainThread){
  parentPort.postMessage(underground(workerData));
  return;
}

// Pass 1: split the original per-mode vote weights equally across both scopes.
const votes=new Map();
const vote=(id,k,w)=>{
  if(!votes.has(id))votes.set(id,{atk:0,spa:0,spe:0});
  const row=votes.get(id);row[k]=(row[k]||0)+w;
};
for(const type of F.TYPES){
  for(const [id,k] of D.shortlist403.candy[type])vote(id,k,0.4);
  for(const all of [false,true])for(const m of solveCandy(type,all))vote(m.i,m.plus,1.5);
}
const bosses=Object.keys(D.bloc.bosses).map(Number).sort((a,b)=>a-b);
for(const boss of bosses){
  for(const [id,k] of D.shortlist403.bloc[boss])vote(id,k,0.3);
  for(const all of [false,true])for(const m of solveBloc(boss,all))vote(m.i,m.plus,1);
}

function guideTeams(includeAllMega){
  const allowed=i=>G.open408({i,s:1},D.whole403,includeAllMega);
  const ug={},raidCount=new Map();
  for(const biome of C.ugBiomes()){
    const guide=D.guides.underground[biome];
    const ids=guide.withLegend.find(({ids})=>ids.length===3&&ids.every(allowed)&&
      F.legal(ids.map(i=>({i,s:1}))))?.ids;
    if(!ids||!C.teamLegal(ids.map(i=>({i,s:1,u:String(i)})),C.BOSSRULE.ug))throw Error('No legal underground team: '+biome);
    ug[biome]=ids.map(id=>[id,1]);
    for(const id of ids)vote(id,neutralPlus(id),1);
  }
  for(const mr of D.guides.megaRaids||[]){
    for(const id of mr.elites?.['5']?.at(-1)?.ids||[]){
      if(!allowed(id))continue;
      raidCount.set(id,(raidCount.get(id)||0)+1);
      vote(id,neutralPlus(id),0.25);
    }
  }
  return {ug,raidCount};
}
const openGuides=guideTeams(false),allGuides=guideTeams(true);

// Pass 2: lock ONE canonical global taste per species
const tastes={};
for(const [id,v] of votes){
  const np=neutralPlus(id);
  v[np]=(v[np]||0)+1.5;
  const best=Object.entries(v).sort((a,b)=>b[1]-a[1]||(a[0]===np?-1:b[0]===np?1:0))[0][0];
  tastes[id]=[best,minusFor(id,best)];
}

// Lock the established cross-mode taste votes first, then replay the real
// battles under current client rules. Share a bounded set of offline workers.
const pending=undergroundWorkers(tastes);
useCurrent();
const modes=[false,true].map(()=>({candyTeams:{},blocTeams:{},proof:{candy:{},bloc:{}}}));
const count=Math.max(1,Math.min(4,require('node:os').availableParallelism()-1));
const candyPending=Promise.all(Array.from({length:count},(_,i)=>new Promise((resolve,reject)=>{
  const jobs=F.TYPES.filter((_,j)=>j%count===i);
  new Worker(__filename,{workerData:{jobs,tastes}}).once('message',resolve).once('error',reject);
})));
for(const boss of bosses){
  const {result}=search846.blocSolver(D,boss,solveBloc,tastes);
  for(const [i,row] of result.entries()){
    modes[i].blocTeams[boss]=row.team;
    modes[i].proof.bloc[boss]=row.proof;
  }
}

function solveTier(includeAllMega,{ug:guide,raidCount},{candyTeams,blocTeams,proof},underground){
  const {ug:ugTeams,ugWaves,ugBench}=underground;
  for(const b of Object.keys(ugTeams)){
    for(const [i] of [...ugWaves[b].flatMap(w=>w.team),...ugBench[b]]){
      const plus=neutralPlus(i);
      tastes[i]??=[plus,minusFor(i,plus)];
    }
  }
  // Pass 4: aggregate unique endgame cores sorted by cross-mode value
  const map=new Map();
  const touch=(id,s)=>{
    const k=id+':'+s;
    if(!map.has(k)){
      const t=tastes[id];
      map.set(k,{i:id,s,plus:t[0],minus:t[1],candy:[],bloc:[],ug:[],raid:s?raidCount.get(id)||0:0});
    }
    return map.get(k);
  };
  for(const [type,team] of Object.entries(candyTeams))for(const [id,s] of team)touch(id,s).candy.push(type);
  for(const [boss,team] of Object.entries(blocTeams))for(const [id,s] of team)touch(id,s).bloc.push(+boss);
  for(const [b,team] of Object.entries(ugTeams))for(const [id,s] of team)touch(id,s).ug.push(b);

  // Retain exclusive raid Mega substitutes in the all-Mega training list
  // when they can replace the lead team's Mega at >=99% of its depth.
  // Compare against the independent guide, not the shared daily roster.
  if(includeAllMega)for(const [b,team] of Object.entries(guide)){
    const rows=D.guides.underground[b].withLegend;
    for(const row of rows){
      if(row.floor<rows[0].floor*.99)break;
      const diff=row.ids.filter(i=>!team.some(([id])=>id===i));
      if(diff.length!==1||G.open408({i:diff[0],s:1},D.whole403,false))continue;
      if(!G.open408({i:diff[0],s:1},D.whole403,true)||!tastes[diff[0]])continue;
      if(!map.has(diff[0]+':1'))touch(diff[0],1).ug.push(b);
    }
  }

  const scoreOf=x=>x.candy.length*2+x.bloc.length*1.5+x.ug.length*2.5+Math.min(x.raid,3)*0.5;
  const cores=[...map.values()]
    .sort((a,b)=>scoreOf(b)-scoreOf(a)||(b.candy.length+b.bloc.length+b.ug.length)-(a.candy.length+a.bloc.length+a.ug.length)||b.s-a.s||a.i-b.i)
    .map(x=>[x.i,x.s,x.plus,x.minus,x.candy,x.bloc,x.ug,x.raid]);

  return {candy:candyTeams,bloc:blocTeams,...underground,cores,proof846:proof};
}
Promise.all([pending,candyPending]).then(([[open,all],shards])=>{
  const resolved=Object.assign({},...shards);
  for(const type of F.TYPES)for(const [i,row] of resolved[type].entries()){
    modes[i].candyTeams[type]=row.team;
    modes[i].proof.candy[type]=row.proof;
  }
  const out={v:1,samples846:{candy:search846.confirmation.length*32,bloc:6*256},tastes,...solveTier(false,openGuides,modes[0],open),allMega:solveTier(true,allGuides,modes[1],all)};
  const {cores}=out;
  const file=path.join(root,'data','endgame565.json');
  const bytes=JSON.stringify(out)+'\n';
  if(process.argv.includes('--check')){
    if(fs.readFileSync(file,'utf8')!==bytes)throw Error('endgame565.json out of date');
  }else fs.writeFileSync(file,bytes);
  console.log('endgame565:',cores.length,'open cores,',out.allMega.cores.length,'allMega cores, tastes:',Object.keys(tastes).length,'bytes:',Buffer.byteLength(bytes));
  console.log('Top 20:',cores.slice(0,20).map(x=>(x[1]?'✨':'普')+D.species.sp[x[0]]?.n+'('+x[2]+',C'+x[4].length+'/B'+x[5].length+'/U'+x[6].length+')').join(' | '));
  for(const id of [48701,384,717,72001,716,64601,64602,250,383,73821]){
    console.log('Canonical',D.species.sp[id]?.n,'#'+id,'=>',tastes[id]);
  }
});
