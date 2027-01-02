'use strict';
// Offline, synthetic saves. The optional input is the unmodified public client.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const D=require('../chrome/data/rewards.json');
const client=process.argv[2]?require('./client673.cjs').client(process.argv[2]):null;
const week='2026-12-28',ver=client?.version||'0.6.351',build=client?.build??'ab134b0fa7';
const sample={seed:{id:1,since:2},story:{chapter:1,unlocked:1},mons:[],dexShiny:[]};
function pick(ids,extra={},p={},version=ver){
  const d={...D,by:{...D.by,kanto:{...D.by.kanto,eggs:ids}}};
  return PCP.rewards174({...sample,...extra},p,d,week,version);
}
const history={dexShiny:[3,4]};
for(const v of ['0.6.351','0.6.353','0.6.354','0.6.40','0.6.401','0.6.41','0.6.42','0.6.421'])assert.equal(pick([1,4,7],history,{},v)[0].size,1,v+' history');
for(const v of ['0.6.35','0.6.352','0.6.355',''])assert.equal(PCP.towerHistory174(v),false);
for(const [hash,version,tag] of [['a01ad7ce1a','0.6.351'],['a8d6877e98','0.6.353'],['a1d85fb417','0.6.354','94ea9c5723'],
    ['89f6c77a6f','0.6.40','4e68b45bee'],['279cf4dacc','0.6.40','4e68b45bee'],['95b6422fe0','0.6.401','facbf5cb7b'],
    ['b24eef4629','0.6.41','8d943327fc'],['5af94fde34','0.6.42'],['f69a4c4cb9','0.6.421','7f173c6f82']]){
  for(const other of ['8d943327fc','7f173c6f82']){
    if(tag===other)continue;
    const wrong=PCP.auditClient558('/bundle/app.'+hash+'.js',other);
    assert(!wrong.known&&!wrong.rewardsAllowed&&!wrong.oddsKnown,'mismatched '+hash+' / '+other);
  }
  const src='/bundle/app.'+hash+'.js?new';
  const a=PCP.auditClient558(src,tag||'unverified');
  if(tag){
    const mixed=PCP.auditClient558(src,'unverified');
    assert(!mixed.known&&!mixed.oddsKnown&&!mixed.rewardsAllowed,'mixed build '+hash);
  }
  assert.equal(a.version,version);
  assert(a.rewardsAllowed&&a.oddsKnown&&!a.solo252);
  assert(!PCP.auditClient558('/bundle/app.'+hash+'1.js','fcec65bbe0').rewardsAllowed);
}
assert.equal(pick([1,4,7],history)[0].size,1,'evolved, traded-away shiny still counts');
assert.equal(pick([1,4,7],history)[0].id,7);
assert.equal(pick([1,4,7],history,{},'0.6.35')[0].size,3);
assert.equal(pick([1,4,7],{seenShiny:[1,4,7]})[0].size,3);
assert.equal(pick([1,4,7],{dexShiny:[70031,4]})[0].id,7);
assert.equal(pick([1,201],{dexShiny:[20104]})[0].id,1);
assert.equal(pick([1,4],{dexShiny:[3,4]})[0].id,1,'prefer missing species after all families');
assert.equal(pick([1,4],{towerInput:{to:'johto'},mons:[{i:1,s:1,towerRegion:'johto'}]})[0].id,4);
assert.equal(pick([1,4],{}, {trades:[[1,'johto']]})[0].id,4);
assert.equal(pick([1,4],{mons:[{i:1,s:0}]})[0].size,2);
assert.equal(pick([1,4],{eggServer:true}),null);
assert.equal(pick([1,4],{dexShiny:null}),null);
const fifo=pick([1,4,7],history,{eggs:[{w:'2026-12-21',f:80},{w:week,f:150}]});
assert.deepEqual(fifo.map(x=>x.waiting),[true,true,false,false]);
assert.deepEqual(fifo.slice(0,3).map(x=>x.chainId),[7,1,4]);
const capped=pick([1,132],{dexShiny:[1,132],mons:[132,132,1].map(i=>({i,s:1}))});
assert.equal(capped[0].size,1);
assert.equal(capped[0].id,1);
assert.equal(pick([],history)[0].id,25);
const audit=PCP.auditClient558('/bundle/app.'+(client?.hash.slice(0,10)||'a01ad7ce1a')+'.js?test');
assert.equal(audit.version,ver);
assert(audit.rewardsAllowed&&audit.oddsKnown&&audit.known);
const tag=PCP.auditClient558('',build);
if(build)assert.equal(tag.version,ver);
else assert(!tag.known,'an absent bootstrap tag must not identify 0.6.42');
assert(!tag.rewardsAllowed&&!tag.oddsKnown);
for(const b of ['8d943327fc','7f173c6f82','future']){
  const only=PCP.auditClient558('',b);
  assert(!only.rewardsAllowed&&!only.oddsKnown);
  assert.equal(only.known,b!=='future');
  assert.equal(PCP.auditClient558('/bundle/app.future.js',b).known,false);
}
assert.deepEqual(PCP.clientRules('0.6.422'),{});
assert(Object.isFrozen(PCP.clientRules('0.6.421')));
const bad=PCP.auditClient558('/bundle/app.future.js',build);
assert(!bad.known&&!bad.oddsKnown&&!bad.rewardsAllowed);
console.log('PASS PLAN653',ver,'/ legacy / unknown / server, history, regions, capacity and queue');

