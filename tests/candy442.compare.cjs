'use strict';
// Offline 4.0.41 replay. Requires the pinned Git commit, never a live game save.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),base='acbf4b1a653e7a1c12d2f0b873799db3ce487880';
const past=file=>require('node:child_process').execFileSync('git',['show',base+':'+file],{cwd:root,encoding:'utf8',maxBuffer:8e6});
const data=Object.fromEntries(['live','species','xp'].map(n=>[n,JSON.parse(past('chrome/data/'+n+'.json'))]));
const original=past('chrome/calc.js'),current=fs.readFileSync(path.join(root,'chrome/calc.js'),'utf8');
const load=source=>{
  const page={};
  new Function('window',source)(page);
  page.PCC.setData(data);
  return page.PCC;
};
const old=load(original),next=load(current);
// Run the former smart-only assertions against their own release, including
// its original data and core module. Keep that solver out of all shipping code.
const history={};
new Function('window','globalThis','self',past('chrome/core.js'))(history,history,history);
new Function('require','PCC','global',past('tests/candy429.test.cjs'))(name=>{
  if(name==='node:assert/strict')return assert;
  if(name==='../chrome/core.js')return history.PCP;
  if(name==='../chrome/calc.js')return old;
  const key=/^\.\.\/chrome\/data\/(live|species|xp)\.json$/.exec(name)?.[1];
  assert(key);return data[key];
},old,history);
let seed=442;
function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const inputs=[];
for(let i=0;i<500;i++){
  const mons=Array.from({length:6+rand(12)},(_,n)=>({u:n+1,i:[6,25,9,3][rand(4)],l:5+rand(96),r:rand(6),s:rand(2),fav:rand(2),w:rand(20)?'box':'away',x:0}));
  const s={seed:{id:1,since:i},team:[1,2,3,4,5,6],mons,buddy:1+rand(6),story:{unlocked:101,badges:['Maître Kalos']},
    travelTo:['johto','hoenn','sinnoh','unova','kalos'],items:{'rare-candy':rand(95),'exp-candy-big':rand(145),'exp-candy-xl':rand(60),'exp-candy-m':rand(40),'exp-candy-s':rand(100)},
    under:{gems:Object.fromEntries(mons.flatMap(m=>old.gemKeys(m.i,data).map(k=>[k,rand(20)])))}};
  const rules=old.candyRules(s,data),reserve=rand(40);
  for(const m of mons)if(m.l<100)m.x=rand(old.candyXpTo(m,m.l+1,rules));
  if(i%37===0)s.linkSide='to';
  if(i%41===0)s.story={unlocked:0};
  for(const mode of ['red','yellow']){
    for(const [snap,now] of [[s,false],[s,true],[old.partyView429(s),false]]){
      const args=[snap,data,mode,now,reserve];
      // A retained red setting must now yield the same plan as the original yellow table.
      const baseline=[snap,data,'yellow',now,reserve];
      assert.deepEqual(next.candyPlan(...args),old.candyPlan(...baseline),mode+' '+i);
      inputs.push(baseline);
    }
  }
  const inv=mons.slice(0,5).map((m,j)=>({u:m.u,bay:j%4,kind:rand(2)?'level':'rank',before:{direct:0},after:{direct:1+rand(5)}}));
  assert.deepEqual(next.ugBudget106(s,inv,'direct',reserve,data),old.ugBudget106(s,inv,'direct',reserve,data));
}
console.log('PASS',inputs.length,'fixed-line plans and 500 underground budgets vs',base);
console.log('calc.js bytes',Buffer.byteLength(original),Buffer.byteLength(current));
const time=c=>{
  let total=0;
  const start=performance.now();
  for(const args of inputs)total+=c.candyPlan(...args).rows.length;
  assert(total>0);
  return performance.now()-start;
};
const a=[],b=[];
for(let i=0;i<12;i++){
  for(const c of i%2?[old,next]:[next,old]){
    const t=time(c);
    if(i>=3)(c===old?a:b).push(t);
  }
}
const median=x=>x.sort((a,b)=>a-b)[4].toFixed(2);
console.log('median ms for',inputs.length,'plans over 9 alternating runs',median(a),median(b));
