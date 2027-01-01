'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const k of ['combat-core569','core','calc'])require('../chrome/'+k);
const d=require('../chrome/data/rewards.json');
const now=Date.parse('2027-01-01T15:00:00+08:00');
const raw={trainer:{id:'geo-fixture',since:1234},adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},
  travel:{to:Object.keys(d.by)},under:{n:5,day:PCP.ugDate(now),sent:7,slots:[],used:{},extra:0,best:309,
    opened:[1,21,88,7,10],geodes:[0,0,0,0,0],gems:{}},mons:[]};
const slim=source=>({...PCP.slim(source,{client640:true,client641:true}),localUnder689:true,ugGoal:'mega'});
const s=slim(raw);
assert.equal(s.under.opened3,7);
assert.equal(s.under.opened4,10);
const row={start:150,floor:280,bay:0,team:['a','b','c'],seconds:300,mega:1,direct:2,legend:2.9,value:1};
const plan={goal:'mega',route:[row],runs:1,perDay:8};
const read=(x=s,tier=4,r=plan,options={})=>PCP.geodePlan867(x,d,tier,r,{now,...options});
const a=read(),b=read(s,3);
const borrowed={...row,mega:undefined,direct:undefined,current535:true,fixed252:{loot:{geo:[0,0,0,5,2]}}};
assert.equal(read(s,4,{...plan,route:[borrowed]}).today,2);
assert.equal(read(s,3,{...plan,route:[borrowed]}).today,5);
assert.equal(read(s,4,{...plan,route:[{...row,mega:10}]}).daily,a.daily);
assert(a.daily>0&&a.daily!==8,'future rate uses floor probabilities rather than repeating one fixed reward');
assert.equal(read(s,4,{...plan,route:[{...row,start:1,floor:149,mega:0}]}).daily,0);
assert.equal(read(s,3,{...plan,route:[{...row,start:1,floor:99,direct:0}]}).daily,0);
assert.equal(a.rows.length,18);assert.equal(b.rows.length,18);
assert.equal(a.rows.filter(r=>r.available).length,9);
assert.equal(b.rows.filter(r=>r.available).length,17);
assert.equal(a.next.length,10);assert.equal(b.next.length,10);
assert.equal(a.today,1);assert.equal(b.today,2,'upgrades are not direct tier 3 opens');
assert.equal(a.rows.find(r=>r.type==='poison').available,false);
for(const v of [a,b])for(const r of v.rows.filter(x=>x.available)){
  assert.equal(r.hits.length,3);
  for(const [i,h] of r.hits.entries()){
    if(i)assert(h.at>r.hits[i-1].at);
    assert.equal(h.need,h.at);
    if(h.at<=10)assert.equal(v.next[h.at-1],r.type);
  }
}
const focus=a.next[0],target=v=>v.rows.find(r=>r.type===focus);
const clone=()=>structuredClone(s);
const other=clone();other.ugGoal='legend';other.ugGem745='water';
const swapped=read(other,4,{...plan,goal:'legend',route:[{...row,mega:0,floor:120,start:1}]});
assert.deepEqual(swapped.next,a.next);assert.equal(swapped.today,0);
assert.equal(target(swapped).hits[0].day,null);
assert.equal(target(a).hits[0].day,1);
assert.equal(read(other).today,0,'ignore the previous strategy');
other.under.opened3++;
assert.deepEqual(read(other).next,a.next);
assert.deepEqual(read(other,3).next.slice(0,9),b.next.slice(1));
other.under.opened4++;
assert.deepEqual(read(other).next.slice(0,9),a.next.slice(1));
const own=clone();own.under.geodes[4]=1;own.under.gems[focus+':4']=2;
assert.equal(target(read(own)).hits[0].day,0);
assert.equal(target(read(own)).stock,2);
assert.equal(target(read(own)).hits[1].need,target(a).hits[1].at-1);
const slot={bay:0,from:150,trip:{last:211},end:now+1000,loot:{geodes:[0,0,0,2,1],plateGeodes:[0,0,0,0,0]}};
const away=clone();away.under.slots=[slot];
assert.equal(read(away).pending,1);assert.equal(read(away,3).pending,2);
assert.equal(target(read(away)).hits[0].source,'return');
slot.rc=now;
assert.equal(read(away).pending,0);
slot.rc=null;slot.end=PCP.resetAt479(now)+60000;
assert.equal(read(away).today,0);
assert.equal(target(read(away)).hits[0].day,2);
assert.equal(read(away).next[0],focus);
const full=clone();full.under.sent=8;
assert.equal(target(read(full,4,null,{daily:3})).hits[0].day,2);
full.under.slots=[{...slot,start:now-1000,end:now+1000,loot:{geodes:[0,0,0,2,0],plateGeodes:[0,0,0,0,1]}}];
const complete=read(full);
assert.equal(complete.exhausted,true);assert.equal(complete.pending,1);
assert.equal(complete.sample,1);assert(complete.daily>0);assert.equal(complete.today,0);
assert.equal(target(complete).hits[0].source,'return');
const partial=clone();partial.story.unlocked=14;partial.story.badges=[];
assert.equal(read(partial,3).rows.filter(r=>r.available).length,d.by.kanto.gems[3].length);
assert.deepEqual(read(partial).next,a.next);
assert.deepEqual(read(s,3).next,b.next);
const late=read(s,4,plan,{now:PCP.resetAt479(now)-10000});
assert.equal(late.carry,1);assert.equal(target(late).hits[0].day,2);
const manual=read(s,4,null,{daily:2});
for(const r of manual.rows.filter(r=>r.available))for(const hit of r.hits)
  assert.equal(hit.day,Math.ceil(hit.need/2));
