'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const f of ['combat-core569','core','calc','compute','legend-pace'])require('../chrome/'+f);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,P=PCP,L=PCPad881;
PCJ.setData(D);
const at=Date.parse('2027-01-01T15:12:00Z');
const raw=()=>({trainer:{id:'pad-test',since:9},bossN:0,mons:[],dex:{},team:[],adv:{unlocked:0,chapter:0,badges:[]},elite:{},stats:{},items:{},buffs:{}});
const view=x=>P.slim(x,{client640:true,client641:true});

function profile(){
  const x=raw(),ids=[409,483,68,72571,534,589,646,149,212,637,609,64602,635,376,464,445];
  x.mons=ids.map((id,i)=>({id,uid:'unit-'+i,shiny:true,rank:5,level:100,xp:0}));
  x.dex=Object.fromEntries(ids.map(id=>[id,{caught:1,shiny:true}]));
  x.team=x.mons.slice(0,6).map(m=>m.uid);
  x.adv={unlocked:101,chapter:100,badges:['Forêt','Maître Kalos']};
  x.elite={646:{r:{t:5}}};return x;
}
const find=(s,id,time=at)=>{const {open,closed}=L.targets(s,D,C,time);return open.concat(closed).find(x=>x.bid===id)};
const s=view(profile()),before=JSON.stringify(s),row=find(s,646);
assert.equal(row.reason,'');assert.equal(row.shiny,true);
assert.equal(find(view(raw()),150).reason,'地区联盟未过');
assert.equal(find(s,150).shiny,false);assert.equal(find(s,150).reason,'');
assert.equal(find(s,145).reason,'所需图鉴未集齐');
assert.equal(find(s,243).reason,'需先在地图游走时捕获');
assert.equal(find({...s,elite:{646:{t:4}}},646).reason,'精英 I～V 不投球');
assert.equal(find({...s,elite:{646:{t:5,cx:{caught:true}}}},646).reason,'已毕业');
assert.equal(find({...s,elite:{646:{t:2,cx:{won:true}}}},646).reason,'');
assert.equal(find({...s,lockOnly:true},646).reason,'入口待同步');
assert.deepEqual(L.targets(view(raw()),D,C).open,[]);
assert.equal(L.targets(s,D,C).open.length+L.targets(s,D,C).closed.length,67);
const other=profile();other.items={'auroraticket':1,'douse-drive':1};
const forms=[386,38601,38602,38603];
for(const id of [...forms,649,64901,492,49201,488,491]){
  other.dex[id]={caught:1};
  other.mons.push({id,uid:'add-'+id,level:80});
  other.elite[id]={r:{t:5}};
}
const own=view(other),form=L.week(at).form;
assert.deepEqual(forms.filter(x=>!find(own,x).reason),[form]);
other.elite[386].cxf={[form]:{caught:true}};
assert.equal(find(view(other),form).reason,'已毕业');
assert.equal(find(own,64901).reason,'需先捕获本体异色');
other.elite[649].cx={caught:true};assert.equal(find(view(other),64901).reason,'');
assert.equal(find({...own,bossNight:false},492).reason,'夜间开放');
assert.equal(find({...own,bossNight:true},49201).reason,'白天开放');
assert.equal(find({...own,bossNight:true},492).reason,'');
for(const id of [488,491]){
  const nights=Array.from({length:8},(_,i)=>!find({...own,bossNight:true},id,at+i*864e5).reason);
  assert.equal(nights.filter(Boolean).length,2);
}
const t=PCJ.padTrial881(s,row),mini=PCJ.padTrial881(s,row,t);
assert.ok(L.valid(s,row,t)&&L.valid(s,row,mini));
assert.equal(t.team.length,6);assert.ok(mini.team.length>=4&&mini.team.length<=6);
assert.ok(t.ms>0&&mini.ms<=t.ms);
assert.ok(!L.valid(s,row,{...t,n:2000}));
const gone={...s,under:{...s.under,slots:[{mons:[t.team[0]]}]}};
assert.ok(!L.valid(gone,row,t));
assert.notEqual(L.combatKey(s,C,at),L.combatKey(gone,C,at));
const change=fn=>{const x=structuredClone(s);fn(x);return x};
assert.equal(L.combatKey(s,C,at),L.combatKey(change(x=>{x.mons[3].x+=22;x.bossN++;x.money=765;x.readAt++}),C,at));
assert.notEqual(L.combatKey(s,C,at),L.combatKey(change(x=>x.mons[2].r--),C,at));
assert.notEqual(L.combatKey(s,C,at),L.combatKey(s,C,at+864e5));
assert.notEqual(L.combatKey(s,C,at),L.combatKey(change(x=>x.seed.since++),C,at));
assert.notEqual(L.entryKey(s,C,row),L.entryKey({...s,eventTeams:{'zone:646':s.team.slice().reverse()}},C,row));
const guest='f:fixture:1',uids=[...s.team.slice(0,5),guest];
const loan={...s,eventTeams:{'zone:646':uids},zoneCopies507:{day:P.ugDate(),copies:{[P.inputHash(guest)]:{i:130,l:100,r:5,s:1,statMult:1.1}}}};
const guestIds=C.zoneTeam164(loan,uids,646,1).map(m=>m.u);
assert.equal(guestIds.length,6);assert.ok(PCJ.padTeam881(loan,row,guestIds)[5].borrowed);
const expired={...loan,zoneCopies507:{...loan.zoneCopies507,day:'2001-01-01'}};
assert.deepEqual(PCJ.padTeam881(expired,row,guestIds),[]);
assert.notEqual(L.entryKey(loan,C,row),L.entryKey(expired,C,row));
for(const r of [t,mini]){
  C.setTiers(s);C.setBattleMode(646,5,true);
  const result=C.bossTrials661(646,PCJ.padTeam881(s,row,r.team),C.shinyCtx(s),4000,{lossSteps667:true});
  assert.equal(r.wins,result.trial.wins);
  const total=result.trial.wins*result.trial.meanWinSteps+result.trial.lossSteps;
  assert.ok(Math.abs(r.ms-total*1120/result.trial.wins)<1e-6);
}
assert.equal(JSON.stringify(s),before);
const a={bid:151,shiny:true,ms:30000,wins:3999},b={bid:144,shiny:true,ms:20000,wins:3900};
assert.equal(L.estimate(null,1,3),null);
assert.equal(L.estimate(b.ms,4,0),20000);
assert.equal(L.estimate(b.ms,4,3),23000);
assert.equal(L.estimate(b.ms,1,3),53000);
const slow={...b,ms:L.estimate(b.ms,1,3)};
const wait=L.timeline(s,[slow],{at});
assert.equal(wait[0].ms,wait[0].pad*53000);
assert.equal(wait[19].total,(wait[19].balls-20)*53000);
assert.equal(L.timeline(s,[slow],{at,direct:true})[0].ms,wait[0].n*53000);
const list=L.timeline(s,[a,b],{at});
assert.equal(list.length,20);let used=0;
for(const [i,x] of list.entries()){
  const n=P.bossForecast736({...s,bossN:s.bossN+used},{mode:'fixed'}).first;
  assert.equal(x.n,n);assert.equal(x.pad,n-1);used+=n;
  assert.equal(x.balls,used);assert.equal(x.ms,(n-1)*b.ms);assert.equal(x.total,(used-i-1)*b.ms);
}
const direct=L.timeline(s,[a,b],{direct:true,at});
assert.equal(direct.length,2);assert.deepEqual(direct.map(x=>x.parts[0].bid),[b.bid,a.bid]);
assert.equal(direct[1].total,b.ms*list[0].n+a.ms*list[1].n);
assert.equal(L.timeline({...s,bossN:list[0].n-1},[a])[0].ms,0);
assert.equal(L.timeline({...s,bossN:list[0].n},[a])[0].n,list[1].n);
assert.equal(L.timeline(s,[])[0].ms,null);assert.equal(L.timeline(s,[],{direct:true}).length,0);
for(const patch of [{client640:false},{seed:null,trainer:null},{bossN:undefined},{bossN:-1}])assert.equal(L.timeline({...s,...patch},[a]),null);
const boosted={...s,legTries:{150:620},buffs:{capture:{key:'golden-razz-berry',until:at+1e6}}};
const normal={...a,bid:150,shiny:false,ms:5000};
const hit=P.bossForecast736(boosted,{tries:620,mult:1.5});
assert.ok(hit.first<list[0].pad);
const mixed=L.timeline(boosted,[normal,a],{at});
assert.equal(mixed[0].n,list[0].n);assert.equal(mixed[0].parts.length,2);
assert.equal(mixed[0].parts[0].balls,hit.first);assert.equal(mixed[0].parts[0].caught,true);
assert.equal(mixed[0].ms,hit.first*normal.ms+(list[0].pad-hit.first)*a.ms);
assert.equal(mixed[1].parts[0].bid,a.bid);
const expiredBerry={...boosted,buffs:{capture:{key:'golden-razz-berry',until:at+hit.first*normal.ms}}};
assert.equal(L.timeline(expiredBerry,[normal],{direct:true,at})[0].n,hit.base);
const nearly={...boosted,buffs:{capture:{key:'golden-razz-berry',until:at+hit.first*normal.ms+1}}};
assert.equal(L.timeline(nearly,[normal],{direct:true,at})[0].n,hit.first);
assert.equal(L.timeline(nearly,[{...normal,ms:L.estimate(normal.ms,4,1)}],{direct:true,at})[0].n,hit.base);
assert.equal(L.timeline(boosted,[normal],{direct:true,at})[0].n,hit.first);
// Same twenty hits as the uncached version on every live throw. Repaint,
// earned cash and changing battle counters must not replay twenty searches.
const scan=P.bossForecast736;let cold=0,warm=0;
L.reset();
P.bossForecast736=(...args)=>{warm++;return scan(...args)};
try{
  for(let i=0;i<51;i++){
    const x={...s,bossN:i,money:5000+i},cached=L.timeline(x,[a,b],{at});
    let bossN=i;
    for(const item of cached){
      const f=scan({...x,bossN},{mode:'fixed',limit:4096});cold++;
      assert.equal(item.n,f.first);bossN+=f.first;
    }
  }
  assert.ok(warm<=cold*.8);
  console.log('PAD881 same 51 snapshots × 20 periods, forecast calls',cold,'→',warm);
  const another={...s,seed:{id:'another',since:30}};
  assert.equal(L.timeline(another,[a])[0].n,scan(another,{mode:'fixed'}).first);
}finally{P.bossForecast736=scan}

