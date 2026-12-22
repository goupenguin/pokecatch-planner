const fs=require('fs'),assert=require('node:assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');require('./tower');
const d=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','guides'].map(n=>[n,require('./data/'+n+'.json')]));
PCJ.setData(d);PCC.setTiers(null);
const ids=[...new Set([...d.boss.bosses,...PCJ.bossJobs(d.guides).map(x=>x.bid)])].sort((a,b)=>a-b);
const cases99=ids.map(bid=>({bid,elite:PCC.setBattleMode(bid,5,true)}));
const species=d.species.sp,types=i=>d.bloc.sp[i][1],stats=i=>d.bloc.sp[i][0],all=Object.keys(species).map(Number),sh={bonus:()=>.14};
const member=i=>({i,u:String(i),l:100,s:true,r:5,b:[]});
const pool=all.filter(i=>stats(i).reduce((a,b)=>a+b,0)>=490);
const dex=PCP.skills98,choices=i=>dex.rows[i][2].map(j=>dex.dict[j][0]);
const strength=(i,bid)=>{
 const eff=(a,b)=>Math.max(...types(a).map(t=>types(b).reduce((v,u)=>v*(d.bloc.tc[t]?.[u]??1),1)));
 const [hp,a,b,c,e]=stats(i);return Math.max(a,c)*Math.sqrt(hp*(b+e))*eff(i,bid)/Math.sqrt(.5+eff(bid,i));
};
const teamFor=(bid,lead)=>{
 const t=lead?[member(lead)]:[];
 for(const i of [...pool].sort((a,b)=>strength(b,bid)-strength(a,bid))){
  if(i!==lead&&PCC.canAdd(t,member(i),PCC.BOSSRULE.elite))t.push(member(i));
  if(t.length===6)break;
 }
 assert.equal(t.length,6);return t;
};
const teams=new Map(ids.map(bid=>[bid,teamFor(bid)]));
let samples=0;
function evalTeam(bid,t,n,trialSeed){
 const r=PCC.bossWin(bid,t,sh,n,{trialSeed});
 assert.equal(r.trial?.n,n,bid);samples+=n;
 return [r.win,r.trial.meanTurns,r.dealt];
}
const enabled=new Set(all.filter(i=>choices(i).length));
function apply(t){return t.map(m=>({...m,b:enabled.has(m.i)?choices(m.i):[]}))}
const league=cases99.filter(r=>r.elite).map(x=>x.bid);
if(process.argv[2]==='train'){
 for(const i of [...enabled]){
  const foes=league.slice().sort((a,b)=>strength(i,b)-strength(i,a)).slice(0,4);
  let delta=0;
  for(const bid of foes){
   const t=teamFor(bid,i),a=evalTeam(bid,t,96,20261215+bid),b=evalTeam(bid,[{...t[0],b:choices(i)},...t.slice(1)],96,20261215+bid);
   delta+=b[0]-a[0]+.15*(b[2]-a[2]);
  }
  if(delta<-.04)enabled.delete(i);
 }
 console.log(JSON.stringify({enabled:[...enabled],samples}));process.exit();
}
const trained=JSON.parse(fs.readFileSync(__dirname+'/skills99.json'));
for(const i of enabled)if(!trained.enabled.includes(i))enabled.delete(i);
if(process.argv[2]==='tower'){
 const t=process.argv.slice(3).map(Number).map(member);
 const results=[];
 for(const seed of Array.from({length:16},(_,j)=>31+j)){
   const run=mons=>PCT.run({mons,lastTick:Date.parse('2026-12-15T04:00Z')},'2026-12-14',seed).floor;
   results.push([run(t),run(apply(t))]);
 }
 console.log(JSON.stringify({team:t.map(m=>m.i),results}));process.exit();
}
const out=[];
for(const {bid,elite} of cases99){
 const t=bid===73821?[644,74601,71,465,598,470].map(member):teams.get(bid);
 const a=evalTeam(bid,t,512,780323+bid),b=evalTeam(bid,apply(t),512,780323+bid);
 out.push({bid,elite,team:t.map(x=>x.i),a,b});
}
console.log(JSON.stringify({samples,out}));
