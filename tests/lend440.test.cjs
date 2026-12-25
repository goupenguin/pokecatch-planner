'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const day=PCP.ugDate(),ids=['a','b','c'];
const s={seed:{id:1,since:5},story:{unlocked:101,badges:[]},ugGoal:'money',eventTeams:{'under:0':ids},
  under:{day,used:{},sent:1,slots:[],next:['flooded','ancient'],extra:1,regionBlocked:[],best:150},
  mons:[1,4,7].map((i,j)=>({i,u:ids[j],w:'box',l:70,r:1,s:0}))};
const raw={day,used:{'f:demo:y':1},copies:{'f:demo:x':{uid:'f:demo:x',id:149,rank:5,level:100,shiny:true,
  lent:{from:'demo',u:'x',name:'do not keep'},taste:{h:'atk',up:{spe:18},note:'private'}}}};
const card={uid:'f:demo:x',i:149,l:100,r:5,s:1,bonus:15};
const fl=PCP.ugLendSave440(raw),read=(rows=[card],snap=s,view=fl,slots=ids)=>PCP.ugLendOffers440(snap,0,view,rows,slots,data.species.sp);
const offers=read();
assert.equal(offers.length,1);
assert.equal(offers[0].taste,null);
assert.doesNotMatch(JSON.stringify([fl,offers]),/demo|private|do not keep/);
assert.equal(read([]).length,0);
assert.equal(read([card,card]).length,1);
for(const edit of [{locked:true},{uid:'f:demo:y'},{i:150},{l:101},{r:6},{uid:'npc'},{bonus:20},{selected:true}])
  assert.equal(read([{...card,...edit}]).length,0);
for(const change of [{seed:null},{story:{unlocked:62}},{eventTeams:{...s.eventTeams,'under:1':[card.uid]}},
  {eventTeams:{...s.eventTeams,'raid:kanto':[card.uid]}},{under:{...s.under,used:{[card.uid]:1}}},
  {under:{...s.under,slots:[{mons:[card.uid]}]}},{under:{...s.under,day:'old'}}])
  assert.equal(read([card],{...s,...change}).length,0);
assert.equal(read([card],s,{...fl,day:'old'}).length,0);
assert.equal(read([card],s,PCP.ugLendSave440({...raw,used:{'f:demo:y':1,'f:demo:w':1,'f:demo:z':1}})).length,0);
const selected=[card.uid,'b','c'],picked={...s,eventTeams:{'under:0':selected}},pickedRow={...card,selected:true};
assert.equal(read([card],picked,fl,selected).length,0);
assert.equal(read([pickedRow],picked,null,selected).length,0);
const checked=read([pickedRow],picked,fl,selected);
assert.equal(checked[0].taste.up.spe,18);
assert.equal(checked[0].selected,true);
assert(!PCP.ugRoster(picked).valid(selected,0),'never inject a copy into batch dispatch');
const ev=PCC.ugLootEV(350);
for(const k of ['legend','direct','mega','geode2','geode1','geode0','plate','fossil','depth'])
  assert.equal(PCP.ugLendPayout440(k,ev,350,15),PCP.ugPayout161(k,ev,350));
for(const k of ['money','shards','rare','exp','berry','evo'])
  assert.equal(PCP.ugLendPayout440(k,ev,350,15),ev[k]*1.15);
assert.equal(PCP.ugLendPayout440('value',ev,350,15),ev.value+(ev.value-ev.fossil*10000)*15/100);
const job={k:'ugPicker',bay:0,b:'flooded',start:1,locked:[]},run=(j,snap=s)=>PCJ.run({...job,...j},snap,'lend440');
const before=JSON.stringify(s),owned=run({}),base=ids;
const compare=run({lend440:{base,slot:-1,offers}});
assert.equal(compare.team,undefined);
const v=compare.borrow440;
assert(v.better&&v.after.value>v.before.value&&ids[v.slot]===v.out);
assert.equal(v.offer,offers[0].u);
const exact=run({lend440:{base,slot:0,offers:checked}},picked);
assert(exact.borrow440.selected&&exact.borrow440.out==='a');
assert.equal(run({lend440:{base,slot:-1,offers:[]}}).none,1);
assert.equal(run({locked:['b'],lend440:{base,slot:-1,offers}}).none,1);
assert(run({lend440:{base:['a','b',null],slot:2,offers}}).borrow440.before===null);
assert.equal(JSON.stringify(s),before);
assert.deepEqual(run({}),owned);
let fast=0,full=0;
const screened=new Set();
function track(team){
  fast++;
  const i=team.findIndex(m=>m.u.startsWith('lend440-'));assert(i>=0);
  screened.add(team[i].u+'@'+i);
}
const f=PCC.ugDepthFast,g=PCC.ugDepth;
PCC.ugDepthFast=(...a)=>{track(a[1]);return f(...a)};
PCC.ugDepth=(...a)=>{if(a[4]===96)full++;else track(a[1]);return g(...a)};
const all=Array.from({length:90},(_,j)=>({...card,uid:'f:local'+(j/3|0)+':'+j,l:100-(j/10|0),i:[149,3,6,9,18,65,130,376,445,94][j%10],bonus:[3,6,10,15][j%4]}));
const result=run({lend440:{base,slot:-1,offers:read(all)}});
// #30 supersedes the old 14-card shortlist: every legal slot gets one
// screening pass. Preserve the 96-run replay cap, including the original team.
const expected=new Set();
for(const offer of read(all))for(let i=0;i<3;i++){
  const t=s.mons.slice();t[i]=offer;
  if(PCC.ugSupports('flooded',offer.i)&&PCC.teamLegal(t,PCC.BOSSRULE.ug))expected.add(offer.u+'@'+i);
}
assert.equal(expected.size,270);
assert.deepEqual(screened,expected);
assert(result.borrow440&&fast===expected.size&&full===7);
console.log('PASS lend440 native availability, selection, stale, cap, collisions, payout, owned fallback; 90 offers', {fast,full});