// --- Substantive signature & read-only padSummary / snapshot ---
const baseSub=L.substantiveSig(s,D,C,at);
assert.equal(baseSub,L.substantiveSig(change(x=>{
  x.money=999999;x.battles=(x.battles||0)+42;x.wildN=(x.wildN||0)+7;x.readAt=(x.readAt||at)+3600000;
  x.savedAt435=(x.savedAt435||at)+3600000;x.lastTick=at+3600000;x.mons[3].x+=500;
  x.casino={coins:1234};x.trade107={offers:[{id:1,want:2}]};x.bossWeather={...(x.bossWeather||{}),243:'rain'};
}),D,C,at+3600000));
assert.notEqual(baseSub,L.substantiveSig(change(x=>x.mons[2].r--),D,C,at));
assert.notEqual(baseSub,L.substantiveSig({...s,eventTeams:{'zone:646':s.team.slice().reverse()}},D,C,at));
assert.notEqual(baseSub,L.substantiveSig({...s,bossN:s.bossN+1},D,C,at));
assert.notEqual(baseSub,L.substantiveSig({...s,elite:{...s.elite,646:{t:5,cx:{caught:true}}}},D,C,at));
assert.notEqual(baseSub,L.substantiveSig(gone,D,C,at));
assert.notEqual(baseSub,L.substantiveSig(loan,D,C,at));
assert.notEqual(baseSub,L.substantiveSig(change(x=>x.seed.since++),D,C,at));

