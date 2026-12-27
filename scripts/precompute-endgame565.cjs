'use strict';
// Offline, deterministic endgame solver (no trainer save).
// Computes globally consistent canonical tastes and endgame teams in two scopes
// across all 18 Candy Factory types, 16 Pokeblock bosses, 12 Underground biomes, and Raid cores.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../chrome');
const data=k=>JSON.parse(fs.readFileSync(path.join(root,'data',k+'.json'),'utf8'));
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403'])require(path.join(root,f+'.js'));
const {PCC:C,PCB:B,PCF:F,PCGraduate:G}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','guides'])D[n]=data(n);
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);

const DAY='2026-12-26';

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
function solveCandy(type,includeAllMega,tastes){
  const entries=D.shortlist403.candy[type];
  const pool=G.collect(entries,D.whole403,F.supports140,false,tastes,includeAllMega);
  const weights=new Map(entries.map(([id,,s])=>[id,s]));
  pool.sort((a,b)=>(weights.get(b.i)||0)*(b.s?1:.79)-(weights.get(a.i)||0)*(a.s?1:.79));
  const wr=G.candyArena({F,type,day:DAY,shb:()=>.2,maxDex:721});
  const win=wr.search(pool,null,[],true);
  return win?win.team:[];
}
function solveBloc(boss,includeAllMega,tastes){
  const entries=D.shortlist403.bloc[boss];
  const byDmg=new Map(entries.map(([i,,s])=>[i,s]));
  const pool=G.collect(entries,D.whole403,m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i],false,tastes,includeAllMega);
  pool.sort((a,b)=>(byDmg.get(b.i)||0)*(b.s?1.2:1)-(byDmg.get(a.i)||0)*(a.s?1.2:1));
  const wr=G.blocArena({B,day:{day:DAY,boss:+boss,taste:'all'},shb:()=>.2,world:true,samples:6});
  const win=wr.search(pool,null,[],{width:26,rounds:2});
  return win?win.team:[];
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

const speciesIds=Object.keys(D.species.sp).map(Number);
const sh=C.shinyCtx({dexShiny:speciesIds});
const full=speciesIds.map(i=>({i,u:String(i),s:1,l:100,r:5,_o:{taste:1+C.tasteGain(25)}}));
function solveUnderground(b,mons){
  const pool=C.ugPool(b,mons,sh,16),ranked=[];
  const order=(a,b)=>b.depth-a.depth||a.ids[0]-b.ids[0]||a.ids[1]-b.ids[1]||a.ids[2]-b.ids[2];
  for(let i=0;i<pool.length-2;i++)for(let j=i+1;j<pool.length-1;j++)for(let k=j+1;k<pool.length;k++){
    const team=[pool[i],pool[j],pool[k]];
    if(!F.legal(team)||!C.teamLegal(team,C.BOSSRULE.ug))continue;
    ranked.push({team,ids:team.map(m=>m.i).sort((a,b)=>a-b),depth:C.ugDepthFast(b,team,sh,1,16,7)});
  }
  const finalists=ranked.sort(order).slice(0,10);
  for(const entry of finalists){
    entry.depth=C.ugDepth(b,entry.team,sh,1,24,7);
    if(!Number.isFinite(entry.depth))throw Error('Underground engine unavailable: '+b);
  }
  return finalists.sort(order)[0]?.team.map(m=>m.i);
}

// Some old guide entries pair a Mega with its base. Skip the whole illegal
// lineup and take the next complete, legal team in guide order.
function guideTeams(includeAllMega){
  const allowed=i=>G.open408({i,s:1},D.whole403,includeAllMega);
  const ug={},raidCount=new Map();
  const mons=full.filter(m=>allowed(m.i));
  for(const biome of C.ugBiomes()){
    const guide=D.guides.underground[biome];
    const ids=guide?guide.withLegend.find(({ids})=>ids.length===3&&ids.every(allowed)&&
      F.legal(ids.map(i=>({i,s:1}))))?.ids:solveUnderground(biome,mons);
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

function solveTier(includeAllMega,{ug:ugTeams,raidCount}){
  // Pass 3: re-solve all 18 candy + 16 bloc endgame teams under locked canonical tastes
  const candyTeams={},blocTeams={};
  for(const type of F.TYPES){
    candyTeams[type]=solveCandy(type,includeAllMega,tastes).map(m=>[m.i,m.s]);
  }
  for(const boss of bosses){
    blocTeams[boss]=solveBloc(boss,includeAllMega,tastes).map(m=>[m.i,m.s]);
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

  const scoreOf=x=>x.candy.length*2+x.bloc.length*1.5+x.ug.length*2.5+Math.min(x.raid,3)*0.5;
  const cores=[...map.values()]
    .sort((a,b)=>scoreOf(b)-scoreOf(a)||(b.candy.length+b.bloc.length+b.ug.length)-(a.candy.length+a.bloc.length+a.ug.length)||b.s-a.s||a.i-b.i)
    .map(x=>[x.i,x.s,x.plus,x.minus,x.candy,x.bloc,x.ug,x.raid]);

  return {candy:candyTeams,bloc:blocTeams,ug:ugTeams,cores};
}
const out={v:1,tastes,...solveTier(false,openGuides),allMega:solveTier(true,allGuides)};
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
