'use strict';
global.self=global;
const assert=require('node:assert/strict');
require('../chrome/core.js');
const d='2026-12-23',tue='2026-12-29',last={week:'2026-12-22',boss:73801},up={week:tue,boss:73831};
const day=(date=d,megaNext=up,mega=last)=>PCP.day8({day:date,v:1,mega,megaNext},date);
const next=day();
assert.deepEqual(next.preview304,{day:tue,id:73831});
assert.equal(next.mega,last.boss);
assert.equal(PCP.raidPriority105({program8:next,elite:{}},d).active,false);
for(const date of [d,'2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28']){
 assert.deepEqual(day(date).preview304,{day:tue,id:73831});
}
for(const bad of [null,{...up,boss:0},{...up,boss:25},{...up,week:'2027-01-05'},last,{...up,week:'2026-12-28'}]){
 assert(!day(d,bad).preview304);
}
assert.deepEqual(day(tue,{week:'2027-01-05',boss:73811},up).preview304,{day:tue,id:73831});
assert.deepEqual(day(d,null,up).preview304,{day:tue,id:73831});
assert.equal(PCP.day8({v:1,day:d,megaNext:up},tue),null);
console.log('PASS megaNext dates, announcements, eligible bosses and weekly isolation');
require('../chrome/calc.js');
require('../chrome/idle416.js');
require('../chrome/raid417.js');
const snap={
 seed:{id:11,since:1000},story:{unlocked:101,badges:[]},travelTo:['kanto'],team:[1,2,3,4,5,6],
 mons:[1,4,7,25,26,27,28,29,30,31].map((i,j)=>({u:j+1,i,r:1,l:85,s:j===2,x:0})),
 under:{slots:[{mons:[7]}]},candy:{run:{mons:[8]}}
};
snap.mons[8].link89=true;snap.mons[9].w='pension';
assert.deepEqual(PCC.raidPool417(snap).map(m=>m.u),snap.team);
const id=73831,dayNow=PCP.ugDate();
PCC.setData({species:require('../chrome/data/species.json')});
const duo=[{i:25,u:41},{i:25,s:1,u:42}];
assert(PCC.teamLegal(duo,PCC.BOSSRULE.plain));
assert(!PCC.teamLegal(duo,PCC.BOSSRULE.mega));
assert(!PCC.teamLegal([{i:383,u:43},{i:382,u:44}],PCC.BOSSRULE.mega));
assert(!PCC.teamLegal([{i:70061,u:44},{i:6,u:45}],PCC.BOSSRULE.mega));
assert(!PCC.teamLegal([{i:70061,u:44},{i:70031,u:45}],PCC.BOSSRULE.mega));
const signature=o=>PCMega417.signature(o,id,dayNow),key=signature(snap);
assert(key);
const eventTeams={['zone:'+PCC.bossZone(id)]:[2,1,3,4,5,6]};
assert.notEqual(signature({...snap,eventTeams}),key);
assert.equal(signature({...snap,eventTeams,team:[2,4]}),signature({...snap,eventTeams}));
assert.equal(signature({...snap,eventTeams,cur:{foe:id},zoneRoad:snap.team}),key);
const withXp={...snap,mons:snap.mons.map(m=>({...m,x:4567})),money:99};
assert.equal(signature(withXp),key);
for(const change of [{seed:{id:12,since:1000}},{team:[2,1,3,4,5,6]},{under:{slots:[]}},
 {candy:{}},{bossWeather:{[id]:'rain'}},{bossNight:true},{travelTo:['kalos']},{lockOnly:true},
 {mons:snap.mons.map(m=>({...m,link89:false}))},{mons:snap.mons.map(m=>({...m,b:['rest']}))}]){
 assert.notEqual(signature({...snap,...change}),key);
}
assert.equal(PCMega417.signature(snap,25,dayNow),'');
const q=win=>({win,dealt:win,samples:4000,streams:[win,win],trial:{n:4000,wins:win*4000}});
const roster=snap.mons.slice(0,6),from=roster[0],m={...from,r:1,l:90},rules={cap:100,mult:1,amount:{big:1000}};
const cost=PCC.expense304(from,m.r,m.l,rules);
const rows=['精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'].map(stage=>({stage,roster,current:q(.5),base:{...q(.5),damage:roster.map(()=>.1)},
 ranking:{boxCount:6,box:roster.map(m=>({...m,hit:.02})),dexCount:0,dex:[],singles:[]},
 list:[{label:'低',q:q(.6),edits:[{from,m,...cost}],big:cost.big,gems:cost.gems}]}));
