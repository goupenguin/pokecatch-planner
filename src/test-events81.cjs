global.self=global;
const load=n=>require(__dirname+'/'+n);
load('core.js');load('calc.js');load('compute.js');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(name=>[name,load('data/'+name+'.json')]));
PCJ.setData(data);PCJ.setLate();
const assert=require('node:assert/strict');load('cf.js');
const mons=[64602,64602,6,9,25,130,144,145,146].map((id,j)=>({id,level:100,rank:5,uid:String(j+1),shiny:j===1}));
const today=PCP.ugDate();
const snap=PCP.slim({trainer:{id:'fixture',since:1},adv:{unlocked:101,badges:['Maître Kalos']},mons,under:{best:100,extra:1,day:today,sent:7,slots:[],used:{},next:['flooded','dark']}});
snap.dexShiny=Array.from({length:721},(_,i)=>i+1);
const sh=PCC.shinyCtx(snap);
assert.equal(sh.bonus(snap.mons[1]),.2);
function test(s,later){
 const roster=PCP.ugRoster(s),rows=[{wave:0,bay:0,team:[0,2,3].map(i=>s.mons[i])}];
 if(later)rows.push({wave:1,bay:1,team:[1,4,5].map(i=>s.mons[i])});
 PCJ.ugCopyReview(rows,roster,sh);
 return rows;
}
const rows=test(snap,true);
assert.equal(rows[0].team[0].u,'2');
assert.equal(rows[1].team[0].u,'1');
assert.equal(test(snap,false)[0].team[0].u,'2');
for(const mod of [{w:'pension'},{l:15},{r:0}]){
 const s={...snap,mons:snap.mons.map((m,i)=>i===1?{...m,...mod}:m)};
 assert.equal(test(s,false)[0].team[0].u,'1');
}
for(const extra of [{under:{...snap.under,used:{'2':1}}},{eventTeams:{'under:1':['2']}}]){
 assert.equal(test({...snap,...extra},false)[0].team[0].u,'1');
}
for(const bid of [41,177,276,425,561,661]){
 const pair=PCC.dailyPair(snap,bid);
 assert.equal(new Set(pair.team).size,2);
 assert(!PCC.dailyPair(snap,bid,new Set([pair.team[0]])).team.includes(pair.team[0]));
}
assert.equal(PCF.rewardScore([90]).mean,PCF.rewardScore([94]).mean);
assert(PCF.rewardScore([95,90]).mean>PCF.rewardScore([94,94]).mean);
assert.equal(PCF.rewardAt(95).n,26);
console.log('PASS White Kyurem upgrades, reservations, daily pairs and reward boundaries');
assert.equal(PCP.blocTaste81(snap,306,{day:today,boss:306,taste:'spe'}),'spe');
assert.equal(PCP.blocTaste81(snap,306,{day:'2000-01-01',boss:306,taste:'spe'}),'atk');
load('bloc.js'); PCB.set(data.bloc);PCB.setMoves(data.moves);
const lineup=Array.from({length:100},(_,i)=>({i:i+1,u:'m'+i,l:100,r:4,w:'box'}));
for(const attempt of [1,2]){
 const best=PCB.best(306,'spe',lineup,()=>0,{today,attempt,cand:14});
 const uid=best.team.map(m=>m.u).join();
 let hash=2166136261n;
 for(const c of today+'|'+uid+(attempt===2?'|2':''))hash=((hash^BigInt(c.charCodeAt(0)))*16777619n)&4294967295n;
 const check=PCB.plan(best.team,{day:today,boss:306,taste:'spe'},()=>0,Number(hash));
 assert.equal(best.res.dmg,check.dmg);assert.equal(best.res.got,check.got);assert.equal(best.res.attempt,attempt);
 console.log('PASS bloc',attempt,best.res.dmg,best.res.got);
}
