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
 const c={PCP,PCC,PCFarm150:F,now:day,mapActions:{home:r=>log.push("home:"+r)},pending105:null,saveSnapshot:s,pilot7:null,Date:class extends Date{static now(){return c.now}},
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
  const d=F.plan162(sample,101,day,obj==='auto'?30:60);
  const {c,start,tick,dest,s}=pilot();start(obj,sample);
  assert.deepEqual([...c.pilot7.lines],[100,100,96,89,83,80]);
  await tick(0);assert.deepEqual(dest,[d.a.ch]);
  const split=d.minutes;
  await tick(split-1);assert.equal(dest.length,1);
  c.stone=true;await tick(split);assert.equal(dest.length,1);c.stone=false;
  c.wildLock=true;await tick(split+1);assert.equal(dest.length,1);c.wildLock=null;
  await tick(split+2);assert.deepEqual(dest,[d.a.ch,d.b.ch]);
  s.seed.id++;await tick(68);assert(!c.pilot7.on);assert.equal(dest.length,2);
 }
 const expiry=pilot();expiry.start('auto',sample);await expiry.tick(481);assert.equal(expiry.log.at(-1),'home:挂机计时结束');
 const stopped=pilot();stopped.start('auto',sample);stopped.c.pilotCommand7({action:'stop',owner:PCP.ugOwner(stopped.s)});await stopped.tick(481);assert(!stopped.log.some(v=>v.startsWith('home:')));
 const direct=pilot();direct.start('xp',F.config162({},'kalos'));await direct.tick(0);assert.deepEqual(direct.dest,[101]);
 const champ=pilot();champ.start('xp',F.config162({},'xp'));await champ.tick(0);assert.deepEqual(champ.dest,[29]);
 const smart=F.config162({spent:1000,big:10,rare:10},'smart');
 const build=()=>{
  const t=pilot();
  t.s.mons=[25,1,2,3,4,5,72571,74451,64602,484,382,483,409].map((i,j)=>({u:j+1,i,w:'box',s:true,l:j>=6?100:50,r:5}));
  t.s.team=[1,2,3,4,5,6];t.c.swaps=[];
  t.c.pilotTeam7=async team=>{t.c.swaps.push(team[0].i);if(t.c.fail)return {ok:false,msg:'模拟失败'};t.s.team=team.map(x=>x.u);return {ok:true}};
  return t;
 };
 for(const objective of ['xp','auto','sleep']){
  const {c,start,s,dest,tick}=build();
  const plan=F.smart163(smart,s,day,objective==='auto'?30:60),cut=plan.minutes;
  assert(plan.minutes<60);assert.notEqual(plan.a.id,plan.b.id);
  assert(plan.leads[0].length>=2);assert.equal(plan.leads[0][0].id,plan.a.id);
  const original=s.team.slice(1);start(objective,smart);
  await tick(0);assert.deepEqual(c.swaps,[plan.a.id]);assert.equal(dest.length,0);
  await tick(.2);assert.deepEqual(dest,[plan.a.ch]);assert.deepEqual(s.team.slice(1),original);
  c.stone=true;await tick(cut);assert.equal(c.swaps.length,1);c.stone=false;
  c.wildLock=true;await tick(cut+.2);assert.equal(c.swaps.length,1);c.wildLock=null;
  await tick(cut+.5);assert.deepEqual(c.swaps,[plan.a.id,plan.b.id]);assert.equal(dest.length,1);
  await tick(cut+.7);assert.deepEqual(dest,[plan.a.ch,plan.b.ch]);
  assert.deepEqual(s.team.slice(1),original);
 }
 const fail=build();fail.c.fail=true;fail.start('xp',smart);for(const n of [0,.2,1,2])await fail.tick(n);
 assert(!fail.c.pilot7.on);assert.equal(fail.dest.length,0);assert.equal(fail.c.swaps.length,3);
 const x=build(),first=F.smart163(smart,x.s,day).a.id;
 x.s.mons.find(m=>m.i===first).w='under1';assert(!F.smart163(smart,x.s,day).teams.has(first));
 x.s.mons.find(m=>m.i===first).w='box';x.s.mons[2].i=70031;
 assert(!F.teams163(x.s,PCP.ugDate(day)).has(72571));
 x.s.link={to:'johto',side:'to'};assert.equal(F.smart163(smart,x.s,day),null);
 x.start('xp',smart);await x.tick(0);assert.equal(x.dest.length,0);assert.equal(x.c.swaps.length,0);
 const y=build(),z=build();z.s.mons.forEach(m=>m.u+=150);z.s.team=z.s.team.map(u=>u+150);
 assert(F.smart163(smart,z.s,day).teams.get(first)[0].u>150);assert(F.smart163(smart,y.s,day).teams.get(first)[0].u<150);
 for(let d=0;d<18;d++)for(const h of [12,22]){
    const now=new Date(2026,11,16+d,h).getTime(),o=F.smart163(smart,y.s,now);
    assert(o.leads.every(l=>l.every(q=>o.teams.has(q.id))));
    const direct=F.mix(o.rows,true);
    assert(Math.abs(direct.score-o.score)<.001);
    assert(o.rows.some(q=>q.ch===101&&q.type===o.kalos.type));
 }
 console.log('PASS smart lead and fallback order, owner isolation, two legs, locks, failure and 36 rotations');
 const legacy=pilot();legacy.start('sleep',F.config162({},'history'));await legacy.tick(0);assert.equal(legacy.dest.length,0);
 const income=pilot();income.start('auto',F.config162({},'coin'),['resources']);await income.tick(0);assert.equal(income.dest[0],93);
 console.log('PASS 36 phases, unlocks, five-rank switching, night/auto/xp, stone and shiny interruptions, owner and fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