assert(PCMega417.validRows(rows,snap));
const zone=PCC.bossZone(id);
assert.equal(signature({...snap,elite:{[zone]:{r:{t:5}}}}),signature({...snap,elite:{[zone]:{t:5}}}));
assert.notEqual(key,signature({...snap,elite:{[zone]:{r:{t:5}}}}));
const option=(label,win,gems,big)=>({label,q:q(win),gems,big});
const plans=[option('高',.8,1,4),option('低',.8,1,4),option('中',.8,1,2),option('低',.9,3,8),option('中',.8,0,9)];
assert.deepEqual(PCMega417.rank({list:plans}),[plans[3],plans[4],plans[2],plans[1],plans[0]]);
const tables={evo:{},species:{sp:{25:{n:'皮卡丘'}}}},program={day:dayNow,bosses:{kanto:25}};
const draw=PCMega417.daily(snap,program,tables);
assert.equal(draw,PCMega417.daily(withXp,program,tables));
assert.notEqual(draw,PCMega417.daily({...snap,dexShiny:[25]},program,tables));
assert.equal(null,PCMega417.daily(snap,{...program,day:'2000-01-01'},tables));
assert(!PCMega417.validRows(rows.slice(1),snap));
const change0=x=>[{...rows[0],...x},...rows.slice(1)];
assert(!PCMega417.validRows(change0({base:{win:1,trial:{n:192}}}),snap));
assert(!PCMega417.validRows(change0({base:{...q(.5),streams:[.5]}}),snap));
assert(!PCMega417.validRows(change0({base:{...q(.5),streams:[.4,.4]}}),snap));
assert(!PCMega417.validRows(change0({base:{...q(.5),trial:{wins:1,n:4000}}}),snap));
assert(!PCMega417.validRows(change0({roster:[...roster.slice(1),snap.mons[8]]}),snap));
assert(!PCMega417.validRows(change0({roster:[...roster.slice(1),roster[2]]}),snap));
(async()=>{
 let workers=0,stops=0,writes=0,db={};
 const makeWorker=file=>{assert.equal(file,'evtworker.js');workers++;return {
   postMessage(msg){assert.equal(msg.kind,'prep304');assert.equal(msg.bid,id);this.onmessage({data:{rows,rules}})},
   terminate(){stops++}
 }};
 const store={async get(){return db},async set(data){writes++;Object.assign(db,structuredClone(data))}};
 const opts={store,makeWorker,url:'data/',signal:new AbortController().signal,valid:()=>true};
 const item={id,snap,key,day:dayNow};
 assert.equal((await PCMega417.load(item,opts)).hit,false);
 const cached=await PCMega417.load({...item,snap:withXp},opts);
 assert(cached.hit);
 assert.equal(cached.rows[0].list[0].edits[0].xp,cost.xp-4567);
 assert.equal(rows[0].list[0].edits[0].xp,cost.xp);
 assert.deepEqual([workers,stops,writes],[1,1,1]);
 db.pcpRaid417.rows.pop();
 assert(!(await PCMega417.load(item,opts)).hit);
 assert.deepEqual([workers,stops,writes],[2,2,2]);
 await assert.rejects(PCMega417.load(item,{...opts,valid:()=>false}),/过期/);
 await assert.rejects(PCMega417.load({...item,day:'2000-01-01'},opts),/过期/);
 assert.deepEqual([workers,stops,writes],[2,2,2]);
 console.log('PASS six stages, owner/day, skill, borrowed/busy, incomplete cache, XP pricing, cancellation');
})().catch(e=>{console.error(e);process.exitCode=1});
