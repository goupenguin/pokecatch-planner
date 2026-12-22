'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.argv[2]||__dirname);
global.self=global;
for(const p of ['core','calc','compute','decisions','strategy'])require(path.join(dir,p+'.js'));
const D={};for(const f of ['species','bloc','evo','moves','taste','ug','live','xp','boss'])D[f]=require(path.join(dir,'data',f+'.json'));
PCJ.setData(D);
const now=Date.parse('2026-12-15T21:00Z'),end=now+3600000,day=PCP.ugDate(now);
const mons=[376,530,385,6,9,3,130,373,149,212,68,248,151,150,383,384,382,94,249,250,25,70061,445,143,65,448,658].map((id,j)=>({id,uid:j+1,level:99,rank:4}));
const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1},mons,mega:{},elite:{}},{});
Object.assign(s,{program8:{day,mega:77191},eventTeams:{'zone:77191':[1,2,3,4,5,6]},under:{extra:3,sent:6,slots:[],day,next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{'steel:2':10}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':1000}});
const P=PCDecisions,A=PCStrategy,guard=PCP.raidGuard106(s,day);
const rates=Array(7).fill(1);
const near=(x,y)=>assert(Math.abs(x-y)<1e-10,[x,y].join(' != '));
near(P.raidPath(6,[{n:69,rates}]).shiny,1-.99**69);
near(P.raidPath(0,[{n:6,rates}]).shiny,0);
near(P.raidPath(0,[{n:7,rates}]).shiny,.0001);
near(P.raidPath(1,[{n:5,rates}]).unlocked,1);
near(P.raidPath(5,[{n:1,rates},{n:2,rates:Array(7).fill(.5)}]).shiny,1-.995**2);
assert.equal(P.raidPath(3,[{n:1,rates:[0]}]),null);
assert.equal(P.raidPath(0,[{n:1,rates:Array(7).fill(NaN)}]),null);
assert.deepEqual(P.raidWindow({},-1,60),[]);
const trip=(team,wave=0,seconds=1200)=>({team,bay:0,wave,seconds,legend:1,value:1});
const row=(kind,...trips)=>({kind,...A.timeline(trips,s,now,0,guard.ids)});
const delayed=row('released',trip([10,11,12],0,3600),trip([1,2,3],1));
const summary=P.summarize(delayed,now,end);
assert.equal(summary.ready,0);assert.equal(summary.used,0);assert(!summary.risk);assert.equal(summary.late,1);
const rows=[row('held',trip([10,11,12])),row('released',trip([1,2,3]))];
const original=JSON.stringify(s);PCC.setTiers(s);const tiers=PCC.tierKey();
const report=A.compareRaid(s,rows,now,end,D);
assert(report&&report.stage===0);assert.equal(PCC.tierKey(),tiers);
assert(report.training.length>0);assert.equal(JSON.stringify(s),original);
assert.equal(report.routes[1].members.length,6);assert(report.routes[1].members.every(u=>![1,2,3].includes(u)));
const calc=P.raidWindow(report,3600,60);
assert.deepEqual(calc.filter(x=>!x.pick).map(x=>x.fights),[60,40,60]);
assert(calc.every(x=>x.shiny>=0&&x.shiny<=x.unlocked&&x.unlocked<=1));
const alter=(v)=>({...s,elite:{77191:v}});
for(const t of [0,1,2,3,4,5]){
 const r=A.compareRaid({...alter({t,mcCaught:true}),items:{}},rows,now,end,D);
 assert.equal(r.stage,t+1);assert.equal(r.training.length,0);
}
for(const bad of [alter({cx:{caught:true}}),{...s,program8:{day:'2026-12-08',mega:77191}},{...s,eventTeams:{}},{...s,mons:s.mons.slice(1)},{...s,candy:{run:{mons:[1]}}}]){
 assert.equal(A.compareRaid(bad,rows,now,end,D),null);
}
const record=Array.from({length:15},(_,i)=>({model:'ug108',delta:i,inside:true,range:[1,50],end:i+1}));
const audit=P.audit([...record,{...record[0],model:null,end:200},{...record[0],done:false,end:201}]);
assert.equal(audit.recent.n,12);assert.equal(audit.recent.mae,8.5);assert.equal(audit.legacy.n,1);
console.log('PASS seven raid stages, carryover, deadlines, inventory, availability, recent 12',calc);
