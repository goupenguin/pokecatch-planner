// Node 18+. Run node src/test-perf105.cjs [baseline directory] [new directory].
// Offline simulation only. The optional baseline can be an extracted prior extension.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const previous = path.resolve(process.argv[2] || path.join(__dirname,'../ff'));
const current = path.resolve(process.argv[3] || __dirname);
const hasBaseline = fs.existsSync(path.join(previous,'core.js'));
if (process.argv[2]) assert(hasBaseline,'Missing baseline');
const key = JSON.parse(fs.readFileSync(path.join(current,'data/wild.json'))).key;
const plain = value => structuredClone(value);
const same = (a,b,what) => assert.deepEqual(plain(a),plain(b),what);
function load(dir,store=new Map()) {
  // Instrument only the in-memory test copy to count calls independently of elapsed time.
  const tally = {frontiers:0,pichuRolls:0};
  const sandbox = vm.createContext({
    tally, setTimeout:()=>1, clearTimeout:()=>{},
    localStorage:{getItem:k=>store.get(k)??null, setItem:(k,v)=>store.set(k,v)}
  });
  sandbox.self=sandbox;
  for(const name of ['core.js','pichu.js']){
    const src=fs.readFileSync(path.join(dir,name),'utf8')
      .replace('function frontier(group,scale){','function frontier(group,scale){tally.frontiers++;')
      .replace('const fn=(f,n,i=0)=>{',"const fn=(f,n,i=0)=>{if(f==='egg'&&i===2)tally.pichuRolls++;");
    vm.runInContext(src,sandbox,{filename:name});
  }
  return {p:sandbox.PCP,tally,store};
}
const seeds=[{since:123,id:1},{since:123,id:2},{since:456,id:1}];
const base={seed:seeds[0],eggLaid:0,readAt:1700000000000,story:{unlocked:101},money:8e6};
const mult=[1,5,10,50,100,250];
let state=105;
const random=n=>((state=(Math.imul(1664525,state)+1013904223)>>>0)%n);
const cases=[];
for(let i=0;i<96;i++){
  const seed=seeds[i%3],money=[0,2499,2500,2501,124999,125000,625000,9000000][i]??random(20e6);
  const sq=Object.fromEntries(mult.map(m=>[m+'x3',random(4500)]));
  const casino={sq,coins:random(500),stage:random(40),mys:random(800),push:{k:random(300)},
    ledger:{paid:i%4?random(9000):0,cash:random(3000000),sales:random(90000),candy:random(5),unpriced:0}};
  const snap={...base,seed,money,casino,eggLaid:random(9000),story:{unlocked:random(102)},badges:random(60),
    eggProgress:random(100)/100,incubators:1+i%4,mons:i%2?[{w:'pension',i:132},{w:'pension',i:25}]:[]};
  const opts={policy:'split',lookahead:[40,180,200,400][i%4],reserve:i<8?0:random(money+1000)};
  cases.push({snap,opts});
}
function data(p,{snap,opts}){
  const result=p.casinoAnalyze(snap,opts);
  for(const choice of [result.slots.portfolio.tokens,result.slots.portfolio.net].filter(Boolean)){
    assert(choice.cost<=result.slots.budget);
    assert.equal(choice.remaining+choice.cost,result.slots.budget);
    assert.equal(choice.out,choice.picks.reduce((sum,x)=>sum+x.coinsOut,0));
    assert.equal(choice.cost,choice.picks.reduce((sum,x)=>sum+x.steps*x.mult*2500,0));
  }
  return [result,p.eggWindows(snap),p.pichu.plan(snap,key)];
}
// 2.1.2 already uses the public EV. It must have zero future rolls too.
const evBaseline=hasBaseline&&fs.readFileSync(path.join(previous,'core.js'),'utf8').includes('function slotBudget210(');
const next=load(current),old=hasBaseline?load(previous):null;
for(const [i,c] of cases.entries()){
  const live=data(next.p,c);
  if(old){
    const ref=data(old.p,c);
    same(live.slice(1),ref.slice(1),'baseline egg sequence '+i);
    if(evBaseline){
      for(const k of ['tokens','net']){
        const summary=x=>{const a=x[0].slots.portfolio[k];if(!a)return null;
          const {picks,turns,policy,...amounts}=a;return amounts};
        same(summary(live),summary(ref),'same stake and public estimates '+i+' '+k);
      }
    }
  }
  const target=live[0].slots.portfolio.tokens;
  assert.equal(target.out,Math.round(target.cost/2500*18485/8000));
  assert.equal(live[0].push.skyNext.length+live[0].pachi.mysNext.length,0);
  same(data(next.p,c),live,'repeated sequence '+i);
}
const bench=dir=>{
  const {p,tally,store}=load(dir),outputs=[];
  const snap={...base,casino:{sq:{},coins:17,ledger:{paid:174,cash:999999,sales:5800,candy:2}}};
  const start=performance.now();
  for(let i=0;i<100;i++){
    snap.casino.sq['1x3']=i;
    outputs.push(p.casinoAnalyze(snap,{policy:'split',lookahead:200,tab:'slots'}));
  }
  const duration=performance.now()-start;
  const stats=p.forecastStats100();
  assert.equal(stats.slots,dir===current||evBaseline?0:6*200+99);
  assert.equal(stats.portfolios,dir===current||evBaseline?0:100);
  if(dir===current)for(const v of outputs)same(v.slots.portfolio,outputs[0].slots.portfolio,"independent of spin index");
  const rollCounts=[];
  for(let i=0;i<84;i++){
    const egg={...base,eggLaid:i};
    outputs.push([p.eggWindows(egg),p.pichu.plan(egg,key)]);
    rollCounts.push(tally.pichuRolls);
  }
  const last=outputs.at(-1);
  const statsAtEnd=p.forecastStats100();
  p.flushForecast100();
  const warm=load(dir,store),e={...base,eggLaid:83};
  same([warm.p.eggWindows(e),warm.p.pichu.plan(e,key)],last,'egg reload');
  same(warm.p.casinoAnalyze(snap,{policy:'split',lookahead:200,tab:'slots'}),outputs[99],'slots reload');
  const reload=warm.p.forecastStats100();
  if(dir===current)assert.equal(reload.slots+reload.portfolios+reload.eggs,0);
  return {outputs,rollCounts,metrics:{slotRolls:stats.slots,frontiers:tally.frontiers,hit:stats.frontHits??0,
    reloadSlots:reload.slots,eggRolls:statsAtEnd.eggs,pichuRolls:tally.pichuRolls,reloadPichu:warm.tally.pichuRolls,slotMs:+duration.toFixed(2)}};
};
const first=hasBaseline?bench(previous):null,second=bench(current);
if(first){
  same(first.outputs.slice(100),second.outputs.slice(100),'incremental eggs');
  if(evBaseline)assert.equal(first.metrics.frontiers,0);
  else assert(second.metrics.frontiers<first.metrics.frontiers);
  // Display-only badge, slot and form markup changes do not affect
  // the plan. Compare the actual prediction code including its core
  // dependencies. A changed engine still has to reduce the roll count.
  const prediction=dir=>{
    const p=fs.readFileSync(path.join(dir,'pichu.js'),'utf8');
    const c=fs.readFileSync(path.join(dir,'core.js'),'utf8');
    const slice=(source,a,b)=>{
      const i=source.indexOf(a),j=source.indexOf(b,i);
      return i<0||j<=i?null:source.slice(i,j);
    };
    return [slice(p,"(function(PCP){","function style()"),
      slice(c,'function mkRoll(','function ownCnt('),
      slice(c,'const forecast100=','})();'),
      slice(c,'G.PCP.eggRoll105=','const front105=')];
  };
  const cur=prediction(current),prev=prediction(previous);
  if(cur.every((v,i)=>v&&v===prev[i])){
    assert.deepEqual(second.rollCounts,first.rollCounts);
    assert.equal(second.metrics.pichuRolls,first.metrics.pichuRolls);
  }
  else assert(second.metrics.pichuRolls<first.metrics.pichuRolls);
}
assert.equal(second.metrics.hit,0);
assert.equal(second.metrics.frontiers,0);
assert.equal(second.metrics.reloadPichu,0);
const fresh=load(current);
for(const seed of seeds){
  for(const k of [key,key.map((v,i)=>v+(i===0?1:0)),key]){
    const roll=fresh.p.mkRoll(k,seed.since,seed.id);
    for(const start of [0,1,5,11,10,0,605,606,9999]){
      let hit=start;
      while(roll('egg',hit,2)>=.01)hit++;
      const plan=fresh.p.pichu.plan({...base,seed,eggLaid:start},k);
      assert.equal(plan.target,hit);
      assert.equal(plan.count,hit-start+1);
      assert.equal(plan.shinyRoll,roll('egg',hit,0));
    }
  }
}
console.log(JSON.stringify({randomCases:cases.length,comparison:!!old,slots:100,eggs:84,accountKeyChecks:81,baseline:first?.metrics,current:second.metrics}));
// Fourteen day replay with repeated cold page loads, distinct saves and a
// deliberately broken local cache. Each output is checked against a cold run.
{
  const disk=new Map();let generated=0,reference=0,maxChars=0;
  for(let i=0;i<14;i++){
    const sample={...base,eggLaid:6*i,readAt:base.readAt+i*86400000,casino:{sq:{'1x3':i*7},coins:i,ledger:{paid:i,cash:400000}}};
    const run=client=>[client.p.eggWindows(sample),client.p.pichu.plan(sample,key),client.p.casinoAnalyze(sample,{policy:'split',lookahead:200,tab:'slots'})];
    const hot=load(current,disk),cold=load(current);
    same(run(hot),run(cold),'day '+(i+1));hot.p.flushForecast100();
    const count=p=>p.forecastStats100().slots+p.forecastStats100().eggs;
    generated+=count(hot.p);reference+=count(cold.p);
    maxChars=Math.max(maxChars,disk.get('pcp-rolls100')?.length||0);
    if(i===7)disk.set('pcp-rolls100','truncated');
  }
  assert(generated<reference&&maxChars<=150000);
  console.log('PASS 14-day reload and damaged storage',JSON.stringify({generated,reference,maxChars}));
}
