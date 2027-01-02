'use strict';
// Real engine, synthetic inventory. Compare each surface with the dispatcher's
// own daily slot rules and an independently reconstructed full-training party.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','compute','bloc','cf','graduation403','endgame-view565'])require('../chrome/'+f);
const {PCP:P,PCC:C,PCJ:J,PCEndgameView565:V}=global;
const D=Object.fromEntries(['species','ug','boss','xp','taste','evo','bloc','moves','live','obtainable','whole403','endgame565','rewards','guides']
  .map(k=>[k,require('../chrome/data/'+k+'.json')]));
D.ugUlt=require('../chrome/data/ug-ult.json');
J.setData(D);
const client={client640:true,client641:true},eg=D.endgame565;
C.setTiers(client);
const ids=Object.keys(D.species.sp).map(Number);
function graduate([i,s]){
  const [plus,h]=eg.tastes[i];
  return {i,s,u:i+':'+s,l:100,r:5,w:'box',taste:{h,up:{[plus]:25}}};
}
const faces=ids.filter(P.isGod736).map(i=>graduate([i,1]));
const sh=C.shinyCtx({...client,dexShiny:ids,god736:{count:18,mastered:faces.map(m=>m.i),bonus:.2,faces}});
const day=P.ugDate();
for(const [scope,mode,tier] of [['open','obtainable',eg],['allMega','all',eg.allMega]]){
  const themes=Object.keys(tier.ug),mons=Object.values(tier.ug).flat().map(graduate);
  const snap={...client,mons,items:{},under:{day,extra:3,sent:0,used:{},slots:[],next:themes.slice(0,4),regionBlocked:[]}};
  const roster=P.ugRoster(snap);
  assert(roster.unique(mons.map(m=>m.u)),scope+' assigns the same daily departure twice');
  assert.equal(new Set(mons.map(m=>m.u)).size,36);
  for(const b of themes){
    // Scalar calls use the first 64 engine samples. Verify the two
    // requested budgets against a replay that actually returns each floor.
    const actual=tier.ug[b].map(graduate),path=[];
    C.ugDepth(b,actual,sh,1,120,5,path);
    assert.equal(path.length,120);
    const mean=path.slice(0,64).reduce((a,v)=>a+v,0)/64;
    for(const n of [80,120])assert.equal(C.ugDepth(b,actual,sh,1,n,5),mean,scope+' current comparison '+b);
    const alternatives=tier.ugAlts[b];
    assert.equal(alternatives.length,10);
    const other=themes.filter(x=>x!==b).flatMap(x=>tier.ug[x].map(graduate));
    const seen=new Set();
    for(const alt of alternatives){
      const t=alt.ids.map(i=>graduate([i,1])),tag=alt.ids.slice().sort().join(':');
      assert(!seen.has(tag));seen.add(tag);
      const active=[...other,...t],r=P.ugRoster({...snap,mons:active});
      assert(r.unique(active.map(m=>m.u))&&C.teamLegal(t,C.BOSSRULE.ug));
      assert.equal(alt.floor,C.ugDepth(b,t,sh,1,64,7,[]));
    }
    const waves=tier.ugWaves[b].flatMap(w=>w.team).map(graduate);
    const r=P.ugRoster({...snap,mons:waves});
    assert(r.unique(waves.map(m=>m.u)),b+' repeats a daily slot in its reserve waves');
    for(const k of themes){
      const t=tier.ug[k].map(graduate);
      const runs=tier.ugSamples;
      assert(runs>=64&&C.canEngUg(b,t)&&C.teamLegal(t,C.BOSSRULE.ug));
      const sum=Math.round(C.ugDepth(b,t,sh,1,runs,7,[])*runs);
      assert.equal(tier.ugTrips[b][themes.indexOf(k)],sum,scope+' '+b+' x '+k);
    }
  }
  const p=J.ugStudy874(snap,mode);
  assert.equal(p.trips.length,10);
  assert.deepEqual(p.order,V.ugPool663(V.summarize(snap,D,C,{scope})).order);
  assert.equal(J.ugStudy874({...snap,client640:false,client641:false},mode),null);
  const old=structuredClone(tier);delete old.ugSamples;
  assert.equal(P.ugStudy874(snap,old),null);
  const bad=structuredClone(tier);bad.ugTrips[themes[0]][0]+=100;
  assert.equal(P.ugStudy874(snap,bad),null);
  console.log('PASS',scope,'36 daily slots, 12 reserve waves, 120 alternatives and 144 current-engine replays');
}

