'use strict';
// Offline synthetic tests for UG888:
// 1. Auto-start floor selection on friend loans (ugStart=0) vs manual start unchanged
// 2. Selection, joint scheduling (joint-loans.js) & dispatch input consistency (incl. turns & plates)
// 3. >24 friend screening preserving 15% friendship bonus & cross-team substitutes
// 4. ugGem745 pricing verification (monotone with geo[4], 0% friendship multiplier on geodes)
// 5. Offline synthetic 1500-mon / 90-friend stress, fixed vs expected comparison & call-budget guard
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f);
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);

const allDex=Object.keys(D.species.sp).map(Number).filter(id=>id<=721);
const day=PCP.ugDate();

// ---------------------------------------------------------------------------
// 1. Exact compareLend440 repro: ugGoal=mega, ugStart=0, best=260, volcanic,
//    own [130, 149, 248] lv80 r1, friend lv100 r5 shiny 74451, seq=2:
//    start=1 -> 0 mega geodes, start=150 -> floor 227 -> 1 mega geode.
// ---------------------------------------------------------------------------
{
  const mons=[130,149,248].map((i,j)=>({i,u:'m'+j,l:80,r:1,s:0,w:'box',b:[]}));
  const offer={u:'lend440-garchomp',i:74451,l:100,r:5,s:1,bonus:15,borrowed:true};
  const snap={
    seed:{id:411,since:5},client640:false,localUnder689:true,
    story:{unlocked:101,badges:['Forêt','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    dexShiny:allDex,ugGoal:'mega',ugStart:0,eventTeams:{},
    under:{day,used:{},sent:0,slots:[],next:['volcanic'],extra:0,regionBlocked:[],
      best:260,seq:2,seqKnown252:true,rules640:true,megaReady:true,opened4:0,geodes:[0,0,0,0,0]},
    mons
  };
  PCC.setTiers(snap);
  const shFixed={...PCC.shinyCtx(snap),ugXp123:PCC.candyRules(snap)};
  // Independently verify ground truth for [130, 149, 74451] at start=1 vs start=150
  const gtOwn1=PCC.ugFixed252('volcanic',mons,shFixed,1,snap.seed,2);
  const gtOwn150=PCC.ugFixed252('volcanic',mons,shFixed,150,snap.seed,2);
  const gtLoan1=PCC.ugFixed252('volcanic',[mons[0],mons[1],offer],shFixed,1,snap.seed,2);
  const gtLoan150=PCC.ugFixed252('volcanic',[mons[0],mons[1],offer],shFixed,150,snap.seed,2);
  assert.equal(PCP.ugPreview(snap,1,gtOwn1.floor,0).geo[4],0);
  assert.equal(gtOwn150.floor,149,'own lv80 r1 wipes immediately at 150F');
  assert.equal(PCP.ugPreview(snap,150,gtOwn150.floor,0).geo[4],0);
  assert.equal(PCP.ugPreview(snap,1,gtLoan1.floor,0).geo[4],0,'1F yields 0 mega geodes');
  assert.equal(gtLoan150.floor,227,'150F reaches floor 227');
  assert.equal(PCP.ugPreview(snap,150,gtLoan150.floor,0).geo[4],1,'150F to 227 yields 1 mega geode');

  const baseJob={k:'ugPicker',bay:0,b:'volcanic',start:1,locked:[],fixed252:true,offset252:0,
    lend440:{auto472:true,joint535:true,base:['m0','m1','m2'],slot:-1,offers:[offer],rebalance689:[]}};

  // Auto-start (ugStart=0) fixed mode MUST jump to 150F and capture the 1 mega geode
  const autoFixed=PCJ.run(baseJob,snap,'ug888-auto-fixed');
  assert(autoFixed.borrow440?.better,'auto-start fixed must detect 150F gain');
  assert.equal(autoFixed.start,1,'request baseline start remains 1');
  assert.equal(autoFixed.borrow440.start,150);
  assert.equal(autoFixed.borrow440.after.start,150);
  assert.equal(autoFixed.borrow440.after.floor,227);
  assert.equal(autoFixed.borrow440.after.value,1);
  assert.equal(autoFixed.borrow440.after.fixed252.start,150);
  assert.equal(autoFixed.borrow440.after.fixed252.loot.geo[4],1);
  assert.equal(autoFixed.borrow440.planned.start,1);
  assert.equal(autoFixed.borrow440.planned.value,0);
  assert(autoFixed.borrow440.after.estimate?.range?.length===2,'statistical estimate preserved');

  // Manual start (ugStart=1) MUST stay strictly at 1F (unchanged)
  const manual1=PCJ.run(baseJob,{...snap,ugStart:1},'ug888-man1');
  assert.equal(manual1.none,1,'manual start=1 must not jump to 150F');
  assert.equal(manual1.compared514.before.value,0);
  assert.equal(manual1.compared514.after.value,0);
  assert.equal(manual1.compared514.after.start,undefined);

  // Manual start (ugStart=150) at job.start=150 stays at 150F and matches fixed value
  const manual150=PCJ.run({...baseJob,start:150},{...snap,ugStart:150},'ug888-man150');
  assert(manual150.borrow440?.better);
  assert.equal(manual150.start,150);
  assert.equal(manual150.borrow440.after.floor,227);
  assert.equal(manual150.borrow440.after.value,1);

  // Auto-start (ugStart=0) statistical/expected mode MUST also select 150F and match exact 96-trial EV
  const statSnap={...snap,localUnder689:false};
  const autoStat=PCJ.run({...baseJob,fixed252:false},statSnap,'ug888-auto-stat');
  const man1Stat=PCJ.run({...baseJob,fixed252:false},{...statSnap,ugStart:1},'ug888-man1-stat');
  assert(autoStat.borrow440?.better);
  assert.equal(autoStat.borrow440.start,150);
  assert.equal(autoStat.borrow440.after.start,150);
  assert(autoStat.borrow440.after.value>man1Stat.borrow440.after.value,'150F expected mega geode EV beats 1F EV');
  {
    const samples=[];
    const team=autoStat.borrow440.team.map(u=>u===offer.u?offer:mons.find(m=>m.u===u));
    PCC.ugDepth('volcanic',team,PCC.shinyCtx(statSnap),150,96,7,samples);
    const exactEv=samples.reduce((sum,f)=>sum+PCP.ugLendPayout440('mega',PCC.ugLootEV(f,150,statSnap.under),f,15),0)/96;
    assert(Math.abs(autoStat.borrow440.after.value-exactEv)<1e-12,'zero precision change in 96-trial EV');
  }

  // Non-auto472 manual lend tab preview also respects ugStart=0 vs ugStart=1
  const previewJob={k:'ugPicker',bay:0,b:'volcanic',start:1,locked:[],lend440:{base:['m0','m1','m2'],slot:-1,offers:[offer]}};
  const prevAuto=PCJ.run(previewJob,statSnap,'ug888-prev-auto');
  const prevMan1=PCJ.run(previewJob,{...statSnap,ugStart:1},'ug888-prev-man1');
  assert.equal(prevAuto.start,1,'rec.start preserves job.start for receipt match');
  assert.equal(prevAuto.borrow440.start,150);
  assert(prevAuto.borrow440.after.value>prevMan1.borrow440.after.value);
  assert.equal(prevMan1.borrow440.start,undefined);

  // Joint-loans integration: pick.start and pick.baseStart match chosen vs planned start
  const local=new Map([[offer.u,{...offer,u:'f:friend1:g1'}]]);
  const choices=PCP.loanOptions535({team:['m0','m1','m2'],start:1},autoFixed,local,[],null,true);
  const solved=PCP.jointLoans535([choices],{},{bases689:[['m0','m1','m2']]});
  assert.equal(solved.gain,1);
  assert.equal(solved.borrow,1);
  assert.equal(solved.picks[0].start,150);
  assert.equal(solved.picks[0].baseStart,1);
  assert.equal(solved.picks[0].cmp.after.fixed252.start,150);

  // Tamper guards in joint-loans.js
  const badStart=structuredClone(autoFixed);
  badStart.alternatives535[0].start=100;
  assert.throws(()=>PCP.loanOptions535({team:['m0','m1','m2'],start:1},badStart,local,[],null,true),/起始层不一致/);
  const badSolo=structuredClone(autoFixed);
  delete badSolo.alternatives535;
  badSolo.borrow440.start=100;
  assert.throws(()=>PCP.loanOptions535({team:['m0','m1','m2'],start:1},badSolo,local,[],null,true),/起始层不一致/);
  const badFixed=structuredClone(autoFixed);
  badFixed.alternatives535[0].after.fixed252.start=75;
  assert.throws(()=>PCP.loanOptions535({team:['m0','m1','m2'],start:1},badFixed,local,[],null,true),/起始层不一致/);

  // Depth goal instant-wipe guard: wiping at 150F (floor=149, cleared=0) must NOT beat 1F clearing
  const weakMons=[1,4,7].map((i,j)=>({i,u:'w'+j,l:20,r:0,s:0,w:'box',b:[]}));
  const weakOffer={u:'lend440-w',i:25,l:20,r:0,s:0,bonus:15,borrowed:true};
  const weakSnap={...snap,ugGoal:'depth',mons:weakMons};
  const weakRes=PCJ.run({...baseJob,lend440:{...baseJob.lend440,base:['w0','w1','w2'],offers:[weakOffer]}},weakSnap,'ug888-wipe');
  const bestWeak=weakRes.borrow440?.after||weakRes.compared514?.before;
  assert.equal(bestWeak.start,1,'instant wipe at 150F must never win as fake depth 149');

  // Own-team floor upgrade guard: if own team itself gets equal/better at 150F, do NOT waste a loan
  const strongOwn=[74451,149,130].map((i,j)=>({i,u:'s'+j,l:100,r:5,s:1,w:'box',b:[]}));
  const strongSnap={...snap,mons:strongOwn};
  const sameOffer={u:'lend440-dup',i:248,l:100,r:5,s:1,bonus:15,borrowed:true};
  const ownUpRes=PCJ.run({...baseJob,lend440:{...baseJob.lend440,base:['s0','s1','s2'],offers:[sameOffer]}},strongSnap,'ug888-ownup');
  if(!ownUpRes.borrow440?.better){
    assert(ownUpRes.owned689?.some(o=>o.start===150&&o.after.value>=1),'own team upgrades start to 150F without spending a loan');
    const ownChoices=PCP.loanOptions535({team:['s0','s1','s2'],start:1},ownUpRes,new Map([[sameOffer.u,{...sameOffer,u:'f:f2:x'}]]),[],null,true);
    const ownSolved=PCP.jointLoans535([ownChoices],{},{bases689:[['s0','s1','s2']]});
    assert.equal(ownSolved.borrow,0);
    assert.equal(ownSolved.picks[0].start,150);
  }
  console.log('PASS 1/5 compareLend440 volcanic mega 1F->0 vs 150F->227(1), manual unchanged, joint-loans & wipe/own guards');
}

// ---------------------------------------------------------------------------
// 2. Multi-bay turns + plate depletion with ugStart=0 vs independent DFS oracle
// ---------------------------------------------------------------------------
{
  const biomes=['volcanic','flooded'];
  const weakBay1=[
    {i:376,u:'b0',l:80,r:1,s:0,w:'box',b:[]},
    {i:445,u:'b1',l:80,r:1,s:0,w:'box',b:[]},
    {i:373,u:'b2',l:80,r:1,s:0,w:'box',b:[]}
  ];
  const strongBay1=[
    {i:376,u:'b0',l:100,r:5,s:1,w:'box',b:[]},
    {i:445,u:'b1',l:100,r:5,s:1,w:'box',b:[]},
    {i:64602,u:'b2',l:100,r:5,s:1,w:'box',b:[]}
  ];
  const bay0Mons=[
    {i:130,u:'a0',l:80,r:1,s:0,w:'box',b:[]},
    {i:149,u:'a1',l:80,r:1,s:0,w:'box',b:[]},
    {i:248,u:'a2',l:80,r:1,s:0,w:'box',b:[]}
  ];
  const bases=[['a0','a1','a2'],['b0','b1','b2']];
  const guests=[
    {u:'lend440-g0',i:74451,l:100,r:5,s:1,bonus:15,borrowed:true,group:PCP.inputHash('fr0')},
    {u:'lend440-g1',i:384,l:100,r:5,s:1,bonus:10,borrowed:true,group:PCP.inputHash('fr1')}
  ];
  const local=new Map(guests.map((m,i)=>[m.u,{...m,u:'f:fr'+i+':card'}]));
  for(const [tag,bay1,baseStarts,plateOpen,plateRemaining252,requireJump] of [
    ['auto-jump',weakBay1,[1,1],false,0,true],
    ['plate-depletion',strongBay1,[1,150],true,1,false]
  ]){
    const snap={
      seed:{id:411,since:5},client640:false,localUnder689:true,
      story:{unlocked:101,badges:['Forêt','Maître Kalos']},
      travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
      dexShiny:allDex,ugGoal:'mega',ugStart:0,eventTeams:{},
      under:{day,used:{},sent:0,slots:[],next:biomes,extra:1,regionBlocked:[],
        best:260,seq:2,seqKnown252:true,rules640:true,megaReady:true,plateOpen,plateRemaining252,opened4:0,geodes:[0,0,0,0,0]},
      mons:[...bay0Mons,...bay1]
    };
    const results=bases.map((team,i)=>PCJ.run({
      k:'ugPicker',bay:i,b:biomes[i],start:baseStarts[i],locked:bases[1-i],fixed252:true,offset252:i,turns689:2,
      lend440:{auto472:true,joint535:true,base:team,slot:-1,offers:guests,rebalance689:bases[1-i]}
    },snap,'ug888-multi-'+tag));
    const probes=results.map((r,i)=>PCP.loanTurns689({team:bases[i],start:baseStarts[i]},r,local,[],null,snap,i,2));
    const best=PCP.jointDepartures689(probes,{},{bases689:bases});
    assert(best&&best.checked689===2);
    if(requireJump)assert(best.picks.some(p=>p.baseStart===1&&p.start===150),'auto-start must upgrade bay 0 from 1F to 150F inside jointDepartures689');
    // Verify every winning pick's loot matches ugPreviewChain at its ACTUAL chosen pick.start!
    const ordered=best.dispatch689.map(i=>best.picks[i]);
    const metric=p=>p.cmp?.after||p.owned689?.after||p.planned689;
    const actualChain=PCP.ugPreviewChain(snap,ordered.map(p=>({start:p.start,last:metric(p).floor})));
    let left=snap.under.plateRemaining252;
    for(let t=0;t<ordered.length;t++){
      const x=metric(ordered[t]);
      assert.equal(x.start,ordered[t].start,'pick.start === metric.start');
      assert.equal(x.fixed252.start,ordered[t].start,'fixed252.start === pick.start');
      if(plateOpen&&plateRemaining252>0)assert.equal(x.fixed252.platesLeft689,left,'platesLeft689 matches remaining supply');
      assert.deepEqual(x.fixed252.loot,actualChain[t],'loot matches actual start chain at departure '+t);
      left-=actualChain[t].plateRolls;
    }
    // Independent exhaustive DFS over all legal departure orders & pools with live plate supply
    let oracleBest=null;
    const owner=new Map(bases.flatMap((team,i)=>team.map(u=>[u,i])));
    const cmpVec=(a,b)=>a.map((v,i)=>v-b[i]).find(x=>Math.abs(x)>1e-9)||0;
    for(const ord of [[0,1],[1,0]]){
      for(const p0 of probes[ord[0]].turns689[0]){
        const x0=metric(p0),rem=snap.under.plateRemaining252-x0.loot.plate;
        const pool1=(plateOpen&&plateRemaining252>0&&probes[ord[1]].plates689?.[1]?.[rem])||probes[ord[1]].turns689[1];
        for(const p1 of pool1){
          const pair=[null,null];pair[ord[0]]=p0;pair[ord[1]]=p1;
          if(new Set([...pair[0].team,...pair[1].team]).size!==6)continue;
          const ok=[0,1].some(first=>pair[first].team.every(u=>owner.get(u)===first||owner.get(u)==null));
          if(!ok)continue;
          const x1=metric(p1);
          const v=[x0.value+x1.value,-(+!!p0.group+ +!!p1.group),x0.floor+x1.floor,x0.loot.value+x1.loot.value,
            -(+!p0.retained+ +!p1.retained),-(x0.seconds+x1.seconds)];
          if(!oracleBest||cmpVec(v,oracleBest.v)>0)oracleBest={v,ord};
        }
      }
    }
    const gotVec=[
      ordered.reduce((s,p)=>s+metric(p).value,0),-best.borrow,
      ordered.reduce((s,p)=>s+metric(p).floor,0),ordered.reduce((s,p)=>s+metric(p).loot.value,0),
      -ordered.reduce((s,p)=>s+ +!p.retained,0),-ordered.reduce((s,p)=>s+metric(p).seconds,0)
    ];
    assert.equal(cmpVec(gotVec,oracleBest.v),0,'jointDepartures689 matches exhaustive '+tag+' DFS oracle');
    assert.deepEqual(best.dispatch689,oracleBest.ord);
    if(requireJump){
      // Verify manual start guard inside loanTurns689 rejects mismatched start
      assert.throws(()=>PCP.loanTurns689({team:bases[0],start:1},results[0],local,[],null,{...snap,ugStart:1},0,2),/出发顺序/);
    }
  }
  console.log('PASS 2/5 multi-bay turns + auto-start jump (1F->150F) + plate depletion verified vs exhaustive DFS oracle');
}

// ---------------------------------------------------------------------------
// 3. >24 friend screening: preserve 15% friendship bonus & cross-team substitutes
// ---------------------------------------------------------------------------
{
  // 3A: 36 distinct offers where 30 strong 0%-bonus cards (including lower-UID
  //     same-species 0%/3% copies) would previously crowd out a 15%-bonus card.
  const mons=[130,149,248].map((i,j)=>({i,u:'o'+j,l:90,r:3,s:0,w:'box',b:[]}));
  const strongIds=[74451,445,376,373,248,149,130,260,257,289,143,464,467,462,468,472,473,530,553,609,635,637,658,681,3,6,9,59,65,94];
  const offers=[];
  // Add 30 offers with bonus=0 (lexicographically earlier UIDs 'lend440-a00'..'lend440-a29')
  for(let k=0;k<30;k++){
    offers.push({u:'lend440-a'+String(k).padStart(2,'0'),i:strongIds[k],l:100,r:5,s:0,bonus:0,borrowed:true});
  }
  // Add a 3%-bonus copy of 74451 with earlier UID 'lend440-b01'
  offers.push({u:'lend440-b01',i:74451,l:100,r:5,s:0,bonus:3,borrowed:true});
  // Add the 15%-bonus copy of 74451 with lexicographically LAST UID 'lend440-z99'
  const star15={u:'lend440-z99',i:74451,l:100,r:5,s:0,bonus:15,borrowed:true};
  offers.push(star15);
  // Also add a slightly lower-level 15%-bonus species that still wins money via +15%
  offers.push({u:'lend440-z98',i:9,l:100,r:5,s:0,bonus:15,borrowed:true});
  assert(offers.length>24);
  const snapMoney={
    seed:{id:9,since:1},client640:true,localUnder689:false,
    story:{unlocked:101,badges:['Forêt','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    dexShiny:[],ugGoal:'money',ugStart:150,eventTeams:{},
    under:{day,used:{},sent:0,slots:[],next:['volcanic'],extra:0,regionBlocked:[],best:260,seq:5,seqKnown252:true},
    mons
  };
  const res15=PCJ.run({k:'ugPicker',bay:0,b:'volcanic',start:150,locked:[],
    lend440:{auto472:true,joint535:true,base:['o0','o1','o2'],slot:-1,offers,rebalance689:[]}},snapMoney,'ug888-15pct');
  assert(res15.borrow440?.better,'15%-bonus friend must win money goal');
  assert.equal(res15.borrow440.bonus,15,'selected friend must be 15% bonus, not crowded out by 30 0%-bonus offers');
  assert.equal(res15.borrow440.offer,star15.u,'15% copy of 74451 must survive per-species ugPool screening ahead of 0%/3%');

  // 3B: >24 friends with 25 Megas + 5 non-Megas when bay 0 owned ALREADY holds a Mega.
  //     Bay 1 needs bay 0's non-Mega member 'c0' (owned[0]!) via cross-team transfer.
  //     Previously: (a) 25 Megas filled the 24-card shortlist leaving 0 non-Megas,
  //     (b) limit=4 skipped replacing owned[0], starving cross-team transfer.
  const megaIds=Object.entries(D.species.sp).filter(([id,sp])=>sp.m&&!sp.L&&sp.b<=721&&PCC.ugSupports('volcanic',+id)).map(([id])=>+id);
  assert(megaIds.length>=20,'enough mega species for stress scenario');
  const bayMons=[
    {i:130,u:'c0',l:100,r:5,s:1,w:'box',b:[]},   // owned[0] in bay 0 — coveted by bay 1!
    {i:74451,u:'c1',l:100,r:5,s:1,w:'box',b:[]}, // Mega in bay 0 -> blocks borrowing another Mega to free c0!
    {i:149,u:'c2',l:90,r:3,s:0,w:'box',b:[]},
    {i:248,u:'d0',l:80,r:1,s:0,w:'box',b:[]},
    {i:376,u:'d1',l:80,r:1,s:0,w:'box',b:[]},
    {i:373,u:'d2',l:80,r:1,s:0,w:'box',b:[]},
    {i:65,u:'r0',l:70,r:1,s:0,w:'box',b:[]},
    {i:94,u:'r1',l:70,r:1,s:0,w:'box',b:[]}
  ];
  const bases2=[['c0','c1','c2'],['d0','d1','d2']];
  const xferOffers=[];
  // 26 Mega offers (levels 100..99, bonuses 0..10)
  for(let k=0;k<26;k++){
    xferOffers.push({u:'lend440-mg'+k,i:megaIds[k%megaIds.length],l:100-(k>=megaIds.length?1:0),r:5,s:1,bonus:[0,3,6,10][k%4],borrowed:true});
  }
  // 4 non-Mega offers (lower raw BST than Megas, so old ugPool(18)+ugReserveRank(6) dropped them!)
  const nonMegaIds=[9,445,260,131];
  for(let k=0;k<4;k++){
    xferOffers.push({u:'lend440-nm'+k,i:nonMegaIds[k],l:95,r:4,s:0,bonus:15,borrowed:true});
  }
  assert(xferOffers.length===30);
  const xferSnap={
    seed:{id:17,since:3},client640:true,localUnder689:true,
    story:{unlocked:101,badges:['Forêt','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    dexShiny:allDex,ugGoal:'depth',ugStart:1,eventTeams:{},
    under:{day,used:{},sent:0,slots:[],next:['volcanic','flooded'],extra:1,regionBlocked:[],best:260,seq:4,seqKnown252:true},
    mons:bayMons
  };
  // Use controlled synthetic depth to prove non-Mega friend frees owned[0] ('c0') for bay 1!
  const origDepth=PCC.ugDepth,origFast=PCC.ugDepthFast,origFixed=PCC.ugFixed252;
  try{
    const fakeFloor=(b,team)=>{
      const uids=team.map(m=>m.u);
      if(b==='volcanic'){
        // Original bay 0 = 100; replacing c0 with any non-Mega keeps c1(Mega)+c2 = 98 (slight loss alone)
        if(uids.includes('c1')&&uids.includes('c2')&&uids.some(u=>u.startsWith('lend440-nm')))return 98;
        if(uids.includes('c0')&&uids.includes('c1')&&uids.includes('c2'))return 100;
        return 60;
      }
      // Bay 1: original = 100, taking freed c0 = 180 (+80 gain -> net +78 across both bays!)
      if(uids.includes('c0')&&(uids.includes('d0')||uids.includes('d1')||uids.includes('d2')))return 180;
      if(uids.includes('d0')&&uids.includes('d1')&&uids.includes('d2'))return 100;
      return 60;
    };
    PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,st,n,seed,samples,meta)=>{
      const f=fakeFloor(b,t);for(let i=0;i<n;i++)samples.push(f);if(meta)meta.seconds=f*10;return f;
    };
    PCC.ugFixed252=(b,t,sh,st,seed,seq)=>({floor:fakeFloor(b,t),seq,seconds:fakeFloor(b,t)*10});
    const r0=PCJ.run({k:'ugPicker',bay:0,b:'volcanic',start:1,locked:bases2[1],fixed252:true,offset252:0,turns689:2,
      lend440:{auto472:true,joint535:true,base:bases2[0],slot:-1,offers:xferOffers,rebalance689:bases2[1]}},xferSnap,'ug888-xfer0');
    const r1=PCJ.run({k:'ugPicker',bay:1,b:'flooded',start:1,locked:bases2[0],fixed252:true,offset252:1,turns689:2,
      lend440:{auto472:true,joint535:true,base:bases2[1],slot:-1,offers:xferOffers,rebalance689:bases2[0]}},xferSnap,'ug888-xfer1');
    const xferLocal=new Map(xferOffers.map((m,i)=>[m.u,{...m,u:'f:h'+i+':p'}]));
    const p0=PCP.loanTurns689({team:bases2[0],start:1},r0,xferLocal,[],null,xferSnap,0,2);
    const p1=PCP.loanTurns689({team:bases2[1],start:1},r1,xferLocal,[],null,xferSnap,1,2);
    const solved=PCP.jointDepartures689([p0,p1],{},{bases689:bases2});
    assert.equal(solved.gain,78,'cross-team substitute through >24 Mega-heavy friend list must succeed (+78)');
    assert.equal(solved.borrow,1);
    assert.deepEqual(solved.order689,[0,1]);
    assert(solved.picks[0].cmp.transfer689===true,'bay 0 uses transfer689 non-Mega donor');
    assert(!solved.picks[0].team.includes('c0'),'bay 0 frees owned[0] c0');
    assert(solved.picks[1].team.includes('c0'),'bay 1 receives freed c0');
  }finally{PCC.ugDepth=origDepth;PCC.ugDepthFast=origFast;PCC.ugFixed252=origFixed}
  console.log('PASS 3/5 >24 friend screening preserves 15% friendship bonus and cross-team substitute donors');
}

// ---------------------------------------------------------------------------
// 4. ugGem745 pricing verification
// ---------------------------------------------------------------------------
{
  // Verify friendship bonus NEVER multiplies mega geodes, and ugGem745 target
  // hit aligns monotonically with immediate-batch geo[4] sum.
  const ev=PCC.ugLootEV(227,150,{megaReady:true});
  for(const bonus of [0,3,6,10,15]){
    assert.equal(PCP.ugLendPayout440('mega',ev,227,bonus),ev.geode4,'mega geode ignores friendship bonus '+bonus);
    assert.equal(PCP.ugLendTotals689(ev,bonus).mega,ev.geode4);
  }
  const mons=[130,149,248].map((i,j)=>({i,u:'m'+j,l:80,r:1,s:0,w:'box',b:[]}));
  const offer={u:'lend440-garchomp',i:74451,l:100,r:5,s:1,bonus:15,borrowed:true};
  const snapGem={
    seed:{id:411,since:5},client640:true,localUnder689:true,
    story:{unlocked:101,badges:['Forêt','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    dexShiny:allDex,ugGoal:'mega',ugGem745:'dragon',ugStart:0,eventTeams:{},
    under:{day,used:{},sent:0,slots:[],next:['volcanic'],extra:0,regionBlocked:[],
      best:260,seq:2,seqKnown252:true,megaReady:true,opened4:0,geodes:[0,0,0,0,0]},
    mons
  };
  const target=PCP.gemTarget745(snapGem,D.rewards.top);
  assert.equal(target.state,'local');
  assert(target.hits.length>0);
  // Set own stock to hits[0] - 1 so 1 new Supreme Geode secures the target dragon gem!
  snapGem.under.geodes[4]=target.hits[0]-1;
  const targetBefore=PCP.gemTarget745(snapGem,D.rewards.top);
  const resGem=PCJ.run({k:'ugPicker',bay:0,b:'volcanic',start:1,locked:[],fixed252:true,offset252:0,
    lend440:{auto472:true,joint535:true,base:['m0','m1','m2'],slot:-1,offers:[offer],rebalance689:[]}},snapGem,'ug888-gem745');
  assert.equal(resGem.borrow440.start,150);
  assert.equal(resGem.borrow440.after.value,1);
  // Without auto-start (manual 1F) gets 0 geodes -> misses target; with auto-start (150F) gets 1 -> reaches target!
  assert.match(PCP.gemNote745(snapGem,{gem745:targetBefore},0),/还差 1 个.*本批预计 0 个/);
  assert.match(PCP.gemNote745(snapGem,{gem745:targetBefore},resGem.borrow440.after.value),/还差 1 个.*本批预计 1 个，够开到目标/);
  // Monotonicity check: changing ugGem745 does not break immediate-batch pricing consistency
  const resNoGem=PCJ.run({k:'ugPicker',bay:0,b:'volcanic',start:1,locked:[],fixed252:true,offset252:0,
    lend440:{auto472:true,joint535:true,base:['m0','m1','m2'],slot:-1,offers:[offer],rebalance689:[]}},{...snapGem,ugGem745:''},'ug888-nogem');
  assert.equal(resGem.borrow440.after.value,resNoGem.borrow440.after.value);
  assert.equal(resGem.borrow440.start,resNoGem.borrow440.start);
  console.log('PASS 4/5 ugGem745 pricing verified (0% loan mult on geodes, target hit at 150F, monotone across immediate batch)');
}

// ---------------------------------------------------------------------------
// 5. Offline synthetic stress test: 1500-mon box + 90 friends, fixed vs expected
//    Verify bounded simulation budget (no full-box brute force) & performance
// ---------------------------------------------------------------------------
{
  const baseIds12=[130,149,248,376,373,445,260,257,289,143,464,467];
  const poolIds=[74451,445,149,248,130,376,373,64602,384,382,383,483,484,260,257,289,143,464,467,462,468,472,473,530,553,609,635,637,658,681,3,6,9,59,65,94,131,212,214,282];
  const bigMons=[];
  // First 12 form 4 legal bay teams; rest are 1488 box mons (total 1500)
  for(let k=0;k<1500;k++){
    bigMons.push({i:k<12?baseIds12[k]:poolIds[k%poolIds.length],u:'bx'+k,l:k<12?85+(k%15):30+(k%65),r:k<12?3+(k%3):k%5,s:+(k%7===0),w:'box',b:[]});
  }
  const bigOffers=[];
  for(let k=0;k<90;k++){
    bigOffers.push({u:'lend440-st'+k,i:poolIds[k%poolIds.length],l:90+(k%11),r:3+(k%3),s:+(k%3===0),bonus:[0,3,6,10,15][k%5],borrowed:true});
  }
  const biomes4=['volcanic','flooded','crystal','dark'];
  const bases4=[0,1,2,3].map(i=>['bx'+(i*3),'bx'+(i*3+1),'bx'+(i*3+2)]);
  const stressSnap=(local,ugStart)=>({
    seed:{id:411,since:5},client640:true,localUnder689:local,
    story:{chapter:100,unlocked:101,badges:['Forêt','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    dexShiny:allDex,ugGoal:'mega',ugStart,eventTeams:{},
    under:{day,used:{},sent:0,slots:[],next:biomes4,extra:3,regionBlocked:[],
      best:260,seq:2,seqKnown252:true,megaReady:true,opened4:0,geodes:[0,0,0,0,0]},
    mons:bigMons
  });

  const stats={};
  const wrap=fn=>{
    const calls={ugDepth:0,ugDepthFast:0,ugFixed252:0};
    const saved={};
    for(const k of Object.keys(calls)){
      saved[k]=PCC[k];
      PCC[k]=function(...a){calls[k]++;return saved[k].apply(this,a)};
    }
    const t0=performance.now();
    try{const out=fn();return {out,calls,ms:+(performance.now()-t0).toFixed(1)}}
    finally{for(const k of Object.keys(calls))PCC[k]=saved[k]}
  };

  for(const [label,local,ugStart] of [
    ['fixed-manual150',true,150],
    ['fixed-auto0',true,0],
    ['expected-manual150',false,150],
    ['expected-auto0',false,0]
  ]){
    const snap=stressSnap(local,ugStart);
    const run=wrap(()=>{
      const res=PCJ.run({
        k:'ugPicker',bay:0,b:'volcanic',start:ugStart||1,locked:bases4.slice(1).flat(),
        fixed252:local,offset252:0,...(local?{turns689:4}:{}),
        lend440:{auto472:true,joint535:true,base:bases4[0],slot:-1,offers:bigOffers,rebalance689:bases4.slice(1).flat()}
      },snap,'stress-'+label);
      assert(res.borrow440||res.compared514,'must complete without budget timeout');
      assert(!res.budgetLimited,'must not hit budget limit');
      return res;
    });
    stats[label]={ms:run.ms,...run.calls,val:run.out.borrow440?.after?.value??run.out.compared514?.before?.value,start:run.out.borrow440?.start??(ugStart||1)};
    // Strict anti-brute-force guards (never scan 1500 box or 90 friends exhaustively)
    assert(run.calls.ugDepthFast<600,label+' ugDepthFast bounded: '+run.calls.ugDepthFast);
    assert(run.calls.ugDepth<80,label+' ugDepth bounded: '+run.calls.ugDepth);
    assert(run.calls.ugFixed252<1600,label+' ugFixed252 bounded: '+run.calls.ugFixed252);
  }
  console.log('PASS 5/5 1500-mon / 90-friend stress (fixed vs expected, auto vs manual):',JSON.stringify(stats));
}
