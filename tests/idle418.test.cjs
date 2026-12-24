'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','tower','idle416','calc','raid417'])require('../chrome/'+f+'.js');
const I=PCPIdle416,T=PCT,day=PCP.ugDate(),ver='test-418',week=T.weekKey();
const snap={
 seed:{id:7,since:123},lastTick:Date.now(),ugGoal:'legend',towerInput:{chapter:1,unlocked:100,to:null},
 story:{unlocked:100,badges:[]},tower:{top:90},under:{day,used:{z:1,y:1},sent:7,slots:[],next:['dark'],regionBlocked:[],seq:10},
 team:[1,2,3,4,5,6],mons:[1,4,7,25,10,64,94,3].map((i,j)=>({i,u:j+1,l:90,r:1,w:'box',s:j===1,b:[],
   taste:{h:'spa',n:4,up:{spe:3,atk:1},sw:{atk:4}}}))
};
const sorted=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(sorted):Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])]));
const route=(s=snap,mode='standard',fixed=false)=>I.route418(s,PCP.ugRoster(s),mode,fixed,ver);
const item=route(),ug=PCP.ugRoster(snap);
assert.equal(ug.runs,1);
const one={bay:0,team:[1,2,3],b:'dark',wave:0,start:1};
const entry={tag:'ugday',res:{route:[one],plan:[one],ugSig:ug.stamp(),search:{mode:'standard'}}};
assert(I.usable418(item,entry));
const tower=I.tower418(snap,ver),raid=PCMega417.signature(snap,73801,day);
const same={...sorted(snap),money:42,readAt:10,mons:sorted(snap.mons).map(m=>({...m,x:9,taste:{...m.taste,n:8}}))};
assert.equal(item.key,route(same).key);
assert.equal(tower.key,I.tower418(same,ver).key);
assert.equal(raid,PCMega417.signature(same,73801,day));
for(const change of [{seed:{id:9,since:123}},{mons:snap.mons.map(m=>({...m,l:95}))},
  {mons:snap.mons.map(m=>({...m,taste:{h:'def'}}))},{mons:snap.mons.map(m=>({...m,b:['growl']}))}]){
 const s={...snap,...change};
 assert.notEqual(route(s).key,item.key);assert.notEqual(I.tower418(s,ver).key,tower.key);
}
assert(!route({...snap,under:{...snap.under,sent:8}}));
assert(!route({...snap,under:{...snap.under,day:'2024-01-21'}}));
assert(!I.tower418({...snap,lastTick:Date.now()-8*86400000},ver));
assert.notEqual(tower.key,I.tower418(snap,'test-next').key);
assert(!I.usable418(route(snap,'fast'),entry));
assert(!I.usable418(route(snap,'standard',true),entry));
assert.notEqual(item.key,route({...snap,ugGoal:'direct'}).key);
assert.notEqual(item.key,route({...snap,under:{...snap.under,used:{z:1}}}).key);
assert.notEqual(item.key,route({...snap,under:{...snap.under,seq:11}}).key);
for(const change of [{budgetLimited:true},{over:true},{route:[]},{route:[null]},{none:true},{route:[{...one,team:[1,2,2]}]},{plan:[{...one,team:[1,2,9]}]}]){
 assert(!I.usable418(item,{...entry,res:{...entry.res,...change}}));
}
const actual=T.plan(snap,week,2.5,11);
assert(T.complete418(actual,snap,week));
assert.equal(actual.first418.floor,actual.floors[0]);
assert.equal(actual.first418.seed,1);
const report={key:tower.key,res:actual};
const plans={[tower.key]:{res:actual},['last|tower|'+week]:{key:tower.key}};
assert.equal(T.report418(same,week,ver,null,report),actual);
assert.equal(T.report418(same,week,ver,plans),actual);
assert(!T.report418(same,week,'test-next',plans,report));
assert(!T.report418({...snap,seed:{...snap.seed,id:6}},week,ver,plans,report));
for(const change of [{samples:10},{build:'old'},{team:[3,3]},{team:[999]},{range:[999,999]}, {roster:null},{entered:[[999,4]]},{floors:[1,2,3]}]){
 assert(!T.report418(snap,week,ver,null,{key:tower.key,res:{...actual,...change}}));
}
const partial=T.plan(snap,week,2.5,4);
const manual=res=>({...plans,[tower.key]:{res}});
assert.equal(T.report418(snap,week,ver,manual(partial)),partial);
assert.equal(T.report418(snap,week,ver,manual(partial),report),actual);
assert(!T.report418(snap,week,ver,manual({...partial,team:[999]})));
assert(!T.complete418(partial,snap,week));
for(const first418 of [null,{...actual.first418,team:[999]},{...actual.first418,seed:2},{...actual.first418,roster:[]}]){
 assert(!T.complete418({...actual,first418},snap,week));
}
function opts(){
 let writes={},calls=0,accepted=0,closed=0;
 const ac=new AbortController();
 return {signal:ac.signal,stop:()=>ac.abort(),valid:()=>true,url:'local/',store:{
   async get(){return writes},async set(v){Object.assign(writes,v)}
 },accept(){accepted++},makeWorker(file){
  calls++;
  return {postMessage(x){
    assert.equal(x.t,'run');assert(x.deadline>Date.now()&&x.deadline-Date.now()<=19500);
    const under=file==='worker.js';
    if(under)assert.deepEqual(x.jobs,[{tag:'ugday',job:{k:'ugday',routeOnly:true,fixed252:false}}]);
    else assert(x.kind==='tower'&&x.arg===week&&!x.invest);
    this.onmessage({data:{t:'prog'}});
    setImmediate(()=>this.onmessage({data:{t:'done',res:under?entry.res:actual}}));
  },terminate(){closed++}}
 },read:()=>[calls,accepted,closed,Object.keys(writes).sort()]};
}
(async()=>{
 const o=opts();
 let checks=0;
 const counted={...item,roster:{...item.roster,matches(...args){checks++;return item.roster.matches(...args)}}};
 const direct=opts();
 assert.equal(await I.prepareRoute418(counted,{...direct,cached:[null,entry]}),'hit');
 assert.equal(checks,1);assert.deepEqual(direct.read(),[0,1,0,[]]);
 await assert.rejects(I.prepareRoute418(counted,{...direct,cached:[entry],valid:()=>false}));
 assert.equal(checks,1);
 assert.equal(await I.prepareRoute418(item,o),true);
 assert.equal(await I.prepareRoute418(item,o),'hit');
 assert.equal(await I.prepareTower418(tower,o),true);
 assert.equal(await I.prepareTower418(tower,{...o,idle:report}),'hit');
 assert.equal(await I.prepareTower418(tower,{...o,plans}),'hit');
 assert.deepEqual(o.read(),[2,3,2,['pcpRoute176v026','pcpTower418']]);
 for(const [fn,job] of [[I.prepareTower418,tower],[I.prepareRoute418,item]]){
  const t=opts(),q=fn(job,t);
  await new Promise(ok=>setImmediate(ok));t.stop();
  await assert.rejects(q);
  assert.deepEqual(t.read(),[1,0,1,[]]);
  const invalid=opts();let checks=0;
  await assert.rejects(fn(job,{...invalid,valid:()=>++checks<=1}));
  assert.equal(invalid.read()[1],0);
 }
 console.log('PASS idle418 routes, tower, weekly isolation, swapped fields, stale workers and live roster');
})().catch(e=>{console.error(e);process.exitCode=1});