// Real values from current save and fixed seed (never hardcoded 70/80)
const summaryKeys=['currentBall','nextHitBall','padBalls','totalBalls','remainingBalls','remainingMs','etaAt','confidence','sourceSnapshot'];
const sum0=L.padSummary(s,[a,b],{at,C,D});
assert.deepEqual(Object.keys(sum0),summaryKeys);
assert.equal(Object.isFrozen(sum0),true);
assert.equal(Object.isFrozen(sum0.sourceSnapshot),true);
assert.equal(sum0.currentBall,0);
assert.equal(sum0.nextHitBall,list[0].n);
assert.equal(sum0.padBalls,list[0].pad);
assert.equal(sum0.totalBalls,list[0].n);
assert.equal(sum0.remainingBalls,list[0].n);
assert.equal(sum0.remainingMs,list[0].pad*b.ms);
assert.equal(sum0.etaAt,at+list[0].pad*b.ms);
assert.equal(sum0.confidence,'high');
assert.equal(sum0.sourceSnapshot.asOf,at);
assert.equal(sum0.sourceSnapshot.bossN,0);
assert.equal(sum0.sourceSnapshot.leadBid,b.bid);
assert.ok(!JSON.stringify(sum0).includes('pad-test'));
assert.deepEqual(L.snapshot(s,[a,b],{at,C,D}),sum0);

