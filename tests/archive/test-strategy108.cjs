'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.argv[2]||__dirname);
global.self=global;
for(const p of ['core','calc','compute','decisions','strategy'])require(path.join(dir,p+'.js'));
const D={};for(const f of ['species','bloc','evo','moves','taste','ug'])D[f]=require(path.join(dir,'data',f+'.json'));
PCJ.setData(D);
const now=Date.parse('2026-12-15T17:00Z');Date.now=()=>now;
const day=PCP.ugDate(now),seed={since:111,id:27};
const mons=[376,530,385,483,6,9,3,151,150,383,384,382,94,249,250,373,376,25,70061,6,445,143,130,65,448,248,68,658,212,149].map((id,j)=>({id,uid:'x'+j,level:90,rank:4,shiny:j===16}));
const s=PCP.slim({trainer:seed,adv:{unlocked:101,chapter:1},mons,mega:{},elite:{}},{});
const ids=mons.slice(8,14).map(m=>m.uid);
Object.assign(s,{program8:{day,mega:73821},eventTeams:{'zone:73821':ids,'zone:77191':['other']},under:{extra:3,sent:6,slots:[],day,next:['flooded','volcanic','dark','crystal'],best:150,used:{},regionBlocked:[]}});
const src=fs.readFileSync(path.join(dir,'cache.js'),'utf8');
const worker=Function('snap','roster','need',src.slice(src.indexOf('  const slim={'),src.indexOf('  Cache.gen=',src.indexOf('  const slim={')))+';return slim');
const ro=PCP.ugRoster(s),slim=worker(s,ro,[{job:{k:'ugday'}}]);
assert.deepEqual(PCP.ugRoster(slim).guard.held,ids);assert(!slim.eventTeams['zone:77191']);
assert.equal(PCP.ugRoster(slim).stamp(),ro.stamp());
const release=worker({...s,release106:ro.guard.token},ro,[{job:{k:'ugday'}}]);
assert.equal(PCP.ugRoster(release).guard.held.length,0);
const result=PCJ.run({k:'ugday',routeOnly:true},slim,'v108');
const original=JSON.stringify([s,result]),rows=[];
PCStrategy.scenario(s,result,now,60,x=>rows.push(x),[{u:result.plan[0].team[0],kind:'level'}]);
assert.equal(JSON.stringify([s,result]),original);
assert.deepEqual(rows.map(x=>x.kind),['held','start150','balanced','focus','trained','released']);
for(const row of rows){
 const all=row.trips.flatMap(t=>t.team);assert.equal(all.length,12);assert.equal(new Set(all).size,12);
 if(row.kind!=='released')assert(!ids.some(id=>all.includes(id)));
 if(row.kind==='start150')assert(row.trips.every(t=>t.start===150));
 assert(row.trips.every(t=>t.finish>0&&t.value>=0));
}
assert.throws(()=>PCStrategy.scenario({...s,seed:{id:1,since:1},eventTeams:{}},result,now,0,()=>{}));
const times=PCStrategy.timeline([{bay:0,wave:0,team:[1,2,3],seconds:120},{bay:1,wave:1,team:[4,5,6],seconds:30}],{under:{slots:[{end:now+180000,bay:1,mons:[8]}]}},now,60,['4']);
assert.equal(times.ready,270);
const after=PCDecisions.summarize(times,now,now+200000);assert.equal(after.late,1);
// At +200 s the second wave (+240 s) cannot depart. At +250 s it
// can depart, but the raid member would be unavailable until +270 s.
assert(!after.risk);assert.equal(after.ready,0);assert.equal(after.used,0);
const crossing=PCDecisions.summarize(times,now,now+250000);
assert(crossing.risk);assert.equal(crossing.ready,270);assert.equal(crossing.used,1);
const team=s.mons.slice(0,3);
const row={model:'ug108',owner:PCP.ugOwner(s),bay:1,b:'dark',from:1,at:now,team:PCP.ugTeamKey(team),estimate:100,range:[90,120]};
const slot={bay:1,theme:'dark',from:1,start:now+1,end:now+9999,mons:team.map(m=>m.u),trip:{reach:109,complete:false,passed:108}};
const matched=PCP.ugPair(row,slot,s,now+10000);
assert(matched.done&&matched.inside);
assert.equal(PCP.ugPair(row,{...slot,mons:slot.mons.slice().reverse()},s),null);
const audit=PCDecisions.audit([matched,{...matched,delta:-23,model:null}]);
assert.equal(audit.current.mae,9);assert.equal(audit.legacy.mae,23);
console.log('PASS planner-to-worker reservation, six scenarios, shared clock, deadline, independent audit versions');
