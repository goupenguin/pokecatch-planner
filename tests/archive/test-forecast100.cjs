const fs=require('node:fs'),assert=require('node:assert/strict');
global.self=global;
const disk=new Map();
function load(storage= disk){
 global.localStorage={getItem:k=>k.startsWith('pcp-casino-policy')?'split':storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 delete require.cache[require.resolve('./core')];require('./core');return global.PCP;
}
const sample=()=>({seed:{since:102,id:33},money:34238516,story:{unlocked:101},under:{seq:4,plateOpen:true},eggLaid:31,
 casino:{coins:23,mys:4,push:{k:10},sq:{},ledger:{paid:55,cash:165000,sales:1000,candy:3}}});
const s=sample();
let api=load(),now=()=>api.forecastStats100();
const result=api.casinoAnalyze(s),eggs=api.eggWindows(s),loot=api.ugPreview(s,1,185);
// Public estimates never draw, even on a cold load or account switch.
assert.equal(now().slots+now().mys+now().sky,0);
assert.deepEqual(result.push.skyNext,[]);assert.deepEqual(result.pachi.mysNext,[]);
assert.equal(result.slots.portfolio.tokens.out,Math.round(result.slots.portfolio.tokens.cost/2500*18485/8000));
api.flushForecast100();
api=load();
assert.deepEqual(api.casinoAnalyze(s),result);
assert.deepEqual(api.eggWindows(s),eggs);assert.deepEqual(api.ugPreview(s,1,185),loot);
assert.deepEqual(now(),{slots:0,frontHits:0,eggs:0,mys:0,sky:0,floors:0,portfolios:0});
s.casino.sq['5x3']=1;s.casino.mys++;s.casino.push.k++;
api.casinoAnalyze(s,{tab:'push',compact:true});assert.equal(now().sky,0);
api.casinoAnalyze(s,{tab:'pachi'});assert.equal(now().mys,0);assert.equal(now().slots,0);
api.casinoAnalyze(s,{tab:'push'});assert.equal(now().sky,0);
api.casinoAnalyze(s,{tab:'slots'});assert.equal(now().slots,0);
s.money+=50000;api.casinoAnalyze(s);assert.equal(now().slots,0);
api.ugPreview(s,1,80);api.ugPreview(s,1,192);assert.equal(now().floors,7);
const first=api.casinoAnalyze(s);s.seed.id++;assert.deepEqual(api.casinoAnalyze(s),first);assert.equal(now().slots,0);
const original=process.argv[2]&&require(process.argv[2]);
const baseline=original?global.PCP:null;
const verify=(obj,opt)=>{
 const actual=api.casinoAnalyze(obj,opt),e=api.eggWindows(obj),g=api.ugPreview(obj,1,obj.end);
 const ref=baseline||load(new Map());
 assert.deepEqual(actual,(baseline?load(new Map()):ref).casinoAnalyze(obj,opt));
 assert.equal(actual.slots.portfolio.tokens.out,Math.round(actual.slots.portfolio.tokens.cost/2500*18485/8000));
 assert.deepEqual(e,ref.eggWindows(obj));
 const old=ref.ugPreview(obj,1,obj.end);
 if(baseline&&old&&!old.totals252){const {totals252,...compat}=g;assert.deepEqual(compat,old);}
 else assert.deepEqual(g,old);
};
for(let i=0;i<100;i++){
 const a=sample();a.eggLaid+=i;a.end=50+i*37%900;a.money=(i%10)*250000+632;
 a.casino.sq['50x3']=Math.floor(i/5);a.casino.mys=i;a.casino.coins=i;a.casino.push.k=i%15;
 a.casino.ledger.paid=i%3?55:0;a.casino.ledger.cash=i%4?165000:0;
 a.story.badges=Array(i%9).fill('');a.under.plateOpen=i%2===1;
 verify(a,{lookahead:[40,200,400][i%3],reserve:i%4*5000});
}
console.log('PASS reload, no future casino rolls, budgets, account isolation, 100 mixed scenarios');