// Advance bossN inside period 1, at hit-1, and into period 2
const stepIn=Math.min(5,Math.max(1,list[0].n-2));
const sumMid=L.padSummary({...s,bossN:stepIn},[a,b],{at:at+60000,C,D});
assert.equal(sumMid.currentBall,stepIn);
assert.equal(sumMid.nextHitBall,list[0].n);
assert.equal(sumMid.totalBalls,list[0].n);
assert.equal(sumMid.remainingBalls,list[0].n-stepIn);
assert.equal(sumMid.padBalls,list[0].n-stepIn-1);
assert.equal(sumMid.remainingMs,(list[0].n-stepIn-1)*b.ms);
assert.equal(sumMid.etaAt,at+60000+(list[0].n-stepIn-1)*b.ms);

const sumLast=L.padSummary({...s,bossN:list[0].n-1},[a,b],{at:at+120000,C,D});
assert.equal(sumLast.currentBall,list[0].n-1);
assert.equal(sumLast.nextHitBall,list[0].n);
assert.equal(sumLast.totalBalls,list[0].n);
assert.equal(sumLast.remainingBalls,1);
assert.equal(sumLast.padBalls,0);
assert.equal(sumLast.remainingMs,0);
assert.equal(sumLast.etaAt,at+120000);
assert.equal(sumLast.confidence,'high');

const sumNext=L.padSummary({...s,bossN:list[0].n},[a,b],{at:at+180000,C,D});
assert.equal(sumNext.currentBall,list[0].n);
assert.equal(sumNext.nextHitBall,list[0].n+list[1].n);
assert.equal(sumNext.totalBalls,list[1].n);
assert.equal(sumNext.remainingBalls,list[1].n);
assert.equal(sumNext.padBalls,list[1].pad);

// Different seeds produce different real fixed-seed hit targets
const altSeed={...s,seed:{id:'alt-seed-check',since:77}};
const altFirst=P.bossForecast736(altSeed,{mode:'fixed',limit:4096}).first;
const sumAlt=L.padSummary(altSeed,[a,b],{at,C,D});
assert.equal(sumAlt.nextHitBall,altFirst);
assert.equal(sumAlt.padBalls,altFirst-1);
assert.notEqual(sumAlt.nextHitBall,sum0.nextHitBall);
assert.ok(!JSON.stringify(sumAlt).includes('alt-seed-check'));

// Confidence levels: none / low / medium / high
assert.equal(L.padSummary({...s,client640:false},[a],{at,C,D}).confidence,'none');
assert.equal(L.padSummary({...s,client640:false},[a],{at,C,D}).currentBall,null);
assert.equal(L.padSummary({...s,bossN:null},[a],{at,C,D}).confidence,'none');
const sumLow=L.padSummary(s,[],{at,C,D});
assert.equal(sumLow.nextHitBall,list[0].n);
assert.equal(sumLow.remainingMs,null);
assert.equal(sumLow.etaAt,null);
assert.equal(sumLow.confidence,'low');
const sumMed=L.padSummary(s,[a],{at,C,D,done:1,total:3});
assert.equal(sumMed.confidence,'medium');

