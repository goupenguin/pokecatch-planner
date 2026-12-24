// Deterministic native-page reproduction for the public 2026-12-24 dayfile.
// Synthetic only. Include numeric UID and first-reward modal variants for
// diagnosis, never replace the input of a failed run with another variant.
const mode=process.argv[2]??'standard';
if(!['standard','numeric','modal'].includes(mode))throw new Error('Unknown fixture');
const mons=Array.from({length:721},(_,i)=>({
  uid:mode==='numeric'?i+1:'m'+(i+1),id:i+1,level:100,shiny:false,rank:5,where:'box',xp:0
})).filter(m=>mode==='modal'||![282,373,445,531].includes(m.id));
const sample={
  trainer:{id:1,since:1},nextUid:722,lastTick:1798122883115,mons,team:mons.slice(0,6).map(m=>m.uid),
  items:{},money:1000,eventTeams:{},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
  adv:{gifts:{},chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']}
};
console.log(JSON.stringify(sample));