const moved=clone();moved.seed.id='another-fixture';
assert.notDeepEqual(read(moved).next,a.next);
assert.deepEqual(read().next,a.next);
for(const patch of [{eggServer:true},{localUnder689:false},{localUnder689:undefined},{client640:false},{seed:null},{seed:{}},{under:null},
  {under:{...s.under,opened4:-1}},{under:{...s.under,opened4:NaN}},{under:{...s.under,opened4:undefined}}]){
  const v=read({...s,...patch});
  assert(v.issue);assert.equal(v.next.length,0);
}
assert.equal(read(s,4,{...plan,budgetLimited:true}).today,0);
assert.equal(read(s,4,{...plan,over:true}).today,0);
assert.equal(read(s,4,plan,{now:PCP.resetAt479(now)}).today,0);
assert.equal(read(s,4,plan,{now:PCP.resetAt479(now)-60000}).today,0);
for(const open of [null,[],[0,0,0]]){
  const z=slim({...raw,under:{...raw.under,opened:open}});
  assert.equal(z.under.opened3,0);assert.equal(z.under.opened4,0);
}
for(const bad of [-1,'4',null,3.5,NaN,1e20]){
  const z=slim({...raw,under:{...raw.under,opened:[0,0,0,bad,bad]}});
  assert(read(z).issue&&read(z,3).issue);
}
const fresh=slim({...raw,under:{...raw.under,opened:null,geodes:undefined}});
assert.equal(read(fresh).stock,0);assert.equal(read(fresh).next.length,10);
const kept=clone();kept.under.opened4=210;
PCP.gemTarget745({...kept,ugGem745:'fire'},d.top);
const draws=PCP.rewardStats174.draws;
assert(read(kept).rows.every(r=>r.hits.every(h=>h.at<=128)));
assert.equal(PCP.rewardStats174.draws,draws,'reuse the existing goal forecasts');
// Rolling back to an unrelated counter starts a new window. Repaint that
// same window with changing battle and money fields only.
assert.deepEqual(read(s).next,a.next);
const warm=PCP.rewardStats174.draws;
for(let j=0;j<50;j++)read({...s,ugGem745:focus,money:j,battles:j});
assert.equal(PCP.rewardStats174.draws,warm,'view refresh must not reroll geodes');
console.log('PASS GEO867 18 types, separate counters, stock, current route, returns, rollover, goal, identity, missing evidence and cache');
