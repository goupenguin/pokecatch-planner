'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/reminders.js');require('./core.js');require('./decisions.js');
const now=Date.parse('2026-12-15T17:00Z'),day=PCP.ugDate(now);
const members=Array.from({length:12},(_,i)=>'mon'+i);
const s={ugGoal:'direct',seed:{since:1700000000000,id:123},story:{unlocked:101},elite:{},wildN:11,
 program8:{day,mega:73821,bosses:{}},eventTeams:{'zone:73821':members.slice(0,6),'under:0':['mon6']},
 mons:members.map((u,i)=>({u,i:i+1,l:99,r:1,w:'box'})),
 under:{day,used:{},extra:1,regionBlocked:[],slots:[],next:['dark','dark'],sent:0}};
const g=PCP.raidGuard106(s,day),r=PCP.ugRoster(s,day);
assert.deepEqual(g.held,members.slice(0,6));
assert(!r.valid(['mon1','mon2','mon3'],0));
const team=members.slice(6,9);
assert(r.valid(team,0));assert(!r.valid(team,1));
const entry={tag:'ugday',res:{ugSig:r.stamp(),plan:[{b:'dark',bay:0,team}],zoneExcl:{dark:{team,inPlan:1}}}};
assert(r.matches(entry,'ugday'));
entry.res.plan[0].bay=1;assert(!r.matches(entry,'ugday'));
const released={...s,release106:g.token};
assert(PCP.ugRoster(released,day).valid(members.slice(0,3),0));
assert.notEqual(r.stamp(),PCP.ugRoster(released,day).stamp());
for(const change of [{seed:{...s.seed,id:777}},{elite:{73821:{mcCaught:true,t:5}}},{eventTeams:{'zone:73821':members.slice(1,7)}}]){
 assert.equal(PCP.raidGuard106({...released,...change},day).held.length,6);
}
assert(!PCP.raidGuard106({...s,elite:{73821:{cx:{caught:true}}}},day).active);
assert(!PCP.raidGuard106(s,'2026-12-16').held.length);
assert(!PCP.raidGuard106({...s,eventTeams:{}},day).held.length);
assert.notEqual(PCP.programKey106(s.program8),PCP.programKey106({...s.program8,mega:77191}));
const plan=(snap,extra)=>PCDecisions.plan(snap,{now,...extra});
assert.equal(plan(s).actions[0].kind,'raid');
const back={...s,under:{...s.under,slots:[{bay:1,mons:members.slice(2,5),end:now}]}};
assert.equal(plan(back).actions[0].kind,'return');
const queue={items:[{at:10},{at:11,owner:'other'},{at:12,status:'missed'},{at:14,id:1},{at:14,id:2}]};
const urgent=plan(back,{queue});assert.equal(urgent.actions[0].kind,'catch');
assert.equal(urgent.wild.first.id,1);assert.equal(urgent.wild.left,4);
assert.equal(new Set(urgent.actions.map(a=>a.tab)).size,urgent.actions.length);
assert(!plan(s,{now:Date.parse('2026-12-15T23:00Z')}).guard.active);
let calls=0;const price=PCDecisions.makeBudget(()=>++calls);
const res={goal:'direct',investments:[{u:'mon1'}]},data={};
assert.equal(price(s,res,1,data),1);
assert.equal(price({...s,money:5},res,1,data),1);
assert.equal(price({...s,items:{'rare-candy':1}},res,1,data),2);
assert.equal(price({...s,items:{'rare-candy':1},travelTo:['kanto']},res,1,data),3);
assert.equal(price({...s,ugGoal:'legend'},res,1,data),null);
console.log('PASS decisions, queue, battle deadline, owner, party, release, repeated bay and budget invalidation');
