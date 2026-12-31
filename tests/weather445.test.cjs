'use strict';
// Offline synthetic state only. The optional rule comparison reads a local original in memory.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');require('../chrome/reminders.js');require('../chrome/save-worker.js');
const data=require('../chrome/data/live.json'),hour=3600000;
const source=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,a);return source.slice(i,j)}
const day=Date.parse('2026-12-22T12:10:00+08:00'),id=PCP.megaIds417[0];
async function read(state,lockOnly){
 let result;
 const run=self.__pcpCreateSaveProcessor({PCP,PCC,postMessage:r=>result=r});
 await run({data:{type:'save',id:1,raw:JSON.stringify(state),lockOnly,active:false}});
 assert.equal(result?.type,'result',result?.message);return result.save;
}
async function counters(){
 const s={trainer:{},lastTick:day,mons:[],team:[],stats:{battles:1},elite:{[id]:{mc:{tries:23,uid:999},cx:{tries:44}},other:{mc:{tries:88}}},adv:{chapter:0,node:0,nodes:[],zone:{id,foe:id,elite:1,mcap:true},battle:{zone:id,enemies:[{id}]}}};
 for(const lock of [false,true]){
   const v=await read(s,lock);
   assert.equal(v.lastTick,day,'the simulation timestamp must survive both projections');
   assert.deepEqual(Object.keys(v.mcTries),[String(id)]);
   assert.equal(v.mcTries[id].tries,23);assert(!v.mcTries[id].uid);
   assert.equal(v.cxTries[id].tries,44);
   const form=64501,base=645;
   const u=await read({...s,elite:{[base]:{cx:{tries:77},cxf:{[base]:{tries:41},[form]:{tries:5}}}},adv:{...s.adv,zone:{id:base,foe:form,chroma:2},battle:{zone:base,enemies:[{id:form}]}}},lock);
   assert.equal(u.cxTries[base].tries,5);assert(!u.mcTries);
   const other=await read({...s,adv:{chapter:0,node:0,nodes:[]}},lock);
   assert(!other.mcTries);assert(!other.lastTick);
 }
}
async function preview(){
 let worker;
 const job={summary:{}},state={lastTick:day,stats:{battles:1}},zone={key:'test',foe:'150'};
 const create=async()=>worker={terminate(){},postMessage(msg){assert.equal(msg.window310,10)}};
 const fx=new Function('PCR','createPCPWorker','away306',
   "const document={hidden:false},search310=null,run685=null,live690=null,LEG={},legCnt=()=>({v:0}),rawSave=()=>saveRaw,saveRaw='{}',saveSequence=1,saveApplied=1;"+
   part('  const bundle677=','  function known677(')+'document.scripts=[{src:bundle677}];'+
   part('  function preview312(','  // A single trusted start')+part('  function replayInput685(','  // Warm returns')+'return preview312')(PCR,create,job);
 fx(job,state,zone);await Promise.resolve();
 worker.onmessage({data:{target:150,start:day-1,elapsed:9000}});
 assert.equal(job.summary.textContent,'等待下一场');
 state.stats.battles++;
 fx(job,state,zone);await Promise.resolve();
 worker.onmessage({data:{target:150,start:day,elapsed:9000}});
 assert.match(job.summary.textContent,/北京时间 12:10 离线.*9秒抓到/);
 const last=worker;
 fx(job,state,zone);await Promise.resolve();
 assert.equal(last,worker,'same battle must not restart the offline worker');
 job.duration={value:'fast'};state.stats.battles++;
 fx(job,state,zone);await Promise.resolve();assert.equal(last,worker,'no cold replay while using warm timing');
}
function official(path){
 const code=fs.readFileSync(path,'utf8');
 const client=require('./client673.cjs').byHash(require('node:crypto').createHash('sha256').update(code).digest('hex'));
 if(client){
   const a=require('../scripts/audit-official569.cjs').loadOfficialBundle(path).win;
   const s=a.Game.reset();s.adv={unlocked:200};
   a.Mega.open=()=>true;a.Game.regionDone=()=>true;a.Mega.found=()=>false;
   return checkWeather(a);
 }
 const range=(a,b)=>{const i=code.indexOf(a),j=code.indexOf(b,i);assert(i>=0&&j>i,a);return code.slice(i,j)};
 const world={a:{Game:{S:{adv:{unlocked:200}},regionDone:()=>true},Mega:{open:()=>true,found:()=>false},STORY:{CHAPTERS:data.raids.map(r=>({name:r.chapter,reg:r.reg}))},CONFIG:{}}};
 const cfg=range('MEGA_CHAPTER:{','},STALL_ROUNDS:')+'}';
 vm.runInNewContext('a.CONFIG={'+cfg+'}',world,{timeout:1000});
 const name=code.match(/chance:\(([\w$]+),([\w$]+)\)=>([\w$]+)\(\1\+"\|"\+\2\)/)?.[3];
 assert(name,'public weather binding');
 const hash=Array.from(code.matchAll(/([\w$]+)=[\w$]+=>\{let [\w$]+=2166136261;[^{}]+?\/4294967296\}/g)).find(x=>x[1]===name)?.[0];
 assert(hash,'public weather function');
 const bind=range('a.MegaChapters=function()',',a.Sfx=');
 vm.runInNewContext('const '+hash+';a.WEATHER={chance:(k,t)=>'+name+'(k+"|"+t)};'+bind,world,{timeout:1000});
 return checkWeather(world.a);
}
function checkWeather(a){
 const api=a.MegaChapters,seen=new Set();
 let count=0;
 for(const rule of api.RAIDS){
   const rec=data.raids.find(r=>r.key===rule.key);
   assert(rec&&rec.mega===rule.mega);assert.equal(rec.when,rule.when??null);
   assert.deepEqual(rec.at,Array.from(rule.at));
   const ch=api.chapterOf(rule.key),s=a.Game.S;
   for(const dry of [0,8,9,10,28,29,30,90,120,230]){
     s.mega={r:{[rule.key]:44},dry:{[rule.key]:{n:dry,s:dry}}};
     const c=PCP.chapterOdds441(rec,s.mega,data);
     for(const [field,sh] of [['n',false],['s',true]])if(c[field])assert.equal(c[field].rate,api.gemChance(rule.key,sh));
   }
   if(!rule.when)continue;
   for(let h=0;h<336;h++){
     const t=day+h*hour,slot=Math.floor(t/hour),active=PCP.nextMegaHour(rule.key,t)===slot*hour;
     const wx=api.weatherAt({ch,name:rule.at[0]},slot);
     assert.equal(wx,active?rule.when:null);
     assert.equal(api.weatherAt({ch,name:'other'},slot),null);
     if(wx)seen.add(rule.key);
     count++;
   }
 }
 assert.equal(seen.size,9);
 console.log('PASS local official weather',count,'hourly comparisons plus all 10 bosses, drops and route gates');
}
(async()=>{
 if(process.argv[2])official(process.argv[2]);
 await counters();await preview();
 const fx=new Function('PCP','PCR',part('  function legBuff(','  // Count only observed')+part('  function encounter201(','  function legNote(')+part('  function catchOdds305(','  function legLines(')+';return {encounter201,legCnt,bossWindow445}')(PCP,PCR);
 const weekly={adv:{zone:{id,foe:id,elite:1,mcap:true}},lastTick:day,mcTries:{[id]:{tries:23}},legTries:{[id]:44}};
 const z=fx.encounter201(weekly);
 assert.equal(fx.legCnt(weekly,z).v,23);
 assert.notEqual(z.key,fx.encounter201({adv:{zone:{id,foe:id,elite:1}}}).key);
 const current={day:PCP.ugDate(day),mega:id};
 for(const [time,end] of [['2026-12-22T12:10:00+08:00','07:00'],['2026-07-21T12:10:00+08:00','06:00']]){
   const now=Date.parse(time);
   const x=fx.bossWindow445({...weekly,lastTick:now},null,now,{day:PCP.ugDate(now),mega:id});
   assert.equal(x.label,'结束');assert.equal(PCR.HM(x.end),end);assert(x.end>now);
   assert(fx.bossWindow445({...weekly,lastTick:now},null,x.end,null).stale);
 }
 assert(fx.bossWindow445(weekly,null,day,{...current,mega:PCP.megaIds417[1]}).stale);
 assert(fx.bossWindow445(weekly,null,day+7*24*hour,null).stale);
 const daily={adv:{event:{reg:'kanto',date:PCP.ugDate(day)},battle:{raid:true}}};
 assert(!fx.bossWindow445(daily,null,day).stale);assert(fx.bossWindow445(daily,null,day+24*hour).stale);
 daily.adv.event.date='fete15';assert(!fx.bossWindow445(daily,null,day).end);
 for(const rule of data.raids){
   const key=rule.key,t=PCP.nextMegaHour(key,day)+60000;
   const st={adv:{zone:{mch:key},battle:{megaRaid:key,enemies:[{id:rule.mega}]}},lastTick:t};
   const w=fx.bossWindow445(st,rule,t);
   assert.equal(w.end,PCP.raidEnd445(key,t));assert(w.end>=Math.floor(t/hour)*hour+hour);assert(!w.stale);
   assert(fx.bossWindow445(st,rule,w.end).stale);
   assert(fx.bossWindow445({...st,lastTick:w.end},rule,w.end).stale);
   st.adv.zone.mch='other';assert(fx.bossWindow445(st,rule,t).stale);
 }
 for(const bad of [-1,'29',1.2,NaN])assert.equal(PCP.chapterOdds441(data.raids[0],{dry:{[data.raids[0].key]:{n:bad}}},data),null);
 console.log('PASS #59 #77 lock/full, active form, map/weather transitions, daily, weekly, stale and wrong boss');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