async function compare(file){
  const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
  const G=A.Game,T=A.Tower,regions=A.STORY.REGIONS.filter(r=>r.dex&&r.key);
  const ids=Object.values(D.by).flatMap(r=>r.eggs);
  const mark=values=>Object.fromEntries(values.map(i=>[i,{shiny:true}]));
  let cases=0,draws=0;
  async function run(label,{chapter=101,open=regions.map(r=>r.key),link=null,have=[],history=[],trades=[],pen=[],under=[],seen=[]}={}){
    const s=G.reset(),eggs=[{w:'2026-12-21',f:150},...[80,150,200].map(f=>({w:week,f}))];
    let uid=1;
    const mon=item=>{const [id,reg='kanto']=Array.isArray(item)?item:[item];return {id,uid:uid++,level:25,shiny:true,reg,xp:0}};
    Object.assign(s,{trainer:{...s.trainer,id:10+cases,since:2},adv:{chapter,unlocked:chapter,badges:[]},
      link,travel:{to:open},mons:have.map(mon),dex:mark(history),seenShiny:mark(seen),
      tower:{eggs:eggs.slice()},worldOuts:trades.map(x=>({mon:mon(x)})),
      pension:{mons:pen.map(x=>({mon:mon(x)})),eggs:[]},under:{slots:[{mons:under.map(mon)}]}});
    for(const r of regions)r.open=open.includes(r.key);
    const predict=()=>PCP.rewards174(PCP.slim(s),{eggs:s.tower.eggs,trades:G.tradingMons().map(m=>[m.id,m.reg])},D,week,ver);
    const seq=predict();
    for(const [i,egg] of eggs.entries()){
      const pool=Array.from(T.eggList()),key=egg.w+':'+egg.f;
      const expected=pool[Math.floor(G.fixedRoll('tower',key)*pool.length)];
      const head=predict()[0];
      assert.deepEqual([head.size,head.id],[pool.length,expected],label+' pool '+i);
      if(seq[i].chainId!=null)assert.deepEqual([seq[i].chainSize,seq[i].chainId],[pool.length,expected],label+' FIFO '+i);
      const receipt=await T.openEgg();
      assert.equal(receipt?.mon?.id??receipt?.id,expected,label+' open '+i);
      draws++;
    }
    cases++;
  }
  for(const chapter of [0,14,30,31,48,65,83,101])await run('chapter '+chapter,{chapter,open:regions.filter(r=>D.by[r.key].first<=chapter).map(r=>r.key)});
  await run('prior evolution',{history:[3,4,7,20101,70031,71001,67001,17201,384],seen:ids});
  await run('no missing family',{history:ids.map(i=>D.kids[i]?.[0]??i)});
  await run('history complete',{history:ids,have:[20101,70031,17201,71001]});
  await run('mixed ownership',{link:{to:'johto',side:'from'},have:[[152,'kanto'],[25,'kanto2'],[20121,'johto']],pen:[70031,5],under:[10,11,12],trades:[17201,6,709,71001]});
  await run('last two',{history:ids.slice(2),have:ids.slice(2,18)});
  await run('only duplicates',{chapter:0,open:['kanto'],history:ids,have:D.by.kanto.eggs});
  await run('full Kanto',{chapter:0,open:['kanto'],history:ids,have:D.by.kanto.eggs.flatMap(id=>[id,id])});
  for(let k=0;k<12;k++){
    const subset=n=>ids.filter((id,j)=>(j*7+k*5+n)%13<n);
    await run('mixed '+k,{history:subset(k+1),have:subset(3).map((id,i)=>[id,i%2?'johto':'kanto']),
      trades:subset(1),link:k%2?{to:'johto',side:'to'}:null});
  }
  console.log('PASS PLAN653 official',ver,cases,'saves',draws,'tower egg lists + game receipts');
}
if(process.argv[2])compare(process.argv[2]).catch(e=>{console.error(e.stack);process.exitCode=1});
