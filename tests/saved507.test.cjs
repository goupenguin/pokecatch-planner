'use strict';
// node tests/saved507.test.cjs [root] [public478-app.js]
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),official=fs.readFileSync(process.argv[3]||path.join(root,'dist/public478-app.js'),'utf8');
assert(official.includes('v0.6.32 ·')&&official.includes('se=9e6,Xe={},da=f=>se+Da(f).mega'));
const start=official.indexOf('function ee(n,I){if(!I||!t.DEX[I.id]'),end=official.indexOf('function fe()',start);
assert(start>0&&end>start);
global.self=global;
for(const f of ['core','calc','compute','raid417'])require(path.join(root,'chrome',f+'.js'));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require(path.join(root,'chrome/data',k+'.json'))]));
PCJ.setData(data);
const C=PCC,P=PCMega417,day=PCP.ugDate(),from='testOwner',uid='f:'+from+':loan';
const copy=vm.runInNewContext(official.slice(start,end)+';ee',{H:(x,y)=>'f:'+x+':'+y,t:{DEX:data.species.sp,isLegend:C.isLegend},r:{MAX_LEVEL:100}});
const mon=copy({uid:from,name:'redact-me'},{u:'loan',id:149,level:110,rank:3,shiny:true});
assert.equal(mon.level,100);assert.equal(copy({uid:from},{u:'bad',id:150}),null);
const mons=[382,70801,365,465,389,134,272,186,184,130].map((id,j)=>({id,uid:'m'+j,rank:5,level:100,shiny:true}));
const team=mons.slice(0,6).map(m=>m.uid),ids=team.slice(0,5).concat(uid);
function sample(id,change=()=>{}){
  const z=id===70181?9000000+id:id;
  const raw=structuredClone({trainer:{id:'test',since:1},adv:{unlocked:101,badges:['Maître Kalos'],zone:{id:z,foe:id}},mons,team,
    eventTeams:{['zone:'+z]:ids},fl:{day,copies:{[uid]:mon},used:{}}});
  change(raw);return PCP.slim(raw);
}
for(const id of [144,70181,73831]){
 const s=sample(id),t=C.zoneTeam164(s),sh=C.shinyCtx(s);
 assert.equal(t.length,6);assert(t[5].borrowed&&t[5].s&&t[5].r===3);
 assert.equal(sh.bonus(t[5]),.1);
 assert(!JSON.stringify(s.zoneCopies507).includes(from));assert(!JSON.stringify(s).includes('redact-me'));
 assert.deepEqual(C.raidIds417(s,id),ids);assert.equal(s.mons.length,10);
 assert(!C.raidPool417({...s,mons:s.mons.concat(t[5])}).some(m=>m.borrowed));
 const job={k:'bossCur',bid:id,uids:t.map(m=>m.u),mode:{elite:0,chroma:0}};
 const key=x=>PCJ.keyOf(job,x,C.shinyCtx(x),'507'),k=key(s);
 const q=PCJ.run(job,s,'507');assert(Number.isFinite(q.win),JSON.stringify(q));
 const changed=sample(id,r=>r.fl.copies[uid].level=42);
 const taste=sample(id,r=>r.fl.copies[uid].taste={h:'spa',up:{atk:25}});
 assert.equal(C.zoneTeam164(taste)[5].taste.up.atk,25);assert.notEqual(k,key(taste));
 const expired=structuredClone(s);expired.zoneCopies507.day='2000-01-01';
 assert.equal(C.zoneTeam164(expired).length,0);assert.notEqual(k,key(expired));
 const switched=sample(id,r=>r.trainer.id='second');
 assert.notEqual(k,key(switched));
 assert.notEqual(k,key(changed));assert.notEqual(C.raidStamp440(s,id),C.raidStamp440(changed,id));
 if(id===73831)assert.notEqual(P.signature(s,id,day),P.signature(changed,id,day));
 else {
   const saved=C.savedZoneEstimate(id,s,sh,[],0);
   assert.equal(saved?.team.length,6);assert.equal(saved.fallback,false);
   assert(Number.isFinite(saved.win));
 }
 for(const change of [r=>delete r.fl,r=>delete r.fl.copies[uid],r=>r.fl.day='2000-01-01',r=>r.fl.used[uid]=true,
  r=>r.fl.used={'f:testOwner:x':1,'f:testOwner:y':1,'f:testOwner:z':1},r=>r.fl.copies[uid].lent.from='other',
  r=>r.fl.copies[uid].id=150,r=>r.fl.copies[uid].level=101,r=>r.adv.unlocked=1]){
   const bad=sample(id,change);assert.equal(C.zoneTeam164(bad).length,0);assert.notEqual(key(bad),k);
   assert.equal(C.savedZoneEstimate(id,bad,C.shinyCtx(bad),[],0),null);
   assert(PCJ.run(job,bad,'507').none);
 }
 const road=sample(id,r=>{r.road=ids.slice().reverse();r.eventTeams={}});
 assert(C.zoneTeam164(road)[0].borrowed);
 assert.deepEqual(C.raidIds417(road,id),ids.slice().reverse());
 const activeUsed=sample(id,r=>{r.road=ids.slice();r.fl.used[uid]=1;r.eventTeams={['zone:'+r.adv.zone.id]:team.slice(0,5)}});
 assert.equal(C.zoneTeam164(activeUsed).length,6);
 assert(C.zoneTeam164(activeUsed)[5].borrowed);
 console.log('PASS current/saved, missing, stale, invalid, occupied quota and worker cache',id);
}
const id=73831,s=sample(id),sh=C.shinyCtx(s),rules=C.candyRules(s);
C.setTiers(s);
const rows=[...C.trials304(id,s,sh,C.zoneTeam164(s),C.raidPool417(s),rules,true)];
assert.equal(rows.length,6);assert(P.validRows(rows,s,true));
assert(rows.every(r=>r.current?.trial.n===4000&&r.useAlt&&r.roster.every(m=>!m.borrowed)));
console.log('PASS six stages, 4000 samples each, owned recommendations only');
// A better valid six-member preset must win the battle recommendation,
 // while the training copy may only contain owned members.
{
 const real=C.raidReplay91;
 try{
  for(const [wins,steps,guestBetter] of [[4000,10,true],[4000,30,false],[3999,8,false]]){
   const x=sample(id,r=>r.trainer.id='compare-'+wins+'-'+steps);
   const own=C.raidPool417(x),current=C.zoneTeam164(x);
   C.raidReplay91=(_,squad)=>{
    const guest=squad.some(m=>m.borrowed),w=guest?wins:4000;
    return {win:w/4000,dealt:1,trial:{n:4000,wins:w,meanWinSteps:guest?steps:20,meanTurns:10}};
   };
   C.setTiers(x);C.setBattleMode(id,1,false);
   const fight=C.raidPlanner440(id,own,sh,current,x)();
   assert.equal(fight.roster.some(m=>m.borrowed),guestBetter);
   assert.equal(fight.savedBest,guestBetter);
   const training=C.raidPlanner440(id,own,sh,current,x,true)();
   assert.equal(training.savedBest,guestBetter);
   assert.ok(training.roster.every(m=>!m.borrowed));
  }
 }finally{C.raidReplay91=real;C.setTiers(s)}
 console.log('PASS guest battle ranking and separate owned training');
}
async function eventWorker(){
 const messages=[];
 const load=file=>fs.readFileSync(path.join(root,'chrome',file),'utf8');
 const run=new Function('importScripts','fetch','postMessage','let onmessage;\n'+load('evtworker.js')+'\nreturn onmessage;')(
    (...files)=>files.forEach(file=>require(path.join(root,'chrome',file))),
    async file=>{assert(Object.hasOwn(data,path.basename(file,'.json')));return {ok:true,json:async()=>data[path.basename(file,'.json')]};},
    m=>messages.push(m));
 await run({data:{t:'run',kind:'prep304',base:'',bid:id,snap:structuredClone(s),overview:true}});
 assert.equal(messages.length,2,JSON.stringify(messages.at(-1)?.err));
 for(const msg of messages){
   assert(P.validRows(msg.rows,s,msg.t==='progress'));
   assert(msg.rows.every((r,j)=>r.before[5].borrowed&&r.current.win===rows[j].current.win&&r.roster.every(x=>!x.borrowed)));
   assert(!JSON.stringify(msg).includes(from));
 }
 console.log('PASS isolated event worker overview and full training');
}
eventWorker().catch(e=>{console.error(e);process.exitCode=1});