// --- Mounted view: hourly/time refresh & unrelated save reuse (0 worker relaunches) ---
function mockHost(){
  const boxes={};
  const getBox=id=>boxes[id]??={innerHTML:'',last881:undefined};
  return {
    isConnected:true,innerHTML:'',
    querySelector(sel){
      const m=/data-box="([^"]+)"/.exec(sel);
      if(m)return getBox(m[1]);
      return {textContent:'',value:'4',hidden:true,setAttribute(){}};
    },
    addEventListener(){},contains(){return true},boxes
  };
}
function mockMemo(){
  const m=new Map();
  return {
    key:(k,v)=>k+':'+v,
    get:k=>m.get(k),
    put:(k,v)=>m.set(k,v),
    clear:()=>m.clear()
  };
}
L.reset();
try{
  const openCount=L.targets(s,D,C,at).open.length;
  assert.ok(openCount>=2);
  let spawns=0,posted=0;
  const memo=mockMemo();
  const makeCtx=(snap,nowTs)=>({
    snap,D,C,memo,now:nowTs,base:'data/',
    name:id=>'#'+id,icon:()=>'',active:()=>true,calc(){},
    spawn(){
      spawns++;
      let alive=true,snapRef=null;
      const w={
        onmessage:null,onerror:null,onmessageerror:null,
        terminate(){alive=false},
        postMessage(msg){
          posted++;
          if(msg.snap)snapRef=msg.snap;
          const res=PCJ.padTrial881(snapRef,msg.entry,msg.lineup);
          if(alive&&w.onmessage)w.onmessage({data:{t:'pad881',key:msg.entry.key,result:res}});
        }
      };
      return w;
    }
  });
  const host=mockHost();
  const sWithSig={...s,_calcSig:'sig-initial',readAt:at};
  L.mount(host,makeCtx(sWithSig,at));
  assert.equal(spawns,1);
  assert.equal(posted,openCount);
  const snap1=L.snapshot();
  assert.equal(Object.isFrozen(snap1),true);
  assert.equal(snap1.confidence,'high');
  assert.equal(snap1.currentBall,0);
  assert.equal(snap1.nextHitBall,list[0].n);
  assert.equal(snap1.padBalls,list[0].pad);
  assert.equal(snap1.totalBalls,list[0].n);
  assert.equal(snap1.remainingBalls,list[0].n);
  assert.ok(snap1.remainingMs>0);
  assert.equal(snap1.etaAt,Math.round(at+snap1.remainingMs));
  assert.equal(snap1.sourceSnapshot.done,openCount);
  assert.equal(snap1.sourceSnapshot.total,openCount);

  // 1) Pure hourly/time refreshes update summary & ETA only, never spawn worker
  const snapH1=L.refreshTime(at+3600000);
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(snapH1.remainingMs,snap1.remainingMs);
  assert.equal(snapH1.etaAt,Math.round(at+3600000+snap1.remainingMs));
  assert.equal(snapH1.sourceSnapshot.asOf,at+3600000);

  const snapH2=L.refreshTime(at+7200000);
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(snapH2.etaAt,Math.round(at+7200000+snap1.remainingMs));

  // 2) Unrelated save changes (same _calcSig, absent _calcSig, and unrelated _calcSig change)
  const noisy1={...sWithSig,money:8888,battles:99,wildN:55,readAt:at+3600000};
  L.mount(host,makeCtx(noisy1,at+3600000));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(L.snapshot().etaAt,Math.round(at+3600000+snap1.remainingMs));

  const noisyNoSig=change(x=>{x.money=4321;x.mons[3].x+=99;x.readAt=at+5400000;x.casino={coins:77};});
  L.mount(host,makeCtx(noisyNoSig,at+5400000));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(L.snapshot().etaAt,Math.round(at+5400000+snap1.remainingMs));

  const noisyDiffSig={...noisyNoSig,_calcSig:'sig-unrelated-trade',trade107:{offers:[{id:25,want:1}]}};
  L.mount(host,makeCtx(noisyDiffSig,at+7200000));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(L.snapshot().etaAt,Math.round(at+7200000+snap1.remainingMs));

  // 3) bossN advances: 0 workers, summary ball counts & ETA update accurately
  const liveThrow={...sWithSig,bossN:stepIn,readAt:at+7260000};
  L.mount(host,makeCtx(liveThrow,at+7260000));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  const snapThrow=L.snapshot();
  assert.equal(snapThrow.currentBall,stepIn);
  assert.equal(snapThrow.nextHitBall,list[0].n);
  assert.equal(snapThrow.totalBalls,list[0].n);
  assert.equal(snapThrow.remainingBalls,list[0].n-stepIn);
  assert.equal(snapThrow.padBalls,list[0].n-stepIn-1);
  assert.ok(snapThrow.remainingMs<snap1.remainingMs);

  // 4) Standalone padSummary(newSnap) without rows reuses mounted view's verified combat rows
  const reused=L.padSummary({...sWithSig,bossN:stepIn+1},{at:at+7320000,C,D});
  assert.equal(reused.currentBall,stepIn+1);
  assert.equal(reused.nextHitBall,list[0].n);
  assert.ok(reused.remainingMs>0&&reused.remainingMs<snapThrow.remainingMs);
  assert.equal(reused.confidence,'high');

  // 5) Re-mount on new DOM host even after external memo eviction -> 0 new workers
  memo.clear();
  const host2=mockHost();
  L.mount(host2,makeCtx(liveThrow,at+7380000));
  assert.equal(spawns,1);assert.equal(posted,openCount);

  // 6) Capture berry expiry on pure time refresh -> 0 workers, ETA & hit update
  const berrySnap={...sWithSig,bossN:0,legTries:{150:620},buffs:{capture:{key:'golden-razz-berry',until:at+1e6}}};
  L.mount(host2,makeCtx(berrySnap,at));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  const berryBefore=L.snapshot();
  const berryAfter=L.refreshTime(at+1.1e6);
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(berryAfter.sourceSnapshot.asOf,at+1.1e6);
  assert.equal(berryBefore.sourceSnapshot.asOf,at);
  const directBerryOn=L.padSummary(berrySnap,[normal],{direct:true,at,C,D});
  const directBerryOff=L.padSummary(berrySnap,[normal],{direct:true,at:at+1.1e6,C,D});
  assert.equal(directBerryOn.nextHitBall,hit.first);
  assert.equal(directBerryOff.nextHitBall,hit.base);
  assert.ok(directBerryOff.remainingMs>=directBerryOn.remainingMs);
  assert.ok(directBerryOff.etaAt>directBerryOn.etaAt);

  // 6b) Actual hourly/edge transition timer callback refreshes summary & ETA without launching worker
  const origSetTimeout=global.setTimeout,origClearTimeout=global.clearTimeout;
  const timers=[];
  global.setTimeout=(fn,ms)=>{const id={mockTimer:true,fn,ms,cleared:false};timers.push(id);return id};
  global.clearTimeout=id=>{if(id&&id.mockTimer)id.cleared=true;else origClearTimeout(id)};
  try{
    L.mount(host2,makeCtx({...sWithSig,bossN:stepIn},at));
    assert.equal(spawns,1);assert.equal(posted,openCount);
    const activeTimer=timers.filter(x=>!x.cleared).pop();
    assert.ok(activeTimer&&typeof activeTimer.fn==='function');
    const beforeEta=L.snapshot().etaAt;
    activeTimer.fn();
    assert.equal(spawns,1);assert.equal(posted,openCount);
    assert.ok(L.snapshot().etaAt>=beforeEta);
  }finally{global.setTimeout=origSetTimeout;global.clearTimeout=origClearTimeout}

  // 6c) Boss stage graduation (closing 646) reuses remaining open bosses with 0 new workers
  L.mount(host2,makeCtx({...sWithSig,elite:{...sWithSig.elite,646:{t:5,cx:{caught:true}}}},at));
  assert.equal(spawns,1);assert.equal(posted,openCount);
  assert.equal(L.snapshot().sourceSnapshot.total,openCount-1);

  // 7) Editing 1 target team invalidates only that 1 boss, not the full batch
  const editOneTeam={...sWithSig,eventTeams:{'zone:646':s.team.slice().reverse()}};
  L.mount(host2,makeCtx(editOneTeam,at));
  assert.equal(spawns,2);assert.equal(posted,openCount+1);

  // 8) Dispatching a mon changes combatKey -> recomputes cleanly
  L.mount(host2,makeCtx({...gone,_calcSig:'sig-gone'},at));
  assert.equal(spawns,3);assert.equal(posted,openCount+1+openCount);

  // 9) Changing seed/account resets and recomputes for the new seed
  const nextAccount=change(x=>{x.seed={id:'second-acct',since:42};x._calcSig='sig-acct2'});
  L.mount(host2,makeCtx(nextAccount,at));
  assert.equal(spawns,4);assert.equal(posted,openCount+1+openCount+openCount);
  assert.equal(L.snapshot().nextHitBall,P.bossForecast736(nextAccount,{mode:'fixed',limit:4096}).first);
}finally{L.reset()}

assert.equal(JSON.stringify(s),before);
console.log('PASS PAD881 67 form gates, 20 periods, shared rolls, reserve and retire, pity, berry expiry, team, loss time, cache, guest, dispatch, reuse & padSummary');
