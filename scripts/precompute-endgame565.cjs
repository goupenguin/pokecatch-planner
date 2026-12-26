'use strict';
// Offline, deterministic endgame solver (no trainer save).
// Computes globally consistent canonical tastes and optimal open-form endgame teams
// across all 18 Candy Factory types, 16 Pokeblock bosses, 6 Underground biomes, and Raid cores.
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
const openOk=(i,s)=>G.open408({i,s},D.whole403);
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
function solveCandy(type,overrideTaste){
  const entries=D.shortlist403.candy[type];
  const modded=overrideTaste?entries.map(([i,k,s,h])=>{
    const ct=overrideTaste[i];
    return ct?[i,ct[0],s,ct[1]]:[i,k,s,h];
  }):entries;
  const pool=G.collect(modded,D.whole403,F.supports140,false);
  const weights=new Map(entries.map(([id,,s])=>[id,s]));
  pool.sort((a,b)=>(weights.get(b.i)||0)*(b.s?1:.79)-(weights.get(a.i)||0)*(a.s?1:.79));
  const wr=G.candyArena({F,type,day:DAY,shb:()=>.2,maxDex:721});
  const win=wr.search(pool,null,[],true);
  return win?win.team:[];
}
function solveBloc(boss,overrideTaste){
  const entries=D.shortlist403.bloc[boss];
  const modded=overrideTaste?entries.map(([i,k,s,h])=>{
    const ct=overrideTaste[i];
    return ct?[i,ct[0],s,ct[1]]:[i,k,s,h];
  }):entries;
  const byDmg=new Map(entries.map(([i,,s])=>[i,s]));
  const pool=G.collect(modded,D.whole403,m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i],false);
  pool.sort((a,b)=>(byDmg.get(b.i)||0)*(b.s?1.2:1)-(byDmg.get(a.i)||0)*(a.s?1.2:1));
  const wr=G.blocArena({B,day:{day:DAY,boss:+boss,taste:'all'},shb:()=>.2,world:true,samples:6});
  const win=wr.search(pool,null,[],{width:26,rounds:2});
  return win?win.team:[];
}

// Pass 1: gather per-mode ideal votes
const votes=new Map();
const vote=(id,k,w)=>{
  if(!votes.has(id))votes.set(id,{atk:0,spa:0,spe:0});
  const row=votes.get(id);row[k]=(row[k]||0)+w;
};
for(const type of F.TYPES){
  for(const [id,k] of D.shortlist403.candy[type])vote(id,k,0.4);
  for(const m of solveCandy(type,null))vote(m.i,m.plus,3);
}
const bosses=Object.keys(D.bloc.bosses).map(Number).sort((a,b)=>a-b);
for(const boss of bosses){
  for(const [id,k] of D.shortlist403.bloc[boss])vote(id,k,0.3);
  for(const m of solveBloc(boss,null))vote(m.i,m.plus,2);
}

// Underground open-form top team per biome
const ugTeams={};
const biomes=Object.keys(D.guides.underground||{});
for(const b of biomes){
  const candidates=D.guides.underground[b]?.withLegend||[];
  let best=null;
  for(const c of candidates){
    if(c.ids?.length===3&&c.ids.every(id=>openOk(id,1))){best=c.ids;break}
  }
  if(!best&&candidates[0]?.ids)best=candidates[0].ids.filter(id=>openOk(id,1));
  ugTeams[b]=(best||[]).map(id=>[id,1]);
  for(const [id] of ugTeams[b])vote(id,neutralPlus(id),2);
}

// High-tier raid core counts (open forms only)
const raidCount=new Map();
for(const mr of D.guides.megaRaids||[]){
  const t5=mr.elites?.['5'];
  const best=Array.isArray(t5)&&t5.length?t5[t5.length-1]:null;
  for(const id of best?.ids||[]){
    if(!openOk(id,1))continue;
    raidCount.set(id,(raidCount.get(id)||0)+1);
    vote(id,neutralPlus(id),0.5);
  }
}

// Pass 2: lock ONE canonical global taste per species
const tastes={};
for(const [id,v] of votes){
  const np=neutralPlus(id);
  v[np]=(v[np]||0)+1.5;
  const best=Object.entries(v).sort((a,b)=>b[1]-a[1]||(a[0]===np?-1:b[0]===np?1:0))[0][0];
  tastes[id]=[best,minusFor(id,best)];
}

// Pass 3: re-solve all 18 candy + 16 bloc endgame teams under locked canonical tastes
const candyTeams={},blocTeams={};
for(const type of F.TYPES){
  candyTeams[type]=solveCandy(type,tastes).map(m=>[m.i,m.s]);
}
for(const boss of bosses){
  blocTeams[boss]=solveBloc(boss,tastes).map(m=>[m.i,m.s]);
}

// Pass 4: aggregate unique endgame cores sorted by cross-mode value
const map=new Map();
const touch=(id,s)=>{
  const k=id+':'+s;
  if(!map.has(k)){
    const t=tastes[id]||[neutralPlus(id),minusFor(id,neutralPlus(id))];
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

const out={v:1,tastes,candy:candyTeams,bloc:blocTeams,ug:ugTeams,cores};
const file=path.join(root,'data','endgame565.json');
const bytes=JSON.stringify(out)+'\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8')!==bytes)throw Error('endgame565.json out of date');
}else fs.writeFileSync(file,bytes);
console.log('endgame565:',cores.length,'unique cores, tastes:',Object.keys(tastes).length,'bytes:',Buffer.byteLength(bytes));
console.log('Top 20:',cores.slice(0,20).map(x=>(x[1]?'✨':'普')+D.species.sp[x[0]]?.n+'('+x[2]+',C'+x[4].length+'/B'+x[5].length+'/U'+x[6].length+')').join(' | '));
for(const id of [48701,384,717,72001,716,64601,64602,250,383,73821]){
  console.log('Canonical',D.species.sp[id]?.n,'#'+id,'=>',tastes[id]);
}
