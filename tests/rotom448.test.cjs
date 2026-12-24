'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
global.self = global;
require('../chrome/core.js');
const game = fs.readFileSync(require.resolve('../chrome/game.js'), 'utf8');
const rows = Function('PCP', game.slice(game.indexOf('function rotomResetRows('),
  game.indexOf('function tgts()', game.indexOf('function rotomResetRows('))) +
  '\nreturn rotomResetRows;')(PCP);

// game440 static steps. Rt.caught.every(In=>n.S.dex[In]) checks the record,
// independent of the count. A completed quest uses the repeat wild route.
const rules = [
  [479,49,'tv','Vieux Château',(night)=>night],
  [47901,65,'heat','Route 227',(_,sky)=>sky==='sun'||sky==='ash'],
  [47902,52,'wash','Route 213',(_,sky)=>sky==='rain'||sky==='storm'],
  [47903,55,'frost','Route 217',(night,sky)=>night&&sky==='blizzard'],
  [47904,49,'fan','Les Éoliennes',(_,sky)=>sky==='storm'],
  [47905,52,'mow','Jardin Trophée',(night)=>!night]
];
const start = new Date(2026,0,1).getTime(), hour = 3600000;
const adv = {chapter:83,unlocked:100};
const snapshot = {wildGifts:{},dexCaught:[479],dexLost:[],dexShiny:[]};
assert.deepEqual(PCP.rotomRoutes.map(r=>r.id).sort(),rules.map(r=>r[0]));
for (const [id,chapter,name,route,active] of rules) {
  const key='rotom-'+name, rule=PCP.rotomRoutes.find(r=>r.id===id);
  assert.deepEqual([rule.chapter,rule.key,rule.route],[chapter,key,route]);
  for(const phase of ['night','morning','day']) for(const sky of ['clear','sun','ash','rain','storm','snow','blizzard'])
    assert.equal(PCP.rotomActive(rule,phase,sky),active(phase==='night',sky),id+' '+phase+' '+sky);
  const s={...snapshot,dexCaught:id===479?[]:[479]};
  const times=Array.from({length:720},(_,i)=>start+i*hour);
  const open=t=>active(new Date(t).getHours()<8||new Date(t).getHours()>=20,PCP.rotomWeather(chapter,route,t));
  const at=times.find(open), closed=times.find(t=>!open(t));
  assert.ok(at && closed);
  const pick=(patch={},a=adv,t=at)=>rows({...s,...patch},a,t).find(r=>r.v==='rotom:'+id);
  assert.equal(pick().repeat,false);
  assert.ok(!pick({},adv,closed));
  assert.ok(!pick({},{...adv,unlocked:chapter-1}));
  assert.ok(!pick({dexCaught:[479,id]}));
  assert.ok(!pick({dexShiny:[id]}));
  assert.ok(pick({dexLost:[id]}));
  assert.equal(pick({dexCaught:[],wildGifts:{[key]:1}}).repeat,true);
  if(id!==479){
    assert.ok(!pick({dexCaught:[]}));
    assert.ok(pick({dexCaught:[],dexLost:[479]}),'registered base should unlock '+id);
  }
}
let seed=448, before=0, after=0;
const counted=Function('PCP', 'return ('+rows.toString()+')')({
  ...PCP,eventOpen104(...args){after++;return PCP.eventOpen104(...args)}
});
const random=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<1000;i++){
  const now=start+random(8760)*hour, h=new Date(now).getHours();
  const a={...adv,unlocked:48+random(40),gifts:{}};
  const s={dexCaught:[],dexLost:[],dexShiny:[],wildGifts:{}};
  for(const [id,,name] of rules){
    const status=random(5);
    if(status===1||status===2)s.dexCaught.push(id);
    if(status===2)s.dexShiny.push(id);
    if(status===3)s.dexLost.push(id);
    if(!random(4)) (random(2)?s.wildGifts:a.gifts)['rotom-'+name]=1;
  }
  const expected=[];
  for(const [id,ch,name,route,active] of rules){
    const key='rotom-'+name, repeat=!!(s.wildGifts[key]||a.gifts[key]);
    if(ch>a.unlocked)continue;
    before++; // Previous filter checked weather immediately after chapter unlock.
    if(s.dexCaught.includes(id)||s.dexShiny.includes(id))continue;
    if(id!==479&&!repeat&&!s.dexCaught.includes(479)&&!s.dexLost.includes(479))continue;
    if(active(h<8||h>=20,PCP.rotomWeather(ch,route,now)))expected.push([id,repeat]);
  }
  assert.deepEqual(counted(s,a,now).map(r=>[r.rule.id,r.repeat]).sort(),expected.sort(),'case '+i);
}
assert.ok(after<=before*0.8);
console.log('eventOpen104 calls',before,'->',after);
console.log('rotom448 OK: 6 forms, 126 phase/weather checks, 1000 filter scenarios');
