
'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global;
for(const f of ['combat-core569','core','calc','elite-earnings'])require('../chrome/'+f);
const E=PCElite876,D=Object.fromEntries(['species','guides','boss','xp','taste','evo','live','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const time=Date.parse('2026-12-29T05:00:00Z');
function sample(){
  const ids=[144,145,150,487,649,64901,386,248,473,461,464,471,131,409,142,376,149,9,130,229,3,429,65];
  return {...PCP.slim({trainer:{id:'sample',since:1},adv:{badges:['Forêt','Maître Kalos'],unlocked:102,gifts:{auroraticket:1}},team:[],
    mons:ids.map((id,i)=>({id,uid:'m'+i,level:100,rank:5})),dex:Object.fromEntries(ids.concat(38601,38602,38603).map(id=>[id,{caught:1}])),
    elite:{144:{r:{t:2},got:{1:'gem',2:'gem'}},145:{r:{t:0},t:5,got:{1:'gem',5:'item'}},649:{r:{t:5},cx:{caught:1}},386:{r:{t:5},cxf:{38603:{caught:12}}}},
    eliteLeague:{kanto:{t:2,gems:{1:null,2:'ice'}}}},{client640:true,client641:true}),bossNight:false,readAt:time,program8:{day:PCP.ugDate(time),mega:71501}};
}
const rows=s=>E.targets(s,D,PCC,time),find=(s,id)=>rows(s).find(r=>r.id===id);
test('74 award tracks, 370 stages, 75 separate shiny forms',()=>{
  const a=rows(sample());
  assert.equal(a.length,74);assert.equal(a.flatMap(r=>r.tiers).length,370);
  assert.equal(new Set(a.flatMap(r=>r.shiny.map(x=>x.bid))).size,75);
  assert.equal(a.filter(r=>r.kind==='roam').length,8);
  assert.equal(a.filter(r=>r.kind==='mega').length,8);
  assert.equal(a.filter(r=>r.kind==='league').length,6);
});
test('receipts, clears, old rewards, choices and shiny registration stay separate',()=>{
  const s=sample(),r=find(s,144),l=find(s,'kanto');
  assert.equal(r.best,2);assert.equal(r.tiers[2].title,'飞行传说宝石');
  assert.deepEqual(r.tiers.map(t=>t.state),['已领','已领','未领','未领','未领']);
  assert.equal(find(s,145).best,0);assert.equal(find(s,145).tiers[4].state,'已领');
  assert.equal(l.tiers[0].state,'待选');assert.equal(l.tiers[1].state,'已领');
  assert.match(l.tiers[4].title,/头像框/);
  assert.equal(find(s,386).shiny.filter(x=>x.caught).length,1);
  const g=find(s,649);assert.equal(g.shiny.length,5);assert.equal(g.shiny[0].registered,false);
  assert.equal(g.shiny.find(x=>x.bid===64901).open,true);
  assert.equal(find(s,487).tiers[0].type,'item');
  assert.equal(find(s,71501).tiers[2].type,'frame');
  delete s.elite876;assert.equal(find(s,144).tiers[0].state,'待核实');assert.equal(find(s,144).open,false);
});
test('only contiguous wins starting at the live tier can contribute new rewards',()=>{
  const s=sample(),r=find(s,144),m=new Map(),add=(i,w)=>m.set(r.tiers[i-1].key,{win:w,n:400});
  add(4,1);add(5,1);assert.equal(E.progress(r,m,.8).next,2);
  add(3,.7975);assert.equal(E.progress(r,m,.8).next,2);
  assert.equal(E.progress(r,m,.5).rewards.length,3);
  add(3,.8);assert.equal(E.progress(r,m,.8).next,5);
  assert.equal(E.progress({...r,open:false},m,.8).rewards.length,0);
  add(3,0);assert.equal(E.progress(r,m,0).next,2);
  add(3,1/400);assert.equal(E.progress(r,m,0).next,5);
  const old=find(s,145);m.set(old.tiers[0].key,{win:1,n:400});
  assert.equal(E.progress(old,m,.8).next,1);assert.equal(E.progress(old,m,.8).rewards.length,0);
});
test('ownership, underground, night, raid group and league entry gate gains',()=>{
  const s=sample();assert.equal(find(s,144).open,true);assert.equal(find(s,146).open,false);
  assert.equal(find(s,71501).open,false);
  s.elite[71501]={mcCaught:true,t:0};assert.equal(find(s,71501).open,true);
  s.program8.mega=73831;assert.equal(find(s,71501).open,false);
  s.dexCaught.push(484);s.mons.push({i:484,l:100,u:'484',w:'box'});
  assert.equal(find(s,484).open,false);s.bossNight=true;assert.equal(find(s,484).open,true);
  s.mons=s.mons.filter(x=>x.i!==144);assert.equal(find(s,144).open,false);
  s.story.badges=[];assert.equal(find(s,145).open,false);assert.equal(find(s,'kanto').open,false);
});
module.exports={sample,D,time};
test('playable bosses use the exact selected stage and restore active modes',()=>{
  const s=sample(),C=PCC,sh=C.shinyCtx(s);
  s.under={slots:[{mons:['m7','m12']}]};C.setTiers(s);
  const before=C.tierKey();
  for(const [bid,t,n] of [[144,3,400],[144,6,4000],[73831,2,2000],[64901,6,400],[243,3,400],[38601,2,400]]){
    const r=C.eliteTrial876(s,{bid,t},n,null,sh);
    assert.equal(C.tierKey(),before);assert.equal(r.n,n);assert.equal(r.team.length,6);
    assert.ok(!r.team.some(u=>s.under.slots[0].mons.includes(u)));
    C.setBattleMode(bid,Math.min(t,5),t===6);
    const team=C.zoneTeam164(s,r.team,bid,1);
    assert.equal(team.length,6);
    assert.equal(C.bossTrials661(bid,team,sh,n).trial.wins,r.wins);C.setTiers(s);
  }
  assert.throws(()=>C.eliteTrial876(s,{bid:64901,t:4},400),/资料/);
  assert.equal(C.tierKey(),before);
  const small={...s,mons:s.mons.slice(0,4)};
  C.setTiers(small);const smallKey=C.tierKey();
  assert.throws(()=>C.eliteTrial876(small,{bid:144,t:3},400),/六只/);
  assert.equal(C.tierKey(),smallKey);
});
test('league forecasts are products, not invented whole-series win counts',()=>{
  const s=sample(),gyms=D.story.chapters.filter(c=>c.league&&c.reg==='kanto').flatMap(c=>c.gyms);
  const r=PCC.eliteTrial876(s,{reg:'kanto',t:3},400,gyms);
  assert.equal(r.win,r.rounds.reduce((v,x)=>v*x,1));
  assert.equal(r.rounds.length,gyms.length);assert.equal(r.wins,undefined);
});
test('a saved guest is resolved from its live zone only; expiring the receipt blocks replay',()=>{
  const s=sample(),uid='f:example:1';
  s.mons=s.mons.filter(m=>[248,473,461,464,471].includes(m.i));
  s.eventTeams={'zone:144':[...s.mons.map(m=>m.u),uid]};
  s.zoneCopies507={day:PCP.ugDate(),copies:{[PCP.inputHash(uid)]:{i:149,l:100,r:5,s:1,sb:10}}};
  const cell={bid:144,t:3},r=PCC.eliteTrial876(s,cell,400);
  const team=E.restore(s,PCC,cell,r);
  assert.equal(team.length,6);assert.equal(team.filter(m=>m.borrowed).length,1);
  const k=E.trialKey(s,D,PCC);
  s.zoneCopies507.day='2000-01-01';
  assert.notEqual(E.trialKey(s,D,PCC),k);
  assert.equal(E.restore(s,PCC,cell,r).length,0);
  assert.throws(()=>PCC.eliteTrial876(s,cell,400));
});
test('combat memo ignores income, reads, clears, individual XP and receipts; eligibility is reapplied',()=>{
  const s=sample(),key=p=>E.trialKey({...s,...p},D,PCC,time),base=key({});
  for(const p of [{money:450,battles:2,readAt:99,elite876:{}},{mons:s.mons.map(m=>({...m,x:33}))},{elite:{144:{t:5}}}])assert.equal(key(p),base);
  for(const p of [{seed:{id:'other'}},{bossNight:!s.bossNight},{autoSwitch:false},{league89:{link:'johto'}},
    {under:{slots:[{mons:['m1']}]}},{mons:s.mons.map(m=>({...m,l:70}))},{mons:s.mons.map(m=>({...m,b:['growl']}))},
    {team:['m1']},{eventTeams:{'zone:144':['m2']}},{bossWeather:{144:'rain'}}])assert.notEqual(key(p),base);
  assert.notEqual(E.trialKey(s,D,PCC,time+864e5),base);
});
test('bulk skips solved stages and never overwrites a higher-confidence retest',()=>{
  const s=sample(),r=find(s,144),missing=find(s,146),m=new Map([['144/3',{n:4000,win:.2}]]);
  assert.deepEqual(E.batch([r,missing],m,400,true).map(x=>x.key),['144/4','144/5','144/6']);
  assert.equal(E.batch([r,missing],m,400,false).length,9);
  m.set('144/4',{n:400,win:.9});assert.equal(E.batch([r],m,400,true).length,2);
  assert.equal(E.batch([r],m,2000,true).length,3);
  assert.equal(E.reportValid({team:[1,2,3,4,5,6],wins:400,win:1,n:2000},r.tiers[0]),false);
});
test('Aurora requires the ticket, and Deoxys wins belong only to the current form',()=>{
  const s=sample(),id=E.weeklyForm(time);
  s.elite[386].t=2;s.elite[386].cx={won:1};s.elite876.forms=[];
  assert.equal(find(s,386).open,false);
  const copy=PCP.slim({trainer:{id:'test'},link:{stash:{items:{auroraticket:1}}},
    elite:{386:{r:{t:2},cxf:{[id]:{won:1}}}}},{client640:true});
  s.elite876=copy.elite876;
  let r=find(s,386);
  assert.equal(r.open,true);
  assert.deepEqual(r.shiny.filter(c=>c.open).map(c=>c.bid),[id]);
  s.elite876.formWins=[];
  assert.equal(find(s,386).shiny.some(c=>c.open),false);
});
test('hiding completed tracks requires every receipt and actual shiny registration',()=>{
  const s=sample();s.elite[144].t=5;s.elite[144].cx={caught:true};
  s.elite876.got[144]=['g','g','g','g','f'];
  assert.equal(E.finished(find(s,144)),false);
  s.dexShiny.push(144);
  assert.equal(E.finished(find(s,144)),true);
  s.elite876.got[144][0]='';
  assert.equal(E.finished(find(s,144)),false);
  s.league89.tiers.kanto=5;s.elite876.league.kanto=['ice','ice','ice','ice',null];
  assert.equal(E.finished(find(s,'kanto')),false);
  s.elite876.league.kanto[4]='ice';assert.equal(E.finished(find(s,'kanto')),true);
});
