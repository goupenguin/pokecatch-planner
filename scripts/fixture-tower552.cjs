'use strict';
// Synthetic 24 groups plus one alternate form. Keep the same roster and
// time for both paired replays. This never reads a player's save.
const ids=[386,38601,479,6,9,3,130,248,149,65,212,445,373,282,94,68,25,376,257,392,230,359,448,460,80];
const mons=ids.map((id,i)=>({uid:i+1,id,level:92+i%5,rank:3+i%2,shiny:false,where:'box',xp:0}));
console.log(JSON.stringify({trainer:{id:1,since:1},lastTick:1798122883115,mons,
  nextUid:mons.length+1,team:[1,3,4,5,6,7],items:{},eventTeams:{},
  adv:{chapter:83,unlocked:101,badges:['Maître Kalos']}}));
