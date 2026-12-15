// node src/test-perf108.cjs chrome [base110]
// Baseline and candidate run in independent processes with identical local game data.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
if(process.argv[2]!=='--child'){
  const run=(d,mode)=>JSON.parse(execFileSync(process.execPath,[__filename,'--child',path.resolve(d),mode],{encoding:'utf8',timeout:120000}));
  const before=process.argv[3]?run(process.argv[3],'before'):null;
  const after=run(process.argv[2]||path.resolve(__dirname,'../chrome'),'after');
  if(before)assert.deepEqual(after.result,before.result);
  console.log(JSON.stringify({equal:before?true:'baseline not supplied',before:before?.ms,after:after.ms,holdouts:after.result.holdouts.length,interruptedAndRetried:true}));
  return;
}
const dir=process.argv[3],after=process.argv[4]==='after';
global.self=global;
global.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f}));
global.postMessage=()=>{};importScripts('worker.js');
const D={};for(const k of ['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story'])D[k]=require(path.join(dir,'data',k+'.json'));
PCJ.setData(D);
const ids=Array.from({length:721},(_,i)=>i+1);
const job=ch=>({k:'story',target:{...D.story.chapters[ch].gyms[0],ch}});
const snap=ch=>({seed:{id:123,since:10},mons:ids.map(i=>({u:i,i,l:25+i%15,r:0,s:0,w:'box'})),story:{unlocked:ch,chapter:ch,badges:[]},training:{autoSwitch:true},team:[3,6,9,65,68,143],dexCaught:ids,dexShiny:ids.slice(0,100)});
const result={holdouts:[]},ms=[];
const normalized=r=>{const {scope,...out}=r;return JSON.parse(JSON.stringify(out))};
let trials=0,replay=0;
const verify=PCC.verifyStory,clone=structuredClone;
global.structuredClone=x=>{if(x.adv?.nodes?.[0]?.type==='gym')trials++;return clone(x)};
PCC.verifyStory=(...a)=>{const t=performance.now();try{return verify(...a)}finally{replay+=performance.now()-t}};
for(const ch of [39,38]){
  const j=job(ch),s=snap(ch);
  PCC.storyCacheClear();trials=replay=0;
  PCJ.setDeadline(Date.now()+28000);
  const start=performance.now(),r=PCJ.run(j,s,'v1'),cold=performance.now()-start;
  assert.ok(!r.err&&!r.budgetLimited&&r.recLevel?.verified,JSON.stringify(r.err));
  const first=normalized(r);
  result[ch]={plan:first,trials};
  if(after)r.recTeam[0].i=-1;
  const t=performance.now(),warm=PCJ.run(j,s,'v1'),hot=performance.now()-t;
  assert.deepEqual(normalized(warm),first);assert.equal(trials,result[ch].trials);
  ms.push({ch,cold:Math.round(cold),replay:Math.round(replay),hot:+hot.toFixed(2),trials});
}
PCJ.setDeadline(0);
for(const ch of [0,4,17,38,39,42,56,72,90]){
  if(!D.story.chapters[ch]?.gyms[0])continue;
  const s=snap(ch),j=job(ch);
  for(const auto of [false,true]){
    const mons=[132,3,6,9,65,248].map((id,k)=>({...s.mons[id-1],s:k%2,r:k%3,b:['tackle']}));
    const levels=mons.map((m,i)=>Math.max(...j.target.team.map(t=>t[1]))+i-5);
    const r=verify(j.target,s,mons,levels,auto,.8,{n:20,offset:91100});
    assert.ok(r?.n===20);
    result.holdouts.push({ch,auto,r});
  }
}
if(after){
  const s=snap(39),j=job(39),key=(x,b=j)=>PCJ.keyOf(b,x,PCC.shinyCtx(x),'v1');
  const current=key(s);
  for(const x of [{...s,seed:{...s.seed,id:1004}},{...s,dexCaught:[2]},{...s,dexShiny:[]},{...s,team:[3]},{...s,training:{autoSwitch:false}}]){
    assert.notEqual(key(x),current);
    assert.notEqual(PCC.storyRoster(x).scope,PCC.storyRoster(s).scope);
  }
  assert.notEqual(key(s,{...j,gate:.95}),current);
  assert.notEqual(key(s,{...j,target:{...j.target,ch:99}}),current);
  const G=vm.runInThisContext('giantEngine.Game'),fields=['statsOf','maxHp','curHp','minPower','learnOf','moveAcc','movePower'];
  const original=fields.map(k=>G[k]),random=Math.random;
  PCC.storyCacheClear();trials=0;
  PCJ.setDeadline(Date.now()-1);
  assert.ok(PCJ.run(j,s,'v1').budgetLimited);assert.equal(trials,0);
  // Advance a synthetic clock while the sandbox is replaying the first team.
  const realNow=Date.now;
  try{
    PCJ.setDeadline(realNow()+29000);
    Date.now=()=>realNow()+(trials>=8?31000:0);
    const late=PCJ.run(j,s,'v1');
    assert.ok(late.budgetLimited&&late.err&&!late.recTeam);assert.equal(trials,8);
  }finally{Date.now=realNow;PCJ.setDeadline(0)}
  fields.forEach((k,i)=>assert.equal(G[k],original[i]));assert.equal(Math.random,random);
  trials=0;
  PCJ.setCancel(()=>trials>=8);
  const aborted=PCJ.run(j,s,'v1');
  assert.ok(aborted.err&&aborted.cancelled);assert.equal(trials,8);
  fields.forEach((k,i)=>assert.equal(G[k],original[i]));assert.equal(Math.random,random);
  PCJ.setCancel(null);trials=0;
  const retry=PCJ.run(j,s,'v1');
  assert.deepEqual(normalized(retry),result[39].plan);assert.equal(trials,result[39].trials);
}
console.log(JSON.stringify({result,ms}));
