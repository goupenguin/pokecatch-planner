'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;require('./core');require('./cf');
const D=Object.fromEntries(['species','wild','capture','breed','evo','moves','boss'].map(k=>[k,require('./data/'+k+'.json')]));
const P=PCP;
for(const [n,p] of [[0,.015],[1,.05],[2,.10]]){
 const t=P.tradeStats210([1,2],()=>0,new Set([1,2].slice(0,n)));
 assert(Math.abs(t[0].attempt-p)<1e-12);assert.equal(t[1].attempt,null);
}
const s={trainer:{id:38,since:45},adv:{unlocked:101},travel:{to:['sinnoh','kalos']},mons:[],
 dex:{479:{n:1},47901:{n:1,shiny:true},47903:{n:1},66603:{n:1,shiny:true},666:{n:1}},
 tradeWish:[47901,47903,66603].map(id=>({id,shiny:true}))};
const before=JSON.stringify(s),r=P.tradeReport72(s,D,Date.UTC(2026,11,18,2));
assert.equal(before,JSON.stringify(s));
assert.deepEqual(r.wishes.map(w=>w.id),[47901,47903,66603]);
assert(r.missing.includes(47903)&&r.missing.includes(66605));
for(const id of [47901,66603,66613,17201])assert(!r.missing.includes(id));
assert(!r.recommend.some(w=>r.wishes.some(x=>x.id===w.id)));
assert.deepEqual(r.rows,[]);assert.equal(r.daily.actual.picks.length,0);
let caves=0;
for(const c of D.wild.ch)for(const route of c.routes){
 if(!route.pools?.some(a=>[550,55001].every(i=>a.some(x=>x[0]===i))))continue;
 caves++;
 for(const ph of ['morning','day','night'])for(const sky of ['clear','rain']){
  const fish=P.wildPoolOf(route,ph,sky,c.reg,0).map(x=>x.id).filter(i=>[550,55001].includes(i));
  assert.deepEqual(fish,[ph==='night'?550:55001]);
 }
}
assert.equal(caves,4);
const indoor={indoor:true,pools:[[[1,1,1,1]],[[2,1,1,1]]],cb:{'day|clear':0,'night|clear':1,'day|rain':1}};
assert.deepEqual(P.wildPoolOf(indoor,'night','rain','kanto',0).map(x=>x.id),[1]);
let forms=0;
for(const [i,b] of D.species.forms)if([521,666,668,669,670,671].includes(b)){
 assert.deepEqual(D.moves.learn[i],D.moves.learn[b]);forms++;
}
assert.equal(forms,33);
const tips=Object.values(D.boss.officialTips026);assert.equal(tips.length,8);
for(const ids of tips){assert.equal(new Set(ids).size,12);assert(ids.every(id=>D.species.sp[id]))}
for(const [floor,rare] of [[9,0],[10,5],[20,10],[30,15],[40,15],[50,20],[130,40]])assert.equal(PCF.predictRewards(floor)['rare-candy'],rare);
assert.equal(P.ugStoneChance252(8),.10);assert.equal(P.ugStoneChance252(9),.125);
const input={seed:{id:2,since:10},money:1234567,casino:{coins:21,sq:{}}};
const a=P.casinoAnalyze(input,{policy:'split'}),b=P.casinoAnalyze({...input,seed:{id:3,since:22}},{policy:'split'});
assert.deepEqual(a.slots.portfolio,b.slots.portfolio);
assert.deepEqual(a.push.skyNext,[]);assert.deepEqual(a.pachi.mysNext,[]);
assert.equal(a.push.skyLeft,50);assert.equal(a.slots.portfolio.tokens.out,Math.round(Math.floor(input.money/2500)*2.310625));
assert.equal(P.csLedger({balls:500,items:{'rare-candy':3,'exp-candy-s':50}}).rare,3);
const src=fs.readFileSync(__dirname+'/game.js','utf8');
assert(!src.slice(src.indexOf('// Native world exchange.'),src.indexOf("watchScreen('screen-trade'")).includes('.click('));
console.log('PASS v0.6.26 coverage, forms, public estimates, encounters, rewards and raid suggestions');
require('./tower-engine');
const giant=require('node:vm').runInThisContext(fs.readFileSync(__dirname+'/giant-engine.js','utf8')+'\ngiantEngine');
for(const e of [giant,createTowerEngine(Math,Date)]){
 const ids=(sprite,node)=>e.STORY.classPool210({sprite},node)?.map(x=>x.id);
 assert.deepEqual(ids('aquagrunt-f',{lv:[21,24]}),[41,261]);
 assert.deepEqual(ids('aquagrunt',{lv:[21,25]}),[41,261,318]);
 assert.equal(ids('aquagrunt',{lv:[21,25],species:[19]}),undefined);
 assert.deepEqual(ids('rocketgrunt',{lv:[38,40],crew:true,pool:[1]}),[19,23,41,88,96,109,198,228]);
 assert.equal(ids('rocketgrunt',{lv:[38,40],gymTrainer:true}),undefined);
 assert.deepEqual(e.STORY.trainerFor([{sprite:'punkgirl'}],[],()=>[],{lv:[42,45]}).pool.map(x=>x.id),[453,509,559,568]);
 for(const [i,b] of D.species.forms)if([521,666,668,669,670,671].includes(b))
   assert.deepEqual(e.Game.DEX[i].learnAll,e.Game.DEX[b].learnAll);
}
