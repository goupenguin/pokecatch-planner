'use strict';
// Read a supplied public bundle in an offline VM, with fake players and a
// disposable in-memory Game.S. Never call these game mutators on a live page.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
global.self=global.window=global;
require('../chrome/core.js');
const dir=process.env.PCP_DIST633||'dist';
const file=process.argv[2]||['latest/public-0640-app.js','public-0640b-app.js','public-0640-app.js']
  .map(name=>path.join(dir,name)).find(name=>fs.existsSync(name));
const src=fs.readFileSync(file,'utf8');
const build=require('./client673.cjs').client(file);
assert.equal(build.id,'0640');
const start=src.indexOf(build.name+'.FriendGifts=function()'),lend=src.indexOf(build.name+'.FriendLend=function()',start);
const end=src.indexOf('}(),',lend);
const config=src.indexOf('FRIENDS:{'),stop=src.indexOf('},WORLD_TRADE:',config);
assert(start>0&&lend>start&&end>lend&&config>0&&stop>config);
const FRIENDS=vm.runInNewContext('('+src.slice(config+8,stop+1)+')');
assert.deepEqual(Array.from(FRIENDS.LEVELS),[1,15,40,80]);
const make=(uid,pts)=>({uid,name:'fixture',status:'accepted',since:100,pts,fpIn:[2,100],
  lend:[6,9,94].map((id,i)=>({u:'m'+i,id,level:100,rank:4,shiny:i===0,sb:16}))});
const a=make('fixture-a',77),b=make('fixture-b',8);
let time=Date.parse('2026-12-30T22:59:59Z'),closed=false,saves=0;
const Game={S:{trainer:{id:'fixture-746',since:30},eventTeams:{}},time:()=>time,save(){saves++},
  DEX:require('../chrome/data/species.json').sp,isLegend:id=>id===150,regionOfDex:()=> 'kanto',regionDone:()=>!closed};
const t={Game,CONFIG:{FRIENDS,MAX_LEVEL:100,SHINY_DEX:{MAX:.2}},Cloud:{user:{},friends:{loaded:true,list:[a,b]}},
  STORY:{REGIONS:[{key:'kanto',name:'kanto'}]},UI:{esc:String,toast(){}},LegendZones:{get:id=>({wb:id===493})}};
