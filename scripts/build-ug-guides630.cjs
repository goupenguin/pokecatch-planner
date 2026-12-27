'use strict';
// Offline only. Shortlist each scope separately so unavailable Megas cannot
// displace the best available trio. Compare all finalists from floor one.
const fs=require('node:fs'),path=require('node:path');
global.self=global;
for(const name of ['core','calc','bloc','cf','graduation403'])require('../chrome/'+name+'.js');
const {PCC:C,PCF:F,PCGraduate:G}=global,D={};
for(const k of ['species','bloc','evo','moves','live','taste','xp','whole403','boss','ug','guides'])D[k]=require('../chrome/data/'+k+'.json');
C.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);
const ids=Object.keys(D.species.sp).map(Number),sh=C.shinyCtx({dexShiny:ids});
const taste=1+C.tasteGain(25);
const mons=ids.map(i=>({i,u:String(i),s:1,l:100,r:5,_o:{taste,cm:1/taste}}));
const zh={lush:'繁茂',industrial:'工业',frozen:'冰封',ossuary:'骸骨',hideout:'巢穴',meteor:'陨石'};
const order=(a,b)=>b.floor-a.floor||a.ids[0]-b.ids[0]||a.ids[1]-b.ids[1]||a.ids[2]-b.ids[2];
const open=m=>G.open408(m,D.whole403,false);
function solve(b){
  const verified=new Map();
  function finalists(eligible,allMega=false){
    const pool=C.ugPool(b,eligible,sh,18),ranked=[];
    if(allMega)for(const m of eligible)if(!open(m)&&!pool.includes(m))pool.push(m);
    for(let i=0;i<pool.length-2;i++)for(let j=i+1;j<pool.length-1;j++)for(let k=j+1;k<pool.length;k++){
      const team=[pool[i],pool[j],pool[k]];
      if(!F.legal(team)||!C.teamLegal(team,C.BOSSRULE.ug))continue;
      ranked.push({team,ids:team.map(m=>m.i),floor:C.ugDepthFast(b,team,sh,1,16,7)});
    }
    const shortlist=ranked.sort(order).slice(0,20);
    if(allMega)shortlist.push(...ranked.filter(row=>row.team.some(m=>!open(m))).slice(0,5));
    for(const {team,ids} of shortlist){
      const key=ids.slice().sort((a,b)=>a-b).join(',');
      if(verified.has(key))continue;
      const floor=C.ugDepth(b,team,sh,1,64,7);
      if(!Number.isFinite(floor)||floor<=0)throw Error('Invalid depth '+b+' '+key);
      verified.set(key,{ids,floor,from:1});
    }
  }
  const available=mons.filter(open);
  finalists(available);
  finalists(mons.filter(m=>G.open408(m,D.whole403,true)),true);
  finalists(available.filter(m=>!D.species.sp[m.i].L));
  const rows=[...verified.values()].sort(order);
  const allowed=row=>row.ids.every(i=>open({i,s:1}));
  const withLegend=rows.slice(0,10);
  if(!withLegend.some(allowed))withLegend[9]=rows.find(allowed);
  if(withLegend.every(allowed))withLegend[9]=rows.find(row=>!allowed(row));
  const noLegend=rows.filter(row=>allowed(row)&&row.ids.every(i=>!D.species.sp[i].L)).slice(0,6);
  if(!withLegend[9]||noLegend.length!==6)throw Error('Incomplete guide '+b);
  return {zh:zh[b]||D.guides.underground[b].zh,withLegend,nonLegend:noLegend,noLegend};
}
D.guides.underground=Object.fromEntries(C.ugBiomes().map(b=>[b,solve(b)]));
D.guides.ugMeta={ver:'0.6.35',from:1,samples:64,seed:7};
const file=path.resolve(__dirname,'../chrome/data/guides.json'),bytes=JSON.stringify(D.guides)+'\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8')!==bytes)throw Error('guides.json out of date');
}else fs.writeFileSync(file,bytes);
console.log('Verified underground guides:',Object.keys(D.guides.underground).length);
