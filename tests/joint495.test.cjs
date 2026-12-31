'use strict';
// node tests/joint495.test.cjs [previous archive]
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const eager='const win=wr.search(worldPool,null,[],true);';
const lazy='const win=reused?null:wr.search(worldPool,null,[],true);';
const {makeStorage,makeClock,createEnv,makeSnap,DATA,DAY}=require('./candy493.fixture.cjs');
const env=createEnv(makeStorage(),makeClock()),now=env.PCGraduate;
// VX495 skips a world search when only the selected training combination
// changed. Keep all later catalog, payment and eligibility rules identical.
const src=fs.readFileSync(path.join(__dirname,'../chrome/graduation403.js'),'utf8');
assert.equal(src.split(lazy).length,2);
const old=process.argv[2]?fs.readFileSync(path.join(process.argv[2],'chrome/graduation403.js'),'utf8'):src.replace(lazy,eager);
vm.runInContext(old,env);
const before=env.PCGraduate;
const F=env.PCF,run=F.run;
let calls=0;
F.run=(...args)=>{calls++;return run(...args)};
// A camp batch returns one outcome per trial. Counting only F.run would
// miss all work on the current worker, so measure both entry points.
const makeBatch=F.campBatch637;
F.campBatch637=(...args)=>{
  const batch=makeBatch(...args);
  return (...team)=>{const floors=batch(...team);calls+=floors.length;return floors};
};
function measure(G,job){
  calls=0;
  const start=performance.now(),res=G.candy(job,DATA);
  return {res,calls,elapsed:performance.now()-start};
}
const compare=(first,second)=>{
  const a=structuredClone(first),b=structuredClone(second);
  delete a.simulations;delete b.simulations;
  assert.deepEqual(a,b);
};
const normal={kind:'candy',day:DAY,arg:'normal',used:0,left:2,snap:makeSnap()};
const fresh=measure(before,normal),fixed=measure(now,normal);
compare(fresh.res,fixed.res);assert.equal(fresh.calls,fixed.calls);
const search440=fresh.res.search440;
const picks=['638:1','376:0'];
const joint={...normal,search440,picks};
const a=measure(before,joint),b=measure(now,joint);
assert(a.res.choice440&&a.res.chosen?.after);
compare(a.res,b.res);
assert.deepEqual(structuredClone(a.res.chosen),structuredClone(fixed.res.chosen||now.candy({...normal,picks},DATA).chosen));
assert(a.calls>0&&b.calls>0&&b.calls<=a.calls*.8);
const variants=[
  {picks:['638:1']},{picks:[...picks,'149:1']},{picks:['99999:1']},{picks:['483:1','483:0']},
  {picks:['638:0','638:1']},{picks:['74481:1']},{includeFuture:true},{left:0},
  {held:[search440.team[0]]},{search440:{...search440,team:search440.team.map(()=>'-')}},
  {search440:{...search440,pool:[...search440.pool,'missing']}},{deep:true}
];
for(const change of variants){
  const row={...joint,...change},x=measure(before,row),y=measure(now,row);
  compare(x.res,y.res);
  if(!x.res.choice440)assert.equal(x.calls,y.calls);
}
const times=[[],[]];
for(let i=0;i<7;i++)for(const j of i%2?[0,1]:[1,0]){
  const x=measure(j?now:before,joint);compare(x.res,b.res);times[j].push(x.elapsed);
}
console.log('PASS 12 variants, full and selected, runs',fresh.calls,fixed.calls,'selected',a.calls,b.calls,
  'teams',a.res.simulations,b.res.simulations,'median ms',...times.map(t=>t.sort((x,y)=>x-y)[3].toFixed(2)));
