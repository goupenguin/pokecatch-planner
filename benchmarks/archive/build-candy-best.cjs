const fs=require('node:fs');
const assert=require('node:assert/strict');
global.self=global;
require('../core.js');require('../calc.js');require('../compute.js');require('../cf.js');
const data=Object.fromEntries(['bloc','moves','species','evo','obtainable'].map(key=>[key,require('../data/'+key+'.json')]));
PCJ.setData(data);
PCF.set(data.bloc,data.moves,data.species,data.evo);
const bonus=PCJ.theoSH().bonus;
const result={};
const pools=['obtainable','all'].map(mode=>{
  const ids=PCJ.ultimateIds(mode);
  const mons=ids.map(id=>{
    const physical=data.bloc.sp[id][0][1]>=data.bloc.sp[id][0][3];
    return {i:id,u:'T'+id,l:100,r:5,s:true,taste:{h:physical?'spa':'atk',up:{[physical?'atk':'spa']:25}}};
  });
  return {mode,mons};
});
// Compare whole lineups on identical days. Keep the old optimizer as a candidate,
// then challenge it with different dates, dex pools and known legal combinations.
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const dates=Array.from({length:30},(_,i)=>new Date(Date.UTC(2026,11,21-i)).toISOString().slice(0,10));
const dexes=[721,649,493,386];
const combinations={poison:[[643,383,74451,150,64601,250]]};
function generate(type){
  const candidates=new Map(),original=new Map();
  const put=ids=>candidates.set(ids.join(','),ids);
  for(const ids of combinations[type]||[])put(ids);
  for(const maxDex of dexes){
    let seedIds;
    for(const {mode,mons} of pools){
      const old=PCF.best(mons,type,bonus,{maxDex,seedIds});
      seedIds=old.ids;put(seedIds);original.set(maxDex+mode,seedIds);
      for(const today of [dates[0],dates[14]]){
        const r=PCF.best(mons,type,bonus,{maxDex,today,quick:true,seedIds});
        put(r.ids);
      }
    }
  }
  const out={};
  for(const maxDex of dexes){
    const row=out[maxDex]={},memo=new Map();
    for(const {mode,mons} of pools){
      const by=new Map(mons.map(m=>[m.i,m]));
      function evaluate(ids){
        const key=ids.join(',');
        if(memo.has(key))return memo.get(key);
        const team=ids.map(i=>by.get(i));
        assert.equal(team.length,6);assert(PCF.legal(team));
        const us=team.map(m=>PCF._ally(m,bonus));
        const floors=[],daily=[];
        for(const day of dates){
          const waves=[];
          for(const a of us)a.table176=[];
          const fl=Array.from({length:12},(_,i)=>PCF.run(us,day,type,{maxDex,waves,shift:i/12,sticky:i%2===0})).sort((a,b)=>a-b);
          daily.push(PCF.rewardScore(fl).mean);floors.push(...fl);
        }
        const v={ids,floors,mean:PCF.rewardScore(floors).mean,low:Math.min(...daily)};
        memo.set(key,v);return v;
      }
      const base=evaluate(original.get(maxDex+mode));
      const valid=[...candidates.values()].filter(ids=>ids.every(i=>by.has(i))).map(evaluate);
      const robust=valid.filter(x=>x.low>=base.low&&x.mean>=base.mean);
      const pick=robust.sort((a,b)=>b.mean-a.mean||b.low-a.low||PCF.teamScore(b.floors)-PCF.teamScore(a.floors))[0];
      const {ids,floors,mean,low}=pick;
      row[mode]={ids,floors,mean,low,checked:valid.length,base:base.mean,baseLow:base.low,baseIds:base.ids};
    }
  }
  return out;
}
if(!isMainThread){
  for(const type of workerData)parentPort.postMessage([type,generate(type)]);
}else{
  for(const d of dexes)result[d]={};
  const jobs=6;
  const all=new Map();
  Promise.all(Array.from({length:jobs},(_,i)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData:PCF.TYPES.filter((_,j)=>j%jobs===i)});
    worker.on('message',([type,out])=>{all.set(type,out);console.log(type,out[721].obtainable.ids.join(','),out[721].obtainable.mean)});
    worker.on('error',reject);worker.on('exit',code=>code?reject(Error('worker '+code)):resolve());
  }))).then(()=>{
    for(const type of PCF.TYPES)for(const d of dexes)result[d][type]=all.get(type)[d];
    fs.writeFileSync(__dirname+'/../data/candy-best.json',JSON.stringify(result)+'\n');
  });
}
