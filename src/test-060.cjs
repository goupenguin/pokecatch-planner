// No account or real save required. Run with node src/test-060.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
for(const name of ['core','calc','compute','bloc','cf'])require('./'+name);
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','story','farm'].map(name=>[name,require('./data/'+name+'.json')]));
PCJ.setData(data);PCJ.setLate();
const ids=[643,644,384,25,145,144,1,7,4,249,250,243];
const raw={trainer:{id:22,since:17},adv:{unlocked:101,badges:['Maître Kalos']},
  mons:ids.map((id,i)=>({id,uid:'abc'+i,level:96,rank:4,shiny:true})),
  under:{best:200,extra:3,day:PCP.ugDate(),sent:9,slots:[],used:{},next:["flooded","volcanic","crystal","dark"]}};
const snap=PCP.slim(raw),sh=PCC.shinyCtx(snap),team=snap.mons.slice(0,3);
const input=(job,s=snap)=>PCJ.keyOf(job,s,PCC.shinyCtx(s),'v60');
const lv={k:'lv',goal:'boss:144'},cur={k:'cur',theme:'flooded',uids:team.map(m=>m.u)};
assert.notEqual(input(lv),input(lv,{...snap,bossWeather:{144:'rain'}}));
const banned=structuredClone(snap);banned.mons[0].b=['tackle'];
assert.notEqual(input(lv),input(lv,banned));
assert.notEqual(input(cur),input({...cur,preview:true}));
assert.notEqual(input({k:'ugday'}),input({k:'ugday',routeOnly:true}));
const sig=s=>PCP.eventSignature(s,'candy');
assert.notEqual(sig(snap),sig(banned));
assert.notEqual(sig(snap),sig({...snap,story:{unlocked:1}}));
assert.notEqual(sig(snap),sig({...snap,seed:{since:888,id:20}}));
assert.equal(sig(snap),sig({...snap,mons:snap.mons.map(m=>({...m,x:50}))}));
assert.equal(sig(snap),sig({...snap,money:999999,mons:snap.mons.map(m=>({...m,x:(m.x||0)+17}))}));
assert.equal(PCP.candyStamp150({...snap,mons:snap.mons.map((m,i)=>({...m,w:i<6?'team':'box'}))},snap.mons.slice(0,6).map(m=>m.u))!=null,true);
const samples=[];
PCC.ugDepthFast('flooded',team,sh,1,16,5,samples);
const larger=[-1],mean=PCC.ugDepthFast('flooded',team,sh,1,64,5,larger);
assert.deepEqual(larger.slice(1,17),samples);
assert.equal(larger.length,65);
const repeat=[];assert.equal(PCC.ugDepthFast('flooded',team,sh,1,64,5,repeat),mean);
assert.deepEqual(repeat,larger.slice(1));
const warm=PCJ.run({k:'ugday',routeOnly:true},snap,'60');
assert.equal(warm.route.length,1);assert(!warm.train);
const full=PCJ.run({k:'ugday',warm},snap,'60');
assert(full.train&&full.zoneExcl);assert.deepEqual(full.route,warm.route);
const source=file=>fs.readFileSync(__dirname+'/'+file+'.js','utf8');
const ctx=vm.createContext({console,importScripts(){},PCP});ctx.self=ctx;
vm.runInContext(source('farm-worker'),ctx);
const search=vm.runInContext('exactHits',ctx);
let offset;
for(const n of [0,1,2,0]){
 search('empty',n,2,start=>{offset=start;return []});
 assert.equal(offset,n===0?0:n+49999);
}
const events=[],loaded=[];
const worker=vm.createContext({console,setTimeout,clearTimeout,structuredClone,performance,atob,
  postMessage:m=>events.push(m),fetch:async path=>{loaded.push(path);return {ok:true,json:async()=>require('./'+path)}}});
worker.self=worker;worker.importScripts=(...paths)=>paths.forEach(p=>vm.runInContext(source(p.slice(0,-3)),worker));
worker.importScripts('worker.js');
(async()=>{
  const job={k:'boss',bid:144,size:6,rule:PCC.BOSSRULE.legend,noUps:1,splitAlt:1};
  await worker.onmessage({data:{t:'run',id:1,gen:1,base:'data/',snap:structuredClone(snap),ver:'60',jobs:[{job,tag:PCJ.tagOf(job)}]}});
  const r=events.find(e=>e.t==='done')?.res;
  assert(r?.team?.length,r?.err||events.at(-1).err);
  assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(JSON.stringify(PCJ.run(job,snap,'60'))));
  assert(!loaded.some(x=>/ug|story|farm/.test(x)));
  events.length=0;
  await worker.onmessage({data:{t:'run',id:2,gen:1,base:'data/',ver:'60',jobs:[{job:cur,tag:PCJ.tagOf(cur)}]}});
  assert(events.find(e=>e.t==='done')?.res.d>0);
  console.log('PASS event and level cache keys, partial routes, sample reuse, prediction rewind, boss → underground');
})().catch(e=>{console.error(e);process.exitCode=1});

{
  const fixture=PCP.slim({trainer:{id:22,since:11},mons:[{uid:123,id:1,level:100}]});
  const m=fixture.mons[0];
  const path=()=>PCC.tasteRoute(m,fixture.seed,data.live.key,'atk','spa');
  assert.equal(m.td,0);
  assert.deepEqual(path(),{next:{up:'atk',h:'spd'},first:{n:4,up:'spe',fill:25},both:{n:12,up:'atk',fill:16}});
  m.td=1;m.taste={h:'spd',up:{atk:9},n:30};
  assert.equal(path().first.n,3);
  assert.equal(path().both.n,11);
  m.taste={h:'spa',up:{atk:25},n:18};
  assert.equal(path().first.n,0);
  assert.equal(path().first.fill,0);
  delete m.td;
  assert.equal(path().next,undefined);
  assert.equal(PCC.tasteRoute(m,fixture.seed,data.live.key,'atk','atk'),null);
}