// Stub only the delayed level-up toast. Awarding points uses the real code.
const root=src.slice(start,lend).match(/const [\w$]+=([\w$]+)\.Game,/)[1];
const delay=src.slice(lend,end).match(/([\w$]+)\(\(\)=>[\w$]+\(\)\.levelUp\([\w$,]+\),600\)/);
assert.ok(delay,'missing native friendship level-up callback');
const env=vm.createContext({[build.name]:t,[root]:t,t,e:x=>x,[delay[1]]:()=>{}});
vm.runInContext(src.slice(start,end+3),env);
const L=t.FriendLend,F=t.FriendGifts;
assert.equal(L.MAX,3);assert.equal(L.total(a),79);assert.equal(F.level(79),3);
const [a1,a2,a3,b1,b2,b3]=L.offers();
Game.getMon=id=>L.mon(id);
closed=true;assert(L.lock(a1));assert(L.hereLock('kanto'));closed=false;
assert.equal(L.lock(a1),null);
const zone=src.match(/([\w$]+)\.zone&&([\w$]+)\?\.success&&!([\w$]+)\.LegendZones\.get\(\1\.zone\)\?\.wb&&\3\.FriendLend\?\.step\(`zone:\$\{\1\.zone\}`,([\w$]+)\)/);
assert(zone);assert.equal(zone[3],root);
const settle=vm.runInContext('((' +[zone[1],zone[2],zone[4]].join(',')+')=>'+zone[0]+')',env);
assert(!settle({zone:145},{success:false},[a1]));
assert(!settle({zone:493},{success:true},[a1]));
assert(!settle({zone:145},{success:true},[]));
assert.equal(saves,0);
assert(settle({zone:145},{success:true},[a1.uid]));
assert.equal(L.total(a),80);assert.equal(F.level(L.total(a)),4);
assert.equal(L.st().steps['zone:145'],1);assert(L.lock(a1));
assert(!settle({zone:145},{success:true},[b1]),'another friend cannot earn this step');
assert(!settle({zone:146},{success:true},[a1]),'spent loan cannot earn another step');
assert(!L.st().steps['zone:146']);
assert(L.step('elite:145:1',[a2]));assert.equal(L.total(a),81);
assert(L.step('elite:145:2',[a3]));
assert(L.lock({...a3,uid:'f:fixture-a:new'}),'three different loans exhaust that friend today');
assert.equal(L.lock(b1),null);
assert(L.away(b1));assert.equal(L.total(b),10);assert(L.under(b1));assert.equal(L.total(b),11);
assert(L.away(b2));assert(!L.under(b2));assert.equal(L.total(b),11);
assert(!L.raid([]));assert(!L.raid(['missing']));assert.equal(L.st().raid,0);
assert(L.raid([a.uid,a.uid,b.uid]));assert.equal(L.total(a),83);assert.equal(L.total(b),12);
assert(!L.raid([b.uid]));assert.equal(L.st().raid,1);
assert.match(src,/\.raid&&\w+\?\.success&&!\w+\.event\.fete&&[\w$]+\.FriendLend\?\.raid\(/);
assert.match(src,/\.lent&&\w+&&[\w$]+\.FriendLend\?\.under\(/);
assert.match(src,/[\w$]+\.FriendLend&&!\w+\.wb&&\(\w+\.dataset\.lzChroma\|\|!\w+\(\)\.eliteReplay\(/);
for(const suffix of ['6','7','${'+zone[1]+'.elite}'])assert(src.includes('FriendLend?.step(`elite:${'+zone[1]+'.zone}:'+suffix+'`,'+zone[4]+')'));
const owner=PCP.ugOwner({seed:Game.S.trainer});
function planner(){
  const before=JSON.stringify(Game.S);
  const dir=PCP.friendPage662(owner,'directory',t),cards=PCP.friendPage662(owner,'cards',t);
  assert(dir.ok&&cards.ok);
  for(const f of [a,b]){
    const row=dir.friends.find(x=>x.group===PCP.inputHash(f.uid));
    assert.equal(row.pts,L.total(f));assert.equal(row.tier,F.level(row.pts));
    assert.deepEqual(row.today746,{day:L.st().day,
      used:Object.keys(L.st().used).filter(u=>u.split(':')[1]===f.uid).length,
      under:!!L.st().under[f.uid],raid:!!L.st().raid});
  }
  const fl=PCP.ugLendSave440(Game.S.fl);
  assert.deepEqual(fl.zones746,[145]);
  for(const k of ['steps','used'])assert.equal(PCP.ugLendSave440({...Game.S.fl,[k]:null}).zones746,undefined);
  for(const m of [a1,a2,a3,b1,b2,b3]){
    const raw=PCP.inputHash(m.uid);
    assert.equal(!!fl.used[raw],!!L.st().used[m.uid]);
    assert.equal(cards.cards.some(c=>c.key==='live:'+raw),!L.lock(m));
  }
  assert.equal(JSON.stringify(Game.S),before,'planner readers must not mutate the save');
  assert(!JSON.stringify([cards,dir,fl]).includes('fixture-a'));
  assert.equal(PCP.friendPage662('wrong-owner','cards',t).ok,false);
}
planner();
assert.equal(PCP.ugDate(time),L.st().day);
time+=1000;
assert.equal(L.st().day,'2026-12-31');assert.equal(PCP.ugDate(time),L.st().day);
assert.equal(Object.keys(L.st().used).length,0);assert.equal(Object.keys(L.st().under).length,0);
assert.equal(L.st().raid,0);assert.equal(L.total(a),83);assert.equal(L.lock(a1),null);
assert(!settle({zone:145},{success:true},[b3]),'a new day does not reset zone steps');
assert(!L.step('elite:145:1',[b3]));assert(L.step('elite:145:3',[b3]));
assert(L.under(a1));planner();
time=Date.parse('2027-06-30T21:59:59Z');assert.equal(L.st().day,'2027-06-30');
time+=1000;assert.equal(L.st().day,'2027-07-01');assert.equal(PCP.ugDate(time),L.st().day);
a.since++;assert.equal(L.total(a),a.pts);planner();
console.log('PASS FRIEND746 official',build.hash.slice(0,10),'capture only, permanent step, 3 loans per friend, underground, raid, both Paris resets, 80+ points, planner parity and privacy');
