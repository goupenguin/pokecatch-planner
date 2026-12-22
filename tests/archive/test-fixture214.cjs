// Offline synthetic roster. Never overwrite or upload an actual save.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ch=require('./data/wild.json').ch;
function fixture(c){
 const ids=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658,64602,72571,74451,484,483,409,493];
 for(let i=1;i<=721;i+=4)if(!ids.includes(i))ids.push(i);
 const mons=ids.map((id,i)=>({uid:i+1,id,level:i<16?100:60+i%40,rank:i%6,shiny:i%3===0,xp:0}));
 const nodes=c.routes.flatMap(r=>Array.from({length:r.wild},()=>({type:'wild',name:r.nm})));
 return {fmt:2,eventTeams:{"zone:144":[1,2,3,4,5,6]},updatedAt:1796940000000,lastTick:1796940000000,trainer:{id:27,since:111},stats:{battles:4000},money:1234567,adv:{chapter:c.i,unlocked:101,node:0,nodes,badges:['Maître Hoenn','Maître Kalos']},team:[1,2,3,4,5,6],mons,dex:Object.fromEntries(mons.map(m=>[m.id,{n:1,shiny:m.shiny}])),mega:{r:{}},legTries:{},elite:{},wildN:4000,under:{sent:0,slots:[],best:150,extra:3,used:{},next:['flooded','dark','ancient','crystal']},items:{},travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']}};
}
const current=fixture(ch.find(x=>x.i===83)),historical=fixture(ch.find(x=>x.routes.length>=4&&x.routes.every(r=>r.wild>0)));
historical.adv.battle={kind:"wild",wk:4000};
assert(current.adv.nodes.length&&historical.adv.nodes.length&&current.mons.length>200);
if(process.argv.includes('--generate')){
 const dir=path.join(__dirname,'../save');fs.mkdirSync(dir,{recursive:true});
 for(const [name,s] of [['save-real',current],['historical',historical]])fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(s),{flag:'wx'});
}
