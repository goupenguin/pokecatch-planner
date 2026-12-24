// Synthetic unlocked native-page fixture. No input from a player account.
const mons=Array.from({length:721},(_,i)=>({uid:i+1,id:i+1,level:100,shiny:false,rank:5,where:'box',xp:0})).filter(m=>![282,373,445,531].includes(m.id));
console.log(JSON.stringify({trainer:{id:1,since:1},nextUid:722,lastTick:Date.now(),mons,team:[1,2,3,4,5,6],items:{},money:1000,eventTeams:{},travelTo:['johto','hoenn','sinnoh','unova','kalos'],adv:{chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']}}));