// Keep acquired, seen, borrowed and ordinary distinct. Mutable previews must
// invalidate even if an existing member changes in place.
{
  const [i,s]=eg.ug.dark[0],key=i+':1';
  const base=graduate([i,s]),plain={...base,s:false,u:'plain'},second={...base,u:'second',l:90};
  const snap={...client,mons:[plain,second,base],seed:{id:1,since:2},items:{},dexShiny:[i]};
  const read=()=>V.summarize(snap,D,C).byKey.get(key);
  assert.equal(read().m.u,base.u);
  base.r=3;
  assert.equal(read().m.u,'second');
  second.borrowed=true;
  assert.equal(read().m.u,base.u);
  base.u='lend440-a';
  assert.equal(read().status,'missing');
  assert.equal(J.undergroundTargets(snap.mons,null,snap).get(i),plain);
  base.u='first';base.r=5;base.l=100;
  const [plus]=eg.tastes[i],other=plus==='spa'?'atk':'spa';
  base.taste={up:{[other]:10},h:'spe',sw:{},n:1};
  assert.equal(P.careDefault(base,snap,D).plus,other);
  assert.equal(read().other.k,other);
  assert.equal(C.ugFeedPlan(base).stat,other);
  base.taste.up[other]=25;
  assert.equal(read().status,'done');
  assert.equal(C.ugFeedPlan(base),null);
  base.taste.h=other;
  assert.equal(read().status,'todo','penalty cannot count as a full boost');
  base.taste.h='spe';base.pickType735=true;
  assert.equal(read().status,'todo');
  assert.equal(read().deficit,'先选属性');
  console.log('PASS no borrowed goals, both colours, changed UID, rank and taste protection');
}
{
  const mons=eg.ug.dark.map(graduate);
  const snap={...client,mons,items:{},seed:{id:17,since:8},dexShiny:[],story:{unlocked:101,badges:[]},
    under:{day,extra:3,sent:0,slots:[],used:{},next:['dark','flooded','ancient','meteor'],regionBlocked:[],rules640:true}};
  const job={k:'ugult',mode:'obtainable',ids};
  const k=s=>J.keyOf(job,s,C.shinyCtx(s),'874');
  const previous=k(snap);
  for(const change of [{u:'different'},{b:['ban']},{_o:{rank:3}},{sb:.15},{r:2},{s:false},{borrowed:true},{lent:true},{pickType735:true},{w:'pension'}]){
    const s=structuredClone(snap);
    assert.equal(k(s),previous);
    Object.assign(s.mons[0],change);
    assert.notEqual(k(s),previous,JSON.stringify(change));
  }
  for(const change of [{seed:{id:19,since:8}},{god736:{bonus:.12,faces:[]}},{under:{...snap.under,megaReady:false}},{under:{...snap.under,plateOpen:false}}])
    assert.notEqual(k({...snap,...change}),previous);
  const tick={...snap,mons:mons.map(m=>({...m,x:50})),money:2,readAt:4,battles:42};
  assert.equal(k(tick),previous);
  const run=s=>J.run(job,s,'874');
  const result=run(snap),before=structuredClone(result);
  result.allocation[0].ids.length=0;
  C.resetUgStats();assert.deepEqual(run(tick),before);
  assert.equal(C.ugStats.calls,0);
  const study=J.ugStudy874(snap,'obtainable');
  assert.deepEqual(before.allocation.map(t=>t.ids),study.trips.map(t=>t.ids));
  assert.equal(before.ugSamples,64);
  for(const t of before.allocation)assert.deepEqual(t.loot,C.ugLootEV(t.floor,1,snap.under));
  const cold=structuredClone(snap);cold.mons[0].u='changed';
  const next=run(cold);
  assert(Object.values(next.current).every(t=>t.uids.includes('changed')));
  assert(!Object.values(next.current).some(t=>t.uids.includes(mons[0].u)));
  console.log('PASS cache isolation, ownership, moves, friendship, loot, untouched reads and reused 12-map result');
}

