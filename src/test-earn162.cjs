'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;
for(const f of ['core','calc','farm150'])require('./'+f+'.js');
const F=PCFarm150,day=new Date(2026,11,16,12).getTime(),ms=60000;
const game=fs.readFileSync(__dirname+'/game.js','utf8');
function part(a,b){
 const i=game.indexOf(a),j=game.indexOf(b,i+1);
 assert(i>=0&&j>i);
 return game.slice(i,j);
}
const real=require('./data/live.json'),wild=require('./data/wild.json');
for(const r of F.maps){
  const target=F.chapter162(r.ch);
  assert.equal(target.reg,real.ch[r.ch][1]);assert.equal(target.label,real.ch[r.ch][0]);
}
const code=part('async function travelToChapter(','const PANEL_IDS=')+part('async function dispatch83','// Queue order wins')+part('async function pilotTick7','let travelling=false;');
function pilot(){
 const s={seed:{id:10,since:17},story:{chapter:83,unlocked:101},mons:[],team:[],mega:{}};
 const log=[],dest=[];
 const c={PCP,PCC,PCFarm150:F,now:day,saveSnapshot:s,pilot7:null,Date:class extends Date{static now(){return c.now}},
  navigator:{onLine:true},document:{hidden:false,querySelector:()=>null},window:{},paused:false,pureAFK:false,wildFresh:()=>true,tabOwner:{tick:()=>true},
  pilotLast7:0,pilotAuto7:0,pilotUntil7:0,pilotBusy7:false,pilotLive7:()=>!!c.pilot7?.on,pilotReady7:()=>true,pilotSend7(){},pilotSave7(){},
  pilotNote7:n=>log.push(n),pilotStop7:n=>{c.pilot7.on=false;log.push(n)},conflict103:()=>false,stoneBusy106:()=>!!c.stone,
  owner8:0,wildData:wild,wildLock:null,wildLockRec:null,hunt:null,AUTO:{},gap83:()=>!c.wildLock,queuedRaid87:async()=>false,
  parsedSave:()=>({adv:s.story}),offerSave(){},rawSave:()=>JSON.stringify({adv:s.story}),routeId106:1,
  performance,fr:null,dead:()=>false,routeFree106:()=>true,travelling:false,autoTake:()=>true,autoFree:()=>{},wlWaitDom:async f=>f(),stoneMeter108:{moved(){}},
  wlClickMapChapter:async(i,reg,kind,valid)=>{assert(valid());assert.equal(kind,'switch');assert.equal(reg,real.ch[i][1]);dest.push(i);s.story.chapter=i;return {ok:true}}};
 vm.runInNewContext(code,c);
 const start=(obj,input,tasks=['xp'])=>c.pilotCommand7({objective:obj,action:'start',owner:PCP.ugOwner(s),hours:8,tasks,minutes:30,earn162:input,rotate:true,lines:[100,100,100,100,100,100]});
 const tick=async n=>{c.now=day+n*ms;await c.pilotTick7();assert(!log.some(x=>x.includes('同步或计算未完成')),log.join(' '))};
 return {s,c,start,tick,log,dest};
}
(async()=>{
 for(let d=0;d<18;d++)for(const h of [12,22]){
   const now=new Date(2026,11,16+d,h).getTime();
   for(const limit of [12,13,83,100,101])for(const mode of Object.keys(F.modes162)){
     const q=F.config162({spent:1000,big:10,rare:10,phase:12},mode);
     const p=F.plan162(q,limit,now);
     if(mode==='history'||limit<13){assert.equal(p,null);continue}
     assert(p.a.ch<=limit&&p.b.ch<=limit&&p.h===h);
     if(limit===101)assert.equal(p.kalos.day,F.cycleDay(PCP.ugDate(now)));
     if(mode==='single')assert.equal(p.a,p.rows[0]);
     if(mode==='coin')assert(p.rows.every(x=>x.coins<=p.a.coins));
     if(mode==='xp')assert(p.rows.every(x=>x.ready<=p.a.ready));
     assert.equal(F.plan162(q,limit,now),p);
   }
 }
 const sample=F.config162({spent:1000,big:10,rare:10,level:80},'split');
 const d=F.plan162(sample,101,day);
 assert.notEqual(d.a.ch,d.b.ch);
 assert(F.config162({spent:1,back:2}).invalid);
 for(const obj of ['xp','sleep','auto']){
  const {c,start,tick,dest,s}=pilot();start(obj,sample);
  assert.deepEqual([...c.pilot7.lines],[100,100,96,89,83,80]);
  await tick(0);assert.deepEqual(dest,[d.a.ch]);
  const split=d.minutes*(obj==='auto'?.5:1);
  await tick(split-1);assert.equal(dest.length,1);
  c.stone=true;await tick(split);assert.equal(dest.length,1);c.stone=false;
  c.wildLock=true;await tick(split+1);assert.equal(dest.length,1);c.wildLock=null;
  await tick(split+2);assert.deepEqual(dest,[d.a.ch,d.b.ch]);
  s.seed.id++;await tick(68);assert(!c.pilot7.on);assert.equal(dest.length,2);
 }
 const direct=pilot();direct.start('xp',F.config162({},'kalos'));await direct.tick(0);assert.deepEqual(direct.dest,[101]);
 const champ=pilot();champ.start('xp',F.config162({},'xp'));await champ.tick(0);assert.deepEqual(champ.dest,[29]);
 const legacy=pilot();legacy.start('sleep',F.config162({},'history'));await legacy.tick(0);assert.equal(legacy.dest.length,0);
 const income=pilot();income.start('auto',F.config162({},'coin'),['resources']);await income.tick(0);assert.equal(income.dest[0],93);
 console.log('PASS 36 phases, unlocks, five-rank switching, night/auto/xp, stone and shiny interruptions, owner and fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
