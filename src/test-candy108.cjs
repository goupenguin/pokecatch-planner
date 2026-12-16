'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]?path.resolve(process.argv[2]):__dirname;
global.self=global;
for(const k of ['cf','core','calc'])require(root+'/'+k+'.js');
const F=PCF,P=PCP,C=PCC;
const D=Object.fromEntries(['species','bloc','live'].map(k=>[k,require(root+'/data/'+k+'.json')]));
C.setData(D);
const raw=fs.readFileSync(root+'/app.js','utf8');
const stamp=Date.parse('2026-12-15T22:59:59Z'),day='2026-12-15';
const story={badges:['Maître Hoenn','Maître Kalos'],unlocked:101};
const last={day,type:'water',at:stamp-50000,floor:48,team:['7'],got:F.predictRewards(48)};
const s={story,mons:[],seed:{since:325,id:12},candy:{played:day,last,runs:2}};
const daily=(state,now=stamp)=>P.eventDaily(state,'candy',now);
assert.equal(daily(s).left,0);
assert.equal(daily(s,stamp+1000).left,2);
assert.equal(daily({...s,story:{badges:[]},candy:null}).left,0);
assert.equal(daily({...s,story:{badges:['Maître Hoenn']},candy:null}).left,1);
assert.equal(daily({...s,candy:{played:day}}).left,1);
assert.equal(daily({...s,candy:{played:day,runs:1,run:{}}}).left,0);
assert.equal(daily({...s,candy:{played:day,runs:1,run:{}}}).remaining,1);
const program8=P.day8({v:1,day,candy:{day,type:'water',reset:stamp-500}},day);
assert.equal(program8.candyReset,stamp-500);
assert.equal(daily({...s,program8}).left,1);
assert.equal(daily({...s,program8,candy:{...s.candy,last:{...last,at:stamp}}}).left,0);
assert.notEqual(P.programKey106(program8),P.programKey106({...program8,candyReset:0}));
const st={pick:'fire',pickDay:day,day:{candy:{day,type:'ice'}}};
assert.deepEqual(F.preview108({program8},st,day),{ty:'fire',c:{type:'water',day},preview:true});
assert.equal(F.preview108({program8},st,'2026-12-16').ty,null);
assert.equal(st.pick,null);
assert.equal(F.preview108({program8},st,day).ty,'water');
assert.equal(F.preview108({},st,day).ty,'ice');
const slim=P.slim({candy:{run:{floor:30,got:{'exp-candy-xl':8}},last}}, {});
assert.deepEqual(slim.candy.last.got,last.got);
assert.equal(slim.candy.run.got['exp-candy-xl'],8);
assert.equal(slim.candy.run.got['rare-candy'],0);
assert.equal(F.rewardAt(0).n,0);
assert.deepEqual(F.predictRewards(30),{'exp-candy-xl':51,'exp-candy-big':4,'rare-candy':15});
assert.equal(F.predictRewardsAvg([9.9,10])['rare-candy'],2.5);
for(let n=0;n<=175;n++){
  const got=F.predictRewards(n),pass=F.predictRewards(n+1),next=F.nextPay108(n);
  assert.equal(next.floor,Math.floor(n/5)*5+5);
  if((n+1)%5!==0)assert.deepEqual(got,pass);
  else{
    assert.equal(pass[next.item]-got[next.item],next.n);
    assert.equal(pass['rare-candy']-got['rare-candy'],[10,20,30,50,70,90,110,130,150,170].includes(n+1)?5:0);
  }
}
assert.equal(F.nextPay108(49,[48,49,50,51]).passes,2);
const log=P.audit7(s,null,stamp);
log.events.push({kind:'candy',day,team:'["7"]',type:'water',t:stamp-80000,forecast:F.predictRewards(51),expected:51});
const result=P.audit7(s,log,stamp).events;
assert.equal(F.checkPay108(last,result).delta,-3);
for(const mismatch of [{at:11},{type:'grass'},{team:['8']},{day:'2026-12-16'}])assert.equal(F.checkPay108({...last,...mismatch},result),null);
const render=Function('SNAP','C','D','PCF','PCP','CFST','extra',`
const {reserve=0,raid=false,pick=null,history=[]}=extra;
const CF_TZH=PCF.ZH,TAB='candy',esc=String,nm=id=>D.species.sp[id]?.n||String(id),
  cacheGet=()=>null,config7=()=>({reserve}),activeRaid105=()=>({active:raid}),price106=()=>null,
  factoryBest=()=>'',auditRecord7=()=>({events:history}),team6=()=>'TEAM',advise105=()=>{},
  replayCard=()=>'LIVE',cfAsk=()=>{throw Error('unexpected compute')};
${raw.slice(raw.indexOf('function factoryFeed108('),raw.indexOf('let tower184=null,seq184=0;'))}
return candyCard();`);
const current=P.ugDate(),mon={u:'7',i:382,l:99,r:0,w:'box',x:0,s:1};
const snap={...s,travelTo:['kanto','kalos'],mons:[mon],items:{'rare-candy':1},program8:{day:current,candy:'water'},candy:{played:current,runs:2,last}};
function view(x,extra={}){
  const plan={};
  for(const type of ['fire','water']){
    plan['last|candy|'+type]={key:type};
    plan[type]={res:{type,avg:49,floors:[48,50],team:['7'],eventSignature:P.eventSignature(x,'candy'),rewards:F.predictRewards(49)}};
  }
  return render(x,C,D,F,P,{loaded:true,plan,pickDay:current,pick:extra.pick},extra);
}
const html=view(snap,{history:result});
assert.match(html,/上趟实收/);assert.match(html,/实战少 3 层/);assert.match(html,/盖欧卡/);assert.doesNotMatch(html,/LIVE|TEAM/);
assert.doesNotMatch(view(snap,{reserve:1}),/盖欧卡/);
assert.match(view(snap,{raid:true}),/限时团战留糖/);
const open={...snap,candy:{played:current,runs:1}};
assert.match(view(open),/LIVE/);
assert.match(view(open),/模拟 1 \/ 2 趟/);
assert.doesNotMatch(view(open,{pick:'fire'}),/LIVE/);
assert.match(view({...open,program8:null}),/今日属性待同步/);
const active=view({...open,candy:{played:current,runs:1,run:{day:current,floor:30,type:'water',got:{'exp-candy-xl':17}}}});
assert.match(active,/已过 29 层/);assert.match(active,/下一档 30 层/);assert.match(active,/本趟实收 · XL 17/);assert.doesNotMatch(active,/LIVE|TEAM/);
console.log('Candy factory 108 OK · daily windows, rewards 0–175, matched payout, reserve, training and UI');
