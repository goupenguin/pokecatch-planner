'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','farm150'])require('./'+f+'.js');
let seed=721;
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
const legal=team=>PCC.teamLegal(team,PCC.BOSSRULE.plain),lines=[100,100,96,89,83,77];
let due=0;
for(let i=0;i<1800;i++){
 const n=10+random(105);
 const mons=Array.from({length:n},(_,j)=>({i:random(3)?random(50)+1:[70031,72141,64602,643,644,64601,646][random(7)],u:j+1,
  s:!random(2),l:random(3)?1+random(100):100,r:random(6),w:random(15)?'box':'pension',reg:random(2)?'johto':'kanto',
  noEgg:!random(15),protected:!random(15),fav:!random(4)}));
 const team=[];
 while(team.length<6){const uid=random(n)+1;if(!team.includes(uid))team.push(uid)}
 const s={mons,team,...(i%9===0?{link:{to:'johto',side:'to'}}:{})},threshold=i%3?lines:null;
 const old=PCP.passengers({...s,mons:PCC.storyRoster(s,true).pool},threshold,legal);
 const next=PCC.pilotPassengers162(s,threshold,legal);
 assert.deepEqual(next,old);
 if(next)due++;
}
assert(due>100);
let direct=0,after=0,entries=0;
for(let d=0;d<18;d++)for(const h of [12,22]){
 const now=new Date(2026,11,16+d,h).getTime();
 const trials=PCFarm150.candidates163(PCP.ugDate(now),h);
 const ids=[...new Set(trials.map(x=>x.id))];
 const s={mons:[25,1,2,3,4,5,...ids].map((i,j)=>({i,u:j+1,r:5,l:j<6?50:100,w:'box',s:true})),team:[1,2,3,4,5,6],story:{unlocked:101}};
 for(const sample of [{},{spent:1000,big:10,rare:10},{spent:1000,rare:4}]){
  const p=PCFarm150.config162(sample,'smart'),plan=PCFarm150.smart163(p,s,now);
  const all=plan.rows,y=x=>plan.measured?x.finish:x.coins;
  const front=all.filter(a=>!all.some(b=>b!==a&&b.ready>=a.ready&&y(b)>=y(a)&&(b.ready>a.ready||y(b)>y(a))));
  assert(Math.abs(PCFarm150.mix(front,plan.measured).score-PCFarm150.mix(all,plan.measured).score)<1e-10);
  direct+=all.length**2;after+=front.length**2;entries++;
 }
}
assert(after<=direct*.8);
console.log({orders:1800,due,entries,direct,after});
