'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const k of ['reminders','core','decisions'])require('../chrome/'+k+'.js');
const now=Date.parse('2026-12-15T17:00Z'),day=PCP.ugDate(now);
const ids=Array.from({length:16},(_,i)=>'u'+i);
const live=ids.slice(0,6),first=ids.slice(6,9),second=ids.slice(9,12);
const s={seed:{since:1500000000,id:542},ugGoal:'direct',story:{unlocked:101},elite:{},wildN:11,
 program8:{day,mega:73821,bosses:{}},eventTeams:{'zone:73821':live},eggs:[],
 mons:ids.map((u,i)=>({u,i:i+1,l:95,r:1,w:'box'})),dexCaught:[],dexShiny:[],
 under:{day,used:{},extra:1,regionBlocked:[],slots:[],next:['dark','flooded'],sent:7,seq:8}};
const roster=PCP.ugRoster(s,day),plan=[
 {b:'dark',bay:0,wave:0,number:8,team:first,start:101,seconds:320,floor:207.5,value:4},
 {b:'flooded',bay:1,wave:0,number:9,team:second,start:1,seconds:210,floor:190,value:6}
];
const result={goal:'direct',plan,route:plan,ugSig:roster.stamp(),investments:[{u:first[0]}]};
const boss={team:live,win:1,trial:{n:4000,wins:4000,meanWinSteps:42},bossStage:'73821:initial',raidStamp440:'test',roster91:'test'};
const raidTag='boss|73821|6';
const tag=(t,res)=>({tag:t,res});
const entries={ugday:tag('ugday',result),[raidTag]:tag(raidTag,boss)};
let calls=0;
const book=PCDecisions.makeBudget(()=>{calls++;return {picks:[{u:first[0],bay:0,b:'dark',gain:.25,kind:'level'}]}});
const data={};
const readBudget=(r,snap)=>book(snap,r,0,data,true);
function agenda(snap=s,extra={},cache=entries){
 const hits=[];
 const p=PCDecisions.agenda(snap,{now,read:t=>{hits.push(t);return cache[t]},budget:readBudget,...extra},[]);
 assert.equal(new Set(hits).size,hits.length);assert(hits.every(t=>t==='ugday'||t===raidTag));
 return p;
}
const unpriced=agenda();
assert.equal(unpriced.best?.bay,1);assert.equal(unpriced.raid?.assigned,true);assert.equal(unpriced.raid?.steps,42);
assert.equal(unpriced.training,null);assert.equal(calls,0,'home must not run budget search');
const fixed={...result,fixedPlan252:{},plan:plan.map(p=>({...p,fixed252:true,conditional252:{seq:p.number}}))};
const fixedCache={...entries,ugday:tag('ugday',fixed)};
assert.equal(agenda(s,{},fixedCache).best.bay,0,'a later, richer sequence cannot go first');
assert.equal(agenda(s,{},fixedCache).ordered,true);
for(const conditional252 of [{seq:7},{seq:8,night:true}]){
 const invalid={...fixed,plan:[{...fixed.plan[0],conditional252}]};
 assert.equal(agenda(s,{},{ugday:tag('ugday',invalid)}).best,null);
}
const excerpt={...fixed,plan:fixed.plan.slice(1)};
assert.equal(agenda(s,{},{ugday:tag('ugday',excerpt)}).best,null,'later slot only');
const wrongClock={...result,search:{reset:{at:now}}};
assert.equal(agenda(s,{},{ugday:tag('ugday',wrongClock)}).best,null);
console.log('PASS today542 route order, goal, same-batch and expiry');
for(const r of [{...boss,quick:true},{...boss,trial:{...boss.trial,wins:3999}},{...boss,team:first},{...boss,savedBest:{}},{...boss,budgetLimited:true},{...boss,win:NaN}]){
 assert.equal(agenda(s,{},{[raidTag]:tag(raidTag,r)}).raid,null);
}
for(const field of ['stale','partial']){
 const p=agenda(s,{},Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,{...v,[field]:true}])));
 assert.equal(p.raid,null);assert.equal(p.best,null);
}
for(const change of [{seed:{since:2,id:4}},{ugGoal:'legend'},{under:{...s.under,sent:8}},{eventTeams:{'zone:73821':ids.slice(1,7)}},{under:{...s.under,used:{[first[0]]:true}}}])
 assert.equal(agenda({...s,...change}).best,null);
const away={...s,under:{...s.under,slots:[{mons:live.slice(0,3),bay:0,end:now+1000}]}};
assert.equal(agenda(away).raid,null);
assert.equal(agenda(away,{now:now+1000}).actions[0].kind,'return');
assert.equal(agenda(away,{now:now+1000}).dueOnly,1);
assert.equal(agenda({...s,under:{...s.under,slots:[{mons:first,bay:0,rc:{},end:now+1000}]}}).dueOnly,0);
const secondDay=agenda(s,{now:Date.parse('2026-12-15T23:00Z')});assert(!secondDay.guard.active&&!secondDay.best&&!secondDay.raid);
console.log('PASS today542 raid proof, busy, account, inventory and day guards');
const back={...s,under:{...s.under,slots:[{bay:0,mons:live.slice(0,3),end:now}]}};
const queue={items:[{at:19,id:25,seed:'1500000000:542'}]};
const urgent=agenda(back,{queue});
assert.deepEqual(urgent.actions.slice(0,3).map(x=>x.kind),['catch','return','raid']);
assert.equal(agenda(back,{queue:{items:[{...queue.items[0],seed:'other'}]}}).actions[0].kind,'return');
assert.equal(agenda({...back,rst:{battleShiny:true}}).actions[0].kind,'catch');
assert.equal(agenda({...s,program8:{day},eggs:[{hatchAt:now}]}).actions[0].kind,'egg');
assert.equal(agenda({...s,program8:{day},eggs:[{hatchAt:now+1}]}).actions[0].kind,'dispatch');
console.log('PASS today542 wild, reservation, ready before new dispatch');
book(s,result,0,data);
const redo={...result,plan:[{...plan[0],value:7},plan[1]]};
const redoCache={ugday:tag('ugday',redo)};
assert.equal(agenda(s,{},redoCache).training.u,first[0]);
for(const edit of [{items:{'rare-candy':2}},{mons:s.mons.map(m=>m.u===first[0]?{...m,x:100}:m)}])
 assert.equal(agenda({...s,...edit},{},redoCache).training,null);
assert.equal(agenda(s,{budget:(r,snap)=>book(snap,r,1,data,true)},redoCache).training,null);
for(let i=0;i<10;i++)assert.equal(agenda(s,{},redoCache).training.u,first[0]);
assert.equal(calls,1);
console.log('PASS today542 budget reuse, XP and reserve safety');