// Verify boss 600 vs 1,000 divergence on real synthetic squads, slot-order
// invariance for zone bosses, and explicit invalid reasons for unavailable teams.
{
  const bossSnap={...client,dexShiny:[],elite:{},bossWeather:{},mons:[]};
  C.setTiers(bossSnap);
  const bsh=C.shinyCtx(bossSnap);
  const ids6=[248,473,461,464,471,131];
  for(const [bid,rank] of [[249,0],[144,0],[382,4]]){
    const team=ids6.map(i=>({i,u:'b'+i,s:true,l:100,r:rank,w:'box'}));
    const r600=C.bossWin(bid,team,bsh,600),r1000=C.bossWin(bid,team,bsh,1000);
    const rev1000=C.bossWin(bid,team.slice().reverse(),bsh,1000);
    assert.equal(r600.trial?.n,600);
    assert.equal(r1000.trial?.n,1000);
    assert.notEqual(P.simPct575(r600.win),P.simPct575(r1000.win),bid+' r'+rank+' must distinguish 600 vs 1000');
    assert.equal(rev1000.win,r1000.win,bid+' zone boss order invariance');
  }
  const awayTeam=ids6.map((i,j)=>({i,u:'a'+i,s:true,l:100,r:0,w:'box',godAway736:j===0}));
  const awayRes=C.bossWin(249,awayTeam,bsh,1000);
  assert.equal(awayRes.invalid,true);
  assert.match(awayRes.reason,/地下派遣/);
  const dupTeam=[ids6[0],ids6[0],...ids6.slice(2)].map((i,j)=>({i,u:'d'+j,s:true,l:100,r:5,w:'box'}));
  assert.equal(C.bossWin(249,dupTeam,bsh,1000).invalid,true);
  console.log('PASS boss 600/1000 divergence, zone slot-order invariance and invalid team reasons');
}

{
  // Use the panel key with real tier state and real form classification.
  const src=require('node:fs').readFileSync(require.resolve('../chrome/app.js'),'utf8');
  const key=new Function('C','PCP',src.slice(src.indexOf('function altKey874('),
    src.indexOf('function bossTrialText874('))+';return altKey874')(C,P);
  const [a,b]=faces.map(m=>m.i);
  assert(a&&b&&a!==b);
  const one=[a,130,149,248,382,144],two=[a,b,149,248,382,144];
  const k=(party,foe=249,kind='boss')=>key(kind,foe,party.join(','));
  const reverse=party=>party.slice().reverse();
  assert(C.isZoneBoss671(249)&&!C.isZoneBoss671(1));
  C.setTiers(client);
  assert.equal(k(one),k(reverse(one)));
  assert.notEqual(k(two),k(reverse(two)),'first active form depends on slot order');
  assert.notEqual(k(one,1),k(reverse(one),1),'non-zone battle order');
  assert.notEqual(k(one,'dark','ug'),k(reverse(one),'dark','ug'));
  const modes=new Set([k(one)]);
  for(const [tier,chroma] of [[1,false],[5,false],[5,true]]){
    assert(C.setBattleMode(249,tier,chroma));
    modes.add(k(one));
    assert.equal(k(one),k(reverse(one)));
  }
  assert.equal(modes.size,4,'ordinary, elite I, elite V, shiny capture have different keys');
  C.setTiers(client);
  console.log('PASS zone-only reuse, two distinct forms, tier and capture boundaries');
}
