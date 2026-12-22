const assert=require('node:assert/strict');
global.self=global;require('./core');require('./cf');
const [b,m,s,e]=['bloc','moves','species','evo'].map(k=>require('./data/'+k+'.json'));
PCF.set(b,m,s,e);
const today='2026-12-15',now=Date.parse(today+'T12:00Z');
const mons=Array.from({length:721},(_,i)=>({i:i+1,u:String(i+1),l:100,r:5,s:false}));
const ally=()=>0,options={today,maxDex:721};
const x=PCF.best(mons,'bug',ally,options);
assert.equal(x.floors.length,12);assert.equal(x.orders,720);
assert.equal(PCF.CAL,1);
const pool=PCF.pool('bug',721);
assert(pool.includes(212)&&pool.includes(214));
for(let i=0;i<6;i++){
 const a=PCF._ally(mons[x.ids[i]-1],ally);
 assert.equal(x.coverage[i],pool.filter(id=>a.mvs.some(v=>b.sp[id][1].reduce((n,t)=>n*(b.tc[v[1]]?.[t]??1),1)>1)).length);
}
const last={day:today,type:'bug',team:x.team,floor:93};
const second=PCF.best(mons,'bug',ally,{...options,last});
assert(second.avg<=93||JSON.stringify(second.team)!==JSON.stringify(x.team));
for(const runs of [0,1,2]){
 const snap={story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},candy:{played:today,runs}};
 assert.equal(PCP.eventDaily(snap,'candy',now).left,2-runs);
 assert.equal(PCP.eventDaily({...snap,story:{unlocked:101,badges:['Maître Kalos']}},'candy',now).left,0);
}
console.log('bug',x.ids,x.coverage,x.poolSize,x.gaps,x.floors,'next',second.ids,second.floors);
for(const f of [91,92,93,94])console.log(f,PCF.foes(today,f,'bug',721).map(id=>s.sp[id].n).join('、'));
assert.deepEqual(second.wave.find(w=>w.f===94).ids,PCF.foes(today,94,'bug',721));
for(const type of PCF.TYPES){
 const r=PCF.evalTeam(x.ids.map(id=>mons[id-1]),type,ally,{days:[today],cap:120});
 assert(Number.isFinite(r.avg)&&r.avg>=0);
}
const slots=PCP.casinoAnalyze({seed:{id:'test',since:1},money:4000},{reserve:1000}).slots;
assert.equal(slots.budget,3000);
assert(slots.portfolio.tokens.cost<=slots.budget);
