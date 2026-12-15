'use strict';
const assert=require('node:assert/strict');
const root=process.argv[2]?require('node:path').resolve(process.argv[2]):__dirname;
global.self=global;
require(root+'/calc.js');
const data=Object.fromEntries(['species','live'].map(n=>[n,require(root+'/data/'+n+'.json')]));
const C=PCC;
C.setData(data);
const mon=(u,i,l=99,r=0)=>({u,i,l,r,w:'box',x:0});
const sample=(mons,rare,gems={},items={})=>({story:{unlocked:101},travelTo:['kanto','johto','kalos'],mons,items:{'rare-candy':rare,...items},under:{gems}});
const inv=(u,bay,gain,kind='level',legend=gain,mega=gain)=>({u,bay,b:'flooded',kind,txt:'测试'+u,before:{direct:0,legend:1,mega:0},after:{direct:gain,legend:1+legend,mega}});
function check(s,list,goal='direct',reserve=0){
  const saved=JSON.stringify([s,list]),out=C.ugBudget106(s,list,goal,reserve);
  assert.equal(JSON.stringify([s,list]),saved);
  assert.deepEqual(out,C.ugBudget106(s,list,goal,reserve,data));
  assert(out.checked<=4096);
  const left={...out.stock},gems={...s.under.gems},rules=C.candyRules(s,data);
  const ids=new Set(),bays=new Set();
  for(const p of out.picks){
    const m=s.mons.find(m=>String(m.u)===String(p.u));
    assert(m&&p.cost&&!p.cost.includes('<'));
    assert(!ids.has(m.u));ids.add(m.u);
    const bay=p.bay??p.b;
    assert(!bays.has(bay));bays.add(bay);
    assert.equal(p.steps.length,Number(m.l<100)+Number(p.kind==='rank'));
    for(const step of p.steps){
      const state=step.rank===m.r?{...m}:{r:m.r+1,x:0,l:5};
      assert.equal(step.from,state.l);assert.equal(step.rank,state.r);
      for(const k of ['big','xl','m','s','rare']){
        assert(Number.isInteger(step.dose[k])&&step.dose[k]>=0);
        left[k]-=step.dose[k];assert(left[k]>=0);
        for(let i=0;i<step.dose[k];i++)assert(C.feedCandy(state,k,rules));
      }
      assert.equal(state.l,100);
    }
    for(const [k,n] of Object.entries(p.gems)){
      assert(C.gemKeys(m.i,data).includes(k));
      gems[k]-=n;assert(gems[k]>=0);
    }
    assert.equal(Object.values(p.gems).reduce((a,b)=>a+b,0),p.kind==='rank'?m.r+1:0);
  }
  assert.equal(out.gain,out.picks.reduce((a,b)=>a+b.gain,0));
  assert.deepEqual(out.left,left);assert.deepEqual(out.gemsLeft,gems);
  assert(left.rare>=Math.min(out.stock.rare,reserve));
  return out;
}
const team=[mon(1,1,98),mon(2,4),mon(3,7)];
const list=[inv(1,0,9,'level',12,11),inv(2,1,5,'level',8,5),inv(3,2,5,'level',7,5)];
assert.equal(check(sample(team,2),list).gain,10);
assert.equal(check(sample(team,2),list,'legend').gain,15);
assert.equal(check(sample(team,2),list,'mega').gain,11);
assert.equal(check(sample(team,2),list,'direct',1).gain,5);
assert.equal(check(sample(team,2),list,'direct',2).gain,0);
assert.equal(check(sample(team,10),list.map(x=>({...x,bay:0}))).gain,9);
assert.equal(check(sample(team,10),list.map(({bay,...x})=>x)).gain,9);
assert.equal(check(sample(team,10),[inv(2,1,5),inv('2',2,6),inv(1,3,7,'taste')]).gain,6);
const ranks=[inv(1,0,8,'rank'),inv(2,1,6,'rank')];
const both=[mon(1,6,100,4),mon(2,4,100,4)];
const full=check(sample(both,190,{'fire:2':5,'flying:2':5}),ranks);
assert.equal(full.gain,14);assert.deepEqual(full.picks[0].gems,{'flying:2':5});
assert.equal(check(sample(both,190,{'fire:2':5}),ranks).gain,8);
assert.equal(check(sample(both,189,{'fire:2':5,'flying:2':5}),ranks).gain,8);
const short=check(sample([mon(1,6,99,4)],95,{'fire:2':4,'fire:3':50}),ranks);
assert.equal(short.gain,0);assert.match(short.pending[0].cost,/还差 1 颗/);assert.match(short.pending[0].cost,/经验糖/);
const promo=check(sample([mon(1,6,99,4)],96,{'fire:2':3,'flying:2':2}),ranks);
assert.equal(promo.gain,8);assert.deepEqual(promo.picks[0].steps.map(x=>x.dose.rare),[1,95]);
assert.equal(check({...sample(team,200),story:{unlocked:0}},list).picks.length,0);
assert.equal(check({...sample(team,200),travelTo:null},list).picks.length,0);
const past=sample([mon(1,4)],0,{}, {'exp-candy-s':1});
past.mons[0].x=C.candyXpTo(past.mons[0],100,C.candyRules(past))-1;
assert.equal(check(past,[inv(1,0,4)]).picks[0].steps[0].dose.s,1);
past.mons[0].x-=100000;
past.items['exp-candy-big']=1;
const rounded=check(past,[inv(1,0,4)]);
assert.equal(rounded.picks[0].steps[0].dose.s,0);
assert.equal(rounded.left.s,1);
let seed=106;
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
let count=0;
for(let i=0;i<90;i++){
  const mons=Array.from({length:8},(_,u)=>mon(u,u%2?4:6,65+rand(36),rand(5)));
  const s=sample(mons,rand(220),{'flying:2':rand(11),'fire:2':rand(11)},
    Object.fromEntries(['big','xl','m','s'].map(k=>['exp-candy-'+k,rand(160)])));
  const candidates=mons.flatMap(m=>[inv(m.u,m.u>>1,rand(9)),inv(m.u,m.u>>1,rand(15),'rank')]);
  count+=check(s,candidates,'direct',rand(10)).picks.length;
}
console.log('PASS joint budget, promotion, reserve, repeated regions, dual types, 90 random inventories, '+count+' verified picks');
