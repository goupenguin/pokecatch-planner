'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core.js');
const w=require('./data/wild.json'),source=fs.readFileSync(__dirname+'/game.js','utf8');
function fixture(file){
 const code=file.slice(file.indexOf('function slotsFree182()'),file.indexOf('casinoBatch164=s=>pilot7'));
 const s={seed:{id:45,since:123},wildN:7964,rst:{why:'传说区域'},story:{unlocked:101}};
 let raw='',reads=0;
 const ctx={PCP,saveSnapshot:s,saveObject:{},saveApplied:5,saveSequence:6,saveRaw:'old',ugRead205:null,rawSave:()=>raw,
 JSON:{parse(v){reads++;return JSON.parse(v)}},WL_MARGIN:12,wildLock:{seed:'123:45',at:9299,nm:'Route 1',ci:0,part:1},
 wildNav:false,hunt:false,huntBusy:false,wildPending84:false,paused:false,dead:()=>false,wlFindCh:i=>w.ch.find(ch=>ch.i===i),
 wildLockRec:{status:'free',left:1336,wait:1333,guide:{state:'activity',why:'传说区域'},yieldAR:false,action:'none'}};
 ctx.window=ctx;vm.runInNewContext(code,ctx);
 const sample=(left,id=45,shiny=false)=>JSON.stringify({trainer:{since:123,id},adv:{zone:{id:716},battle:{enemies:[{shiny}]}},wildN:9300-left,mons:Array(721).fill({uid:10,level:100,rank:5})});
 return {ctx,sample,check(v){raw=v;return ctx.undergroundFree204()},reads:()=>reads};
}
const {ctx,sample,check}=fixture(source);
assert(check(sample(1336)));assert(check(sample(1335)));assert(!check(sample(1336,47)));
assert(check(sample(1336,45,true))); // zone boss is not a fleeting wild encounter
const wild=JSON.parse(sample(1336,45,true));delete wild.adv.zone;wild.adv.battle.kind='wild';assert(!check(JSON.stringify(wild)));assert(!check('{'));assert(!check(''));
assert(check(sample(16)));assert(!check(sample(15)));assert(!check(sample(0)));
for(const state of ['takeover','sync31','drift_pause','encountered','expired']){
 ctx.wildLockRec.status=state;assert(!check(sample(1336)),state);
}
ctx.wildLockRec.status='free';ctx.wildLockRec.guide={state:'unknown',inactiveRoute:true};
assert(check(sample(1336)));
for(const key of ['wildNav','wildPending84','hunt','huntBusy','paused']){
 ctx[key]=true;assert(!check(sample(1336)));ctx[key]=false;
}
ctx.wildLock.nm='missing';assert(!check(sample(1336)));
console.log('PASS live distance, counters, owner, temporary closure, malformed saves, interruption');
if(process.argv[2]){
 const cases=[fs.readFileSync(process.argv[2],'utf8'),source],times=[[],[]];
 for(let n=0;n<10;n++)for(let j of [n%2,1-n%2]){
  const f=fixture(cases[j]),a=f.sample(1336),b=a+' ',t=process.cpuUsage();
  for(let k=0;k<240;k++)assert(f.check(Math.floor(k/8)%2?a:b));
  const d=process.cpuUsage(t);assert.equal(f.reads(),j?30:240);
  if(n>1)times[j].push((d.user+d.system)/1000);
 }
 console.log(times.map(row=>row.sort((a,b)=>a-b)));
}
