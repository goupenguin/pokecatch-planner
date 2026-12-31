'use strict';
// Synthetic boxes only. No live save or online request is used.
const ids=[445,149,373,248,376,289,308,468];
const now=Date.parse('2026-12-31T12:00:00+08:00');
function make(next=['crystal','industrial'],seq=24,goal='legend',mode='standard',fixed=true,box=ids){
  const extra=next.length-1;
  return {seed:{id:'synthetic',since:17},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},client640:true,
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:goal,ugStart:150,
    ugSearch:mode,localUnder689:fixed,under:{day:PCP.ugDate(now),sent:8+Math.min(2,extra)-next.length,
    seq,seqKnown252:fixed,extra,used:{},best:392,slots:[],regionBlocked:[],next,rules640:true,plateOpen:false,megaReady:true,lootMask640:7},
    mons:box.map((i,j)=>({u:'m'+j,i,l:100,r:5,s:0,w:'box',b:[],x:0}))};
}
function setup(){
  global.self=global.window=global;
  for(const f of ['combat-core569','engine-data570','core','calc','compute','joint-loans'])require('../chrome/'+f);
  const data=Object.fromEntries('species bloc boss xp evo live moves taste ug farm story mega wild guides rewards'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
  PCJ.setData(data);
  Date.now=()=>now;
  return data;
}
const solve=(s,v='pairs')=>PCJ.run({k:'ugday',fixed252:s.localUnder689,routeOnly:true},s,v);
module.exports={ids,now,make,solve,setup};
