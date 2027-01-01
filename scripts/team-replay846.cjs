'use strict';
// Offline only. Run the actual planner worker (including its client rules, native
// switch order and receipts) in this realm, with its clock and RNG kept private.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function loadReplay(){
  const world={Math:Object.create(Math),Date:class extends Date{},performance,
    CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts?.detail}},
    importScripts(){},postMessage(){}};
  world.globalThis=world.window=world.self=world;
  const names=['globalThis','self','window','module','Math','Date','CustomEvent','postMessage','importScripts','onmessage'];
  for(const file of ['combat-core569','engine-data570','turn-order','candy-engine','candy-worker']){
    let src=fs.readFileSync(path.join(__dirname,'../chrome',file+'.js'),'utf8');
    if(file==='candy-engine')src+='\nself.giantEngine=giantEngine;';
    if(file==='candy-worker')src+='\nself.replay=replayTeam;';
    const args=file==='candy-worker'?[...names,'giantEngine']:names;
    vm.compileFunction(src,args,{filename:file+'.js'})(...args.map(k=>world[k]));
  }
  return world.replay;
}
const days=(start,n)=>Array.from({length:n},(_,i)=>new Date(Date.parse(start)+86400000*i).toISOString().slice(0,10));
function makeReplay(F,D){
  const run=loadReplay();
  const snap={client640:true,client641:true,seed:{id:678,since:1},
    story:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
    dexShiny:Object.keys(D.species.sp).map(Number),dexCaught:[],items:{}};
  function battle(team,type,day,n=12){
    if(team.length!==6||!F.legal(team))throw Error('Invalid lineup for '+type);
    const input=F.experiment414(snap,team,day,type,n);
    const result=run(input);
    if(result.floors.length!==n||result.receipts.length!==n)throw Error('Missing receipts');
    for(let j=0;j<n;j++){
      const expected=F.predictRewards(result.floors[j]);
      for(const item of Object.keys(expected)){
        if((result.receipts[j][item]||0)!==expected[item])throw Error('Mismatched '+item+' payout');
      }
    }
    return result;
  }
  function compare(teams,type,dates,n=12){
    const rows=teams.map(team=>({team,floors:[]}));
    // All teams see the identical opponent schedule and battle rolls. Keep
    // adjacent teams on the same day to reuse the worker's matchup cache.
    for(const day of dates)for(const row of rows)row.floors.push(...battle(row.team,type,day,n).floors);
    for(const row of rows){
      row.payout=F.rewardScore(row.floors);
      row.avg=row.floors.reduce((a,b)=>a+b,0)/row.floors.length;
    }
    return rows.sort((a,b)=>F.compareSettled450(b,a));
  }
  return {compare,battle,snap};
}
module.exports={makeReplay,days};
