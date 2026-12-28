'use strict';
// Work with a real computed result and its actual disk key. Stop before another
// worker starts a second simulation. An incomplete hit must enqueue exactly one.
const assert=require('node:assert/strict');
global.self=global.window=global;
const dispatched=[];
global.Worker=class{postMessage(m){if(m.t==='run')dispatched.push(m)}terminate(){}};
for(const f of ['core','calc','compute','cache'])require('../chrome/'+f+'.js');
PCJ.setData(Object.fromEntries('species boss ug rewards xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')])));
const s={seed:{id:'local674',since:1},dexCaught:[],dexShiny:[],elite:{},under:{slots:[{mons:['m5']}]},
 mons:[248,473,461,464,471,131,409,142,376].map((i,j)=>({i,u:'m'+j,l:100,r:5,w:j===5?'under0':'box',s:false}))};
const cache=PCP_CACHE,meta={game:{version:'test'}},version='plan674';
for(const k of ['bossAlt','boss']){
  const job={k,bid:145,size:6,rule:PCC.BOSSRULE.legend,elite:0,noUps:1,splitAlt:1};
  const r=PCJ.run(job,s,version);
  assert.equal(r.team.length,6);assert(!r.quick&&r.trial.n>=2000);
  const tag=PCJ.tagOf(job),key=PCJ.keyOf(job,s,PCC.shinyCtx(s),PCJ.verOf(meta,version));
  const probe=(res,need,label)=>{
    const before=dispatched.length;
    cache.byKey[key]={tag,res,at:Date.now()};cache.byTag[tag]=key;
    try{
      const info=cache.schedule(s,null,meta,version,{jobs:[job],force:true});
      assert.equal(info.need,need,k+' '+label);
      assert.equal(dispatched.length-before,need,k+' '+label+' worker count');
      if(need)assert.equal(dispatched.at(-1).jobs[0].key,key);
    }finally{cache.stop()}
  };
  probe(r,0,'completed');
  for(const flag of ['quick','first','partial','stale','invalid','cut'])probe({...r,[flag]:true},1,flag);
  probe({...r,trial:{...r.trial,wins:r.trial.n+1}},1,'bad total');
  probe({...r,win:1,trial:null},1,'no evidence');
  probe({...r,team:r.team.map(()=>r.team[0])},1,'duplicate');
  probe({...r,team:[...r.team.slice(0,5),'gone']},1,'missing');
  if(k==='bossAlt')probe({...r,team:[...r.team.slice(0,5),'m5']},1,'busy');
  probe({...r,win:3999/4000,trial:{n:4000,wins:3999}},0,'real loss');
  probe(r,0,'verified again');
  console.log('PASS',k,'valid hits, broken or incomplete hits recovered, no follow-up work on success');
}
