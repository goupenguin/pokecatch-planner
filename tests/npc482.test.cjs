'use strict';
// Offline NPC schedule, synthetic saves and native screen lifecycle.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..');
const CHROME=path.join(ROOT,'chrome');
const readChrome=name=>fs.readFileSync(path.join(CHROME,name),'utf8').replace(/\r\n/g,'\n');

const MIN=60000,HOUR=3600000;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

global.self=global;
require(path.join(CHROME,'core.js'));
require(path.join(CHROME,'trade428.js'));
const {schedule221,climate221}=require(path.join(CHROME,'market221.js'));

const species=require(path.join(CHROME,'data','species.json'));
const market=require(path.join(CHROME,'data','market221.json'));
const evo=require(path.join(CHROME,'data','evo.json'));
const wild=require(path.join(CHROME,'data','wild.json'));
const capture=require(path.join(CHROME,'data','capture.json'));
const breed=require(path.join(CHROME,'data','breed.json'));
const DATA_BUNDLE={species,market,evo,wild,capture,breed};
const ALL_IDS=Object.keys(market.score).map(Number);

function syntheticSave(share,id='npc-fixture-'+share,extra={}){
  const dex={},mons=[];
  for(const spId of ALL_IDS){
    const normal=share===0||spId%17!==4,shiny=(spId*71)%100<share;
    dex[spId]={n:normal?1:0,shiny};
    if(normal&&spId%4===1&&![132,442,479,636,637,610,611,612].includes(spId)){
      mons.push({uid:'sim-'+id+'-'+spId,id:spId,level:50,shiny:shiny&&spId%3!==2,
        ivs:{hp:20,atk:20,def:20,spa:20,spd:20,spe:20}});
    }
  }
  return {
    trainer:{id,since:12345,name:'Sim-'+id},
    adv:{unlocked:101,badges:['Maître','Maître Johto']},
    travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
    dex,mons,team:[],
    tradeWish:[{id:25,shiny:true},{id:7,shiny:false},{id:66603,shiny:true}],
    ...extra
  };
}

function rowTuples(rows){
  return rows.map(r=>[r.at,r.end,r.tier,r.id,!!r.shiny,r.wish,r.missing]);
}

// ============================================================================
// 1. 48h+ NPC schedule, multi-segment equivalence, avatars metadata, trainer
//    switch, and empty/edge/linked data (chrome/market221.js)
// ============================================================================
function testSchedule48hAndSegments(){
  const start=Date.parse('2026-12-24T03:24:01.123Z');
  const s35=syntheticSave(35,'npc-fixture-35');

  // Baseline compatibility with tests/npc440.test.cjs (3h golden digest)
  const slice3h=schedule221(s35,species,market,start,180);
  assert.equal(slice3h.rows.length,8288,'3h golden row count must match npc440');
  assert.equal(hash(rowTuples(slice3h.rows)),
    '7034e4feb19153b6307ed5bd03f76eaa122da57ce7c083ba4754d9c81b226b8c',
    '3h golden digest must match npc440');

  // 48h full run (2880 min) crossing two Paris midnights: 2026-12-24 -> 25 -> 26
  const before=hash(s35);
  const t0=Date.now();
  const full48=schedule221(s35,species,market,start,48*60);
  const fullMs=Date.now()-t0;
  assert.equal(hash(s35),before,'schedule221 must not mutate input save');
  assert.equal(full48.now,start);
  assert.equal(full48.until,start+48*HOUR);
  assert.equal(full48.hours.length,49,'48h from :24 spans 49 clock hours');
  assert.ok(full48.rows.length>100000,'48h schedule should produce >100k offers');

  // Check Paris days spanned by the 48h window
  const parisFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
  const parisDays=new Set(full48.hours.map(h=>parisFmt.format(h.at)));
  assert.deepEqual([...parisDays].sort(),['2026-12-24','2026-12-25','2026-12-26']);

  // Verify every hour's climate agrees with core.js & trade428.js
  for(const h of full48.hours){
    const hrIdx=Math.floor(h.at/HOUR);
    assert.equal(h.at,hrIdx*HOUR);
    assert.equal(h.level,climate221(hrIdx));
    assert.equal(h.level,PCP.marketClimate221(hrIdx));
    assert.equal(PCP.tradeHours409(h.at).cells[0].level,h.level);
    assert.equal(PCP.tradeMath428.climate(h.at).speeds[0],[.6,1,1.6,2.5][h.level]);
  }

  // Row invariants + avatar/species metadata coverage across ALL 48h rows
  const tiersSeen=new Set(),shinySeen=new Set(),formsSeen=new Set();
  let wishCount=0,mysteryCount=0,missingCount=0,prevAt=start;
  for(const r of full48.rows){
    assert.ok(r.at>=start&&r.at<full48.until,'offer timestamp within [now,until)');
    assert.ok(r.at>=prevAt,'rows must be non-decreasing by timestamp');
    prevAt=r.at;
    assert.ok(r.end>r.at&&r.end-r.at<=240*MIN,'offer lifetime in (0,240m]');
    assert.ok(r.tier===0||r.tier===1||r.tier===2,'valid tier');
    tiersSeen.add(r.tier);shinySeen.add(!!r.shiny);
    if(r.wish)wishCount++;
    if(r.missing)missingCount++;
    if(r.id===0){
      mysteryCount++;
      assert.equal(r.shiny,true,'mystery offer must be shiny');
      assert.equal(r.missing,false,'mystery offer must not mark missing');
      assert.equal(r.wish,false,'mystery offer must not mark wish');
    }else{
      assert.ok(Number.isSafeInteger(r.id)&&r.id>0,'non-mystery id must be positive int');
      const sp=species.sp[r.id];
      assert.ok(sp&&typeof sp.n==='string'&&sp.n.length>0,'species metadata missing for avatar id '+r.id);
      if(sp.b&&sp.b!==r.id)formsSeen.add(sp.b);
    }
  }
  assert.deepEqual([...tiersSeen].sort(),[0,1,2]);
  assert.deepEqual([...shinySeen].sort(),[false,true]);
  assert.ok(wishCount>0&&mysteryCount>0&&missingCount>0,'48h must include wishes, mystery and missing');
  assert.ok(formsSeen.has(666)&&formsSeen.has(479)&&formsSeen.has(351),'48h must cover form avatars (Vivillon/Rotom/Castform)');

  // Multi-segment equivalence: 16x3h, 48x1h, 8x6h, and non-uniform hour-aligned chunks
  const fullDigest=hash(rowTuples(full48.rows));
  function checkPartition(cuts,label){
    const merged=[],seenHours=new Map();
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1];
      const seg=schedule221(s35,species,market,a,(b-a)/MIN);
      for(const h of seg.hours)seenHours.set(h.at,h.level);
      merged.push(...seg.rows);
    }
    assert.equal(merged.length,full48.rows.length,label+' row count mismatch');
    assert.equal(hash(rowTuples(merged)),fullDigest,label+' digest mismatch');
    assert.deepEqual([...seenHours.entries()].sort((x,y)=>x[0]-y[0]),
      full48.hours.map(h=>[h.at,h.level]),label+' hours mismatch');
  }
  const range=(step,n)=>Array.from({length:n+1},(_,i)=>start+i*step);
  checkPartition(range(3*HOUR,16),'16x3h');
  checkPartition(range(HOUR,48),'48x1h');
  checkPartition(range(6*HOUR,8),'8x6h');
  // Hour-aligned split (partial first hour + 47 full hours + partial final hour)
  const firstWholeHour=Math.ceil(start/HOUR)*HOUR;
  const uneven=[start];
  for(let t=firstWholeHour;t<start+48*HOUR;t+=HOUR)uneven.push(t);
  uneven.push(start+48*HOUR);
  checkPartition(uneven,'hour-aligned-49-segments');

  // Trainer switch (换人) over 48h: distinct offers, identical global market hours
  const sOther=syntheticSave(35,'npc-fixture-other');
  const fullOther=schedule221(sOther,species,market,start,48*60);
  assert.deepEqual(fullOther.hours,full48.hours,'global market hours must match across trainers');
  assert.notEqual(hash(rowTuples(fullOther.rows)),fullDigest,'different trainer must get distinct offers');
  assert.equal(hash(rowTuples(schedule221(sOther,species,market,start,48*60).rows)),
    hash(rowTuples(fullOther.rows)),'same trainer must be deterministic');

  // Empty data, 100% full dex, 0-minute window, linked/incomplete guards
  const emptySave={trainer:{id:'empty-48h'},dex:{},mons:[],team:[],tradeWish:[]};
  const empty48=schedule221(emptySave,species,market,start,48*60);
  assert.ok(empty48.rows.length>100000,'empty box/dex still produces 48h schedule');
  assert.ok(empty48.rows.every(r=>!r.wish&&r.id!==0?r.missing===true:r.shiny===true&&!r.missing));

  const fullDex={};
  for(const spId of Object.keys(species.sp))fullDex[spId]={n:1,shiny:true};
  const maxed=schedule221({trainer:{id:'full-dex'},dex:fullDex,mons:[],team:[],tradeWish:[]},species,market,start,180);
  assert.ok(maxed.rows.length>0&&maxed.rows.every(r=>!r.missing),'100% dex has zero missing');

  assert.deepEqual(schedule221(s35,species,market,start,0).rows,[],'0-min mid-hour returns []');
  assert.deepEqual(schedule221(s35,species,market,firstWholeHour,0).rows,[],'0-min on-hour returns []');
  assert.throws(()=>schedule221({...emptySave,link:{side:'from'}},species,market,start,60),/跨区/);
  assert.throws(()=>schedule221({trainer:{},dex:{},mons:[]},species,market,start,60),/同步/);
  assert.throws(()=>schedule221({trainer:{id:'x'},dex:null,mons:[]},species,market,start,60),/同步/);
  assert.throws(()=>schedule221({trainer:{id:'x'},dex:{},mons:null},species,market,start,60),/同步/);

  return {fullRows:full48.rows.length,hours:full48.hours.length,fullMs,formsCount:formsSeen.size,mysteryCount};
}

// ============================================================================
// 2. Paris-day rollover, DST transitions, tradeHours409 (48h), tradeState107,
//    marketEnd140, npcOrders409, npcTime409 cache, market72 (chrome/core.js)
// ============================================================================
function testParisDayAndCoreCaches(){
  const rawParis=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
  const expectParis=t=>{
    const m=Object.fromEntries(rawParis.formatToParts(new Date(t)).map(p=>[p.type,p.value]));
    return `${m.year}-${m.month}-${m.day}`;
  };

  // Sweep 50h across CET winter, CEST summer, EU DST spring-forward (23h day) & fall-back (25h day)
  const anchors=[
    Date.parse('2026-12-24T20:30:00Z'), // winter CET (midnight at 23:00Z)
    Date.parse('2026-07-01T19:30:00Z'), // summer CEST (midnight at 22:00Z)
    Date.parse('2026-03-28T21:00:00Z'), // EU spring-forward on 2026-03-29 (23h Paris day)
    Date.parse('2026-10-24T20:00:00Z')  // EU fall-back on 2026-10-25 (25h Paris day)
  ];
  let dateChecks=0;
  for(const base of anchors){
    for(let h=0;h<50;h++){
      for(const off of [-1,0,1,30*MIN]){
        const t=base+h*HOUR+off;
        assert.equal(PCP.ugDate(t),expectParis(t),'ugDate mismatch at '+new Date(t).toISOString());
        dateChecks++;
      }
    }
  }
  // Verify marketEnd140 day lengths: normal 24h, spring-forward 23h, fall-back 25h
  const winMid=Date.parse('2026-12-24T23:00:00Z');
  assert.equal(PCP.marketEnd140(winMid-1),winMid);
  assert.equal(PCP.marketEnd140(winMid),winMid+24*HOUR);
  const springStart=Date.parse('2026-03-28T23:00:00Z'); // 2026-03-29 00:00 CET
  assert.equal(PCP.marketEnd140(springStart)-springStart,23*HOUR,'DST spring Paris day is 23h');
  const fallStart=Date.parse('2026-10-24T22:00:00Z');   // 2026-10-25 00:00 CEST
  assert.equal(PCP.marketEnd140(fallStart)-fallStart,25*HOUR,'DST fall Paris day is 25h');

  // tradeHours409 across 48 consecutive hours + independent 24h peak oracle
  const hStart=Date.parse('2026-12-24T00:15:00Z');
  let peakEmpty=0,peakNow=0,peakLater=0,peakTomorrow=0;
  for(let i=0;i<48;i++){
    const now=hStart+i*HOUR;
    const hr=Math.floor(now/HOUR);
    const res=PCP.tradeHours409(now);
    assert.equal(res.cells.length,6);
    for(let j=0;j<6;j++){
      const c=res.cells[j],lvl=PCP.marketClimate221(hr+j);
      assert.equal(c.level,lvl);
      assert.equal(c.speed,[.6,1,1.6,2.5][lvl]);
      const h0=String((hr+j+8)%24).padStart(2,'0'),h1=String((hr+j+9)%24).padStart(2,'0');
      assert.equal(c.time,h0+'–'+h1);
    }
    let expectedPeak='';
    for(let n=0;n<24;n++){
      if(PCP.marketClimate221(hr+n)===3){
        const day=(hr+8)%24+n>=24?'明天 ':'';
        expectedPeak=n===0?'现在火爆':day+String((hr+n+8)%24).padStart(2,'0')+':00 起火爆';
        break;
      }
    }
    assert.equal(res.peak,expectedPeak,'tradeHours409 peak mismatch at hour '+i);
    if(!expectedPeak)peakEmpty++;
    else if(expectedPeak==='现在火爆')peakNow++;
    else if(expectedPeak.startsWith('明天'))peakTomorrow++;
    else peakLater++;
  }

  // tradeState107 & npcOrders409 across Paris midnight (winter CET 23:00Z & summer CEST 22:00Z)
  const beforeMid=Date.parse('2026-12-24T22:59:59.999Z');
  const atMid=Date.parse('2026-12-24T23:00:00.000Z');
  const rawOrderBase={world:true,at:beforeMid-60*MIN,expires:beforeMid+120*MIN,day:'2026-12-24',
    tx:8,tp:0,tf:0,t0:1,want:4,mon:{id:10,shiny:true}};
  const rawSave={
    trainer:{id:'paris-1',since:1},worldReset1912:1,
    adv:{badges:['Maître Johto']},
    worldDay:{d:'2026-12-24',ns:[2,2,1]},
    worldOuts:[
      {...rawOrderBase,id:'p-1',ready:beforeMid-1000}, // matches before Paris midnight (same day -> cap if ns full)
      {...rawOrderBase,id:'p-2',ready:atMid+5000}      // matches after Paris midnight (row.day !== when -> not capped by new day)
    ]
  };
  const slimSave=PCP.slim(rawSave,{});
  const stBefore=PCP.tradeState107(slimSave,species,beforeMid);
  const stAfter=PCP.tradeState107(slimSave,species,atMid);
  assert.equal(stBefore.day,'2026-12-24');
  assert.deepEqual(stBefore.caps,[3,2,1]);
  assert.deepEqual(stBefore.counts,[2,2,1]);
  assert.deepEqual(stBefore.pending,[2,0,0]);
  assert.deepEqual(stBefore.left,[0,0,0]);
  assert.equal(stBefore.check.length,1,'excess pending offer flagged before midnight');

  assert.equal(stAfter.day,'2026-12-25');
  assert.deepEqual(stAfter.counts,[0,0,0],'counts reset at Paris midnight');
  assert.deepEqual(stAfter.pending,[0,0,0],'previous-day pending ignored at Paris midnight');
  assert.deepEqual(stAfter.left,[3,2,1],'full quota restored at Paris midnight');
  assert.deepEqual(stAfter.check,[]);

  // Summer CEST midnight (22:00Z)
  const summerBefore=Date.parse('2026-07-01T21:59:59.999Z');
  const summerAt=Date.parse('2026-07-01T22:00:00.000Z');
  const sSummer=PCP.slim({trainer:{id:'s',since:1},worldReset1912:1,worldDay:{d:'2026-07-01',ns:[2,2,1]},worldOuts:[]},{});
  assert.deepEqual(PCP.tradeState107(sSummer,species,summerBefore).left,[0,0,0]);
  assert.deepEqual(PCP.tradeState107(sSummer,species,summerAt).left,[2,2,1]);

  // npcOrders409 cross-midnight quota + empty/malformed safety
  const ordBefore=PCP.npcOrders409(rawSave,slimSave,species,beforeMid-2000);
  // caps[0]=3, used=2: p-1 matches on 2026-12-24 (takes slot 3 -> match), p-2 matches on 2026-12-25 (row.day!==when -> match)
  assert.deepEqual(ordBefore.map(r=>r.state),['match','match']);
  const ordFull=PCP.npcOrders409({...rawSave,worldDay:{d:'2026-12-24',ns:[3,2,1]}},slimSave,species,beforeMid-2000);
  // caps[0]=3, used=3: p-1 on 2026-12-24 is 'cap', p-2 matching on 2026-12-25 skips cap ('match')
  assert.deepEqual(ordFull.map(r=>r.state),['cap','match']);
  assert.deepEqual(PCP.npcOrders409({},PCP.slim({},{}),species,atMid),[]);
  assert.deepEqual(PCP.npcOrders409({worldOuts:[null,{},{world:true,id:'bad',mon:null}]},PCP.slim({},{}),species,atMid),[]);

  // npcTime409 memo cache (>8 entries eviction + param mutation isolation)
  const baseOrder={id:'fixture-1',world:true,at:Date.parse('2026-12-24T03:24:01.123Z'),
    expires:Date.parse('2026-12-24T06:24:01.123Z'),mon:{shiny:true},
    tx:8,tf:.17,tp:.012,tr:.82,t0:15,tt:90,ta:.25};
  const v0=PCP.npcTime409(baseOrder);
  const v1=PCP.npcTime409({...baseOrder,tf:.13,tp:.009});
  assert.equal(v0,1798083001123);
  assert.equal(v1,1798083769123);
  assert.notEqual(v0,v1,'changed order coefficients must not hit stale memo');
  for(let k=1;k<=12;k++){
    const t=PCP.npcTime409({...baseOrder,id:'memo-'+k});
    assert.ok(t===0||t>baseOrder.at);
  }
  assert.equal(PCP.npcTime409(baseOrder),v0,'evicted entry recomputes identically');

  // market72 / tradeReport72: empty save, Paris day rollover, linked guard
  const repBefore=PCP.tradeReport72(syntheticSave(20,'rep-a'),DATA_BUNDLE,beforeMid);
  const repAfter=PCP.tradeReport72(syntheticSave(20,'rep-a'),DATA_BUNDLE,atMid);
  assert.equal(repBefore.daily.until,atMid);
  assert.equal(repAfter.daily.until,atMid+24*HOUR);
  const repEmpty=PCP.tradeReport72({trainer:{id:'empty-rep',since:1},dex:{},mons:[],team:[]},DATA_BUNDLE,atMid);
  assert.equal(repEmpty.side,false);
  assert.deepEqual(repEmpty.safe,[]);
  const repLinked=PCP.tradeReport72({...syntheticSave(20,'rep-a'),link:{side:'from'}},DATA_BUNDLE,atMid);
  assert.equal(repLinked.side,true);
  assert.equal(repLinked.daily,undefined);

  return {dateChecks,peakEmpty,peakNow,peakLater,peakTomorrow};
}

const tradeStartMark='// The game owns filters, counts, wish management, offer lists and timers.';
const tradeEndMark='// Loop state is stored in adv.loops.';
const game=readChrome('game.js'),workerSource=readChrome('market221.js');
async function testMarket221WorkerEdgeCases(){
  const raw=JSON.stringify(syntheticSave(35,'worker-edge'));
  const start=Date.parse('2026-12-24T03:24:01.123Z');
  let fetchCalls=0,importCalls=0,failFetch=false;
  const posted=[];
  const wCtx={
    PCP:null,
    importScripts(){importCalls++;wCtx.PCP=Object.create(PCP)},
    fetch:async url=>{
      fetchCalls++;
      if(failFetch)throw new Error('offline fetch err');
      return {json:async()=>url.includes('species')?species:market};
    },
    postMessage(msg){posted.push(msg)},
    Date
  };
  wCtx.self=wCtx;
  vm.runInNewContext(workerSource,wCtx,{filename:'market221.js'});

  // Transient fetch error -> error message & clears cache so retry succeeds
  failFetch=true;
  await wCtx.self.onmessage({data:{raw,now:start,minutes:60}});
  assert.equal(posted.pop().error,'未能读取本地交换数据，请重试');
  failFetch=false;

  // Successful calls reuse importScripts (once) & cached data (fetch only once after recovery)
  const fetchBeforeOk=fetchCalls;
  const cases=[
    [undefined,180],[null,180],['',180],[0,0],[60,60],[180,180],[360,360],
    [2880,2880],[-15,0],[99999,2880],[NaN,180],['bad',180]
  ];
  for(const [inputMin,expectMin] of cases){
    await wCtx.self.onmessage({data:{raw,now:start,minutes:inputMin}});
    const res=posted.pop();
    assert.equal(res.error,undefined,'unexpected error for minutes='+String(inputMin));
    assert.equal(res.now,start);
    assert.equal(res.until,start+expectMin*MIN,'minutes='+String(inputMin)+' -> expected '+expectMin);
    if(expectMin===0)assert.equal(res.rows.length,0);
  }
  assert.equal(importCalls,1,'importScripts should only run once per worker lifetime');
  assert.equal(fetchCalls-fetchBeforeOk,2,'species+market221 JSON should be fetched once and cached');

  // Linked save guard does not wipe JSON cache
  const linkedRaw=JSON.stringify({...syntheticSave(35,'worker-link'),link:{side:'from'}});
  await wCtx.self.onmessage({data:{raw:linkedRaw,now:start,minutes:60}});
  assert.match(posted.pop().error,/跨区连接中/);
  await wCtx.self.onmessage({data:{raw,now:start,minutes:60}});
  assert.equal(posted.pop().until,start+60*MIN);
  assert.equal(fetchCalls-fetchBeforeOk,2,'linked guard error must preserve JSON cache');

  return {casesTested:cases.length,importCalls,cachedFetches:fetchCalls-fetchBeforeOk};
}

// Minimal DOM harness (matching trade477.test.cjs semantics)
function createDOM(){
  function splitComma(sel){return sel.split(',').map(s=>s.trim()).filter(Boolean)}
  function matchSimple(el,part){
    let rest=part;
    const nots=[];
    rest=rest.replace(/:not\(([^)]+)\)/g,(_,inner)=>{nots.push(inner);return ''});
    for(const n of nots)if(matchSimple(el,n))return false;
    if(rest.includes(':disabled')){if(!el.disabled)return false;rest=rest.replace(/:disabled/g,'')}
    const attrs=[];
    rest=rest.replace(/\[([^\]=*~|^$]+)(?:(\*?=)"?([^"\]]*)"?)?\]/g,(_,k,op,v)=>{attrs.push([k,op||'',v]);return ''});
    const idMatch=rest.match(/#([A-Za-z0-9_-]+)/);
    const clsMatches=[...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map(m=>m[1]);
    const tagMatch=rest.match(/^([A-Za-z][A-Za-z0-9-]*)/);
    if(tagMatch&&el.tagName!==tagMatch[1].toUpperCase())return false;
    if(idMatch&&el.id!==idMatch[1])return false;
    for(const c of clsMatches)if(!el.classList.contains(c))return false;
    for(const [k,op,v] of attrs){
      const val=el.getAttribute(k);
      if(!op){if(!el.hasAttribute(k))return false}
      else if(op==='='){if(val!==v)return false}
      else if(op==='*='){if(val==null||!val.includes(v))return false}
    }
    return true;
  }
  function matchChain(el,chain){
    const parts=chain.trim().split(/\s+/);
    if(!matchSimple(el,parts[parts.length-1]))return false;
    let cur=el.parentNode;
    for(let i=parts.length-2;i>=0;i--){
      while(cur&&!matchSimple(cur,parts[i]))cur=cur.parentNode;
      if(!cur)return false;
      cur=cur.parentNode;
    }
    return true;
  }
  const toAttr=k=>'data-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
  const toProp=a=>a.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
  class Element{
    constructor(tag){
      this.nodeType=1;this.tagName=String(tag).toUpperCase();
      this.parentNode=null;this.children=[];this._attrs=new Map();this._classes=new Set();
      this._text='';this._listeners=new Map();this.style={};this.hidden=false;this.disabled=false;
      this.open=false;this.value='';this.selectedIndex=0;this.title='';this.type='';this.placeholder='';
      const selfEl=this;
      this.classList={
        add(...xs){for(const x of xs)if(x)selfEl._classes.add(x)},
        remove(...xs){for(const x of xs)selfEl._classes.delete(x)},
        contains(x){return selfEl._classes.has(x)},
        toggle(x,f){const on=f===undefined?!selfEl._classes.has(x):!!f;if(on)selfEl._classes.add(x);else selfEl._classes.delete(x);return on}
      };
      this.dataset=new Proxy({},{
        get(_,k){return typeof k==='string'?selfEl._attrs.get(toAttr(k)):undefined},
        set(_,k,v){selfEl._attrs.set(toAttr(k),String(v));return true},
        deleteProperty(_,k){selfEl._attrs.delete(toAttr(k));return true},
        has(_,k){return selfEl._attrs.has(toAttr(k))},
        ownKeys(){return [...selfEl._attrs.keys()].filter(a=>a.startsWith('data-')).map(toProp)},
        getOwnPropertyDescriptor(_,k){const a=toAttr(k);return selfEl._attrs.has(a)?{enumerable:true,configurable:true,value:selfEl._attrs.get(a)}:undefined}
      });
    }
    get id(){return this._attrs.get('id')||''}
    set id(v){this._attrs.set('id',String(v))}
    get className(){return [...this._classes].join(' ')}
    set className(v){this._classes=new Set(String(v||'').split(/\s+/).filter(Boolean))}
    get src(){return this._attrs.get('src')||''}
    set src(v){this._attrs.set('src',String(v))}
    get isConnected(){let p=this;while(p.parentNode)p=p.parentNode;return p===doc.documentElement}
    get firstElementChild(){return this.children[0]||null}
    get nextElementSibling(){if(!this.parentNode)return null;const i=this.parentNode.children.indexOf(this);return i>=0?this.parentNode.children[i+1]||null:null}
    get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
    set textContent(v){for(const c of this.children)c.parentNode=null;this.children=[];this._text=String(v??'')}
    getAttribute(k){if(k==='class')return this.className;if(k==='open')return this.open?'':null;return this._attrs.has(k)?this._attrs.get(k):null}
    setAttribute(k,v){if(k==='class')this.className=v;else if(k==='open')this.open=true;else this._attrs.set(k,String(v))}
    removeAttribute(k){if(k==='open')this.open=false;else this._attrs.delete(k)}
    hasAttribute(k){if(k==='open')return !!this.open;return this._attrs.has(k)}
    toggleAttribute(k,f){const on=f===undefined?!this.hasAttribute(k):!!f;if(on)this.setAttribute(k,'');else this.removeAttribute(k);return on}
    append(...nodes){for(const n of nodes){if(n==null)continue;if(typeof n==='string'){this._text+=n;continue}if(n.parentNode)n.remove();n.parentNode=this;this.children.push(n)}}
    prepend(n){if(n.parentNode)n.remove();n.parentNode=this;this.children.unshift(n)}
    insertBefore(n,ref){if(n.parentNode)n.remove();n.parentNode=this;const i=ref?this.children.indexOf(ref):-1;if(i<0)this.children.push(n);else this.children.splice(i,0,n)}
    after(n){if(!this.parentNode)return;if(n.parentNode)n.remove();n.parentNode=this.parentNode;const i=this.parentNode.children.indexOf(this);this.parentNode.children.splice(i+1,0,n)}
    remove(){if(!this.parentNode)return;const a=this.parentNode.children,i=a.indexOf(this);if(i>=0)a.splice(i,1);this.parentNode=null}
    replaceChildren(...nodes){for(const c of this.children)c.parentNode=null;this.children=[];this._text='';this.append(...nodes)}
    contains(node){let p=node;while(p){if(p===this)return true;p=p.parentNode}return false}
    matches(sel){return splitComma(sel).some(c=>matchChain(this,c))}
    closest(sel){let p=this;while(p){if(p.matches(sel))return p;p=p.parentNode}return null}
    querySelectorAll(sel){const out=[];const walk=node=>{for(const c of node.children){if(c.matches(sel))out.push(c);walk(c)}};walk(this);return out}
    querySelector(sel){return this.querySelectorAll(sel)[0]||null}
    getClientRects(){let p=this;while(p){if(p.hidden)return [];p=p.parentNode}return this.isConnected?[{x:0,y:0,width:100,height:40}]:[]}
    addEventListener(type,fn){if(!this._listeners.has(type))this._listeners.set(type,[]);this._listeners.get(type).push(fn)}
    click(){if(this.disabled)return;const ev={stopPropagation(){},preventDefault(){},target:this};for(const fn of this._listeners.get('click')||[])fn(ev)}
  }
  const rootEl=new Element('html'),head=new Element('head'),body=new Element('body');
  rootEl.append(head,body);
  const doc={
    documentElement:rootEl,head,body,hidden:false,
    addEventListener(){},removeEventListener(){},
    createElement:tag=>new Element(tag),
    getElementById:id=>rootEl.querySelector('#'+id),
    querySelector:sel=>rootEl.querySelector(sel),
    querySelectorAll:sel=>rootEl.querySelectorAll(sel)
  };
  return {doc,Element};
}

function mountGameTradeHarness(gameSource,market221Source,{startNow,manualWorker=false,customRows=null,readIdle}={}){
  const {doc}=createDOM();
  let now=startNow??Date.parse('2026-12-27T10:55:00Z');
  let nextTimer=0,nextInterval=0;
  const timers=new Map(),intervals=new Map();
  class FakeDate extends Date{
    constructor(...a){super(...(a.length?a:[now]))}
    static now(){return now}
  }
  const flush=async()=>{for(let i=0;i<6;i++)await new Promise(setImmediate)};
  async function advanceTo(target){
    while(true){
      const due=[...timers.entries()].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!due)break;
      timers.delete(due[0]);
      now=due[1].at;
      due[1].fn();
      await flush();
    }
    now=target;
    await flush();
  }

  const screen=doc.createElement('section');
  screen.id='screen-trade';screen.className='screen active';
  const root=doc.createElement('div');root.id='trade-root';
  const tabs=doc.createElement('div');tabs.className='ot-tabs';
  const tabNormal=doc.createElement('button');tabNormal.dataset.otTab='0';
  const tabShiny=doc.createElement('button');tabShiny.dataset.otTab='1';tabShiny.className='on';
  tabs.append(tabNormal,tabShiny);
  const board=doc.createElement('div');board.className='ot-board';
  let nativeClicks=0;
  const nativeTradeBtn=doc.createElement('button');
  nativeTradeBtn.className='primary';
  nativeTradeBtn.addEventListener('click',()=>{nativeClicks++});
  board.append(nativeTradeBtn);
  root.append(tabs,board);
  screen.append(root);
  doc.body.append(screen);

  let rawObj=syntheticSave(20,'tr-A');
  let saveRaw=JSON.stringify(rawObj);
  let saveSnapshot=PCP.slim(rawObj,{});
  let saveObject={tradeKey72:'kA'};
  let paused=false,pureAFK=false,saveApplied=1,saveSequence=1;
  const winListeners=new Map();
  let screenBind=null;
  const workerLog=[],pendingMarketJobs=[];
  let failNextMarketJob=false;

  function runMarket221Worker(payload){
    if(customRows){
      return Promise.resolve(customRows(payload));
    }
    let posted=null;
    const wCtx={
      PCP:Object.create(PCP),
      importScripts(){},
      fetch:async url=>({json:async()=>url.includes('species')?species:market}),
      postMessage(msg){posted=msg},
      Date:FakeDate
    };
    wCtx.self=wCtx;
    vm.runInNewContext(market221Source,wCtx,{filename:'market221.js'});
    return wCtx.self.onmessage({data:payload}).then(()=>posted);
  }

  class FakeWorker{
    constructor(file){this.file=file;this.terminated=false}
    terminate(){this.terminated=true}
    postMessage(msg){
      workerLog.push({file:this.file,msg,at:now,worker:this});
      if(this.file==='worker.js'&&msg.t==='market72'){
        const w=this;
        const deliver=()=>{
          if(w.terminated)return;
          if(failNextMarketJob){failNextMarketJob=false;w.onerror&&w.onerror(new Error('sim err'));return}
          const report=env.PCP.tradeReport72(JSON.parse(msg.raw),DATA_BUNDLE,msg.now);
          w.onmessage&&w.onmessage({data:{t:'market72',report}});
        };
        if(manualWorker)pendingMarketJobs.push({worker:w,msg,deliver});
        else setImmediate(deliver);
      }else if(this.file==='market221.js'){
        const w=this;
        runMarket221Worker(msg).then(res=>{
          w.replyHash=hash(res);
          if(!w.terminated&&w.onmessage)w.onmessage({data:res});
        });
      }
    }
  }
  class FakeNativeObserver{
    constructor(cb){this.cb=cb;this.active=false;this.mo={takeRecords:()=>[]}}
    observe(){this.active=true}
    disconnect(){this.active=false}
  }

  const i0=gameSource.indexOf(tradeStartMark),i1=gameSource.indexOf(tradeEndMark,i0);
  const env={
    Date:FakeDate,Intl,Event:class{constructor(t){this.type=t}},
    document:doc,
    dispatchEvent(ev){for(const fn of winListeners.get(ev.type)||[])fn(ev)},
    __pcpBarRefresh(){},__pcpOnCh(){},
    browser:{runtime:{getURL:p=>p},storage:{local:{get:(k,cb)=>{
      if(k==='pcpMarket221Idle'&&readIdle)return readIdle();
      cb&&cb({});return Promise.resolve({});
    }}}},
    localStorage:{getItem:()=>null,setItem(){}},
    setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,at:now+Math.max(0,ms)});return id},
    clearTimeout:id=>timers.delete(id),
    clearInterval:id=>intervals.delete(id),
    hudInterval:(fn,ms)=>{const id=++nextInterval;intervals.set(id,{fn,ms});return id},
    NativeObserver:FakeNativeObserver,
    navigator:{userAgent:'npc479-test'},
    loadDataOnce:async name=>({species,evo,market221:market}[name]),
    createPCPWorker:async file=>new FakeWorker(file),
    watchScreen:(_id,fn)=>{screenBind=fn},
    onVis:fn=>winListeners.set('visibilitychange',[fn]),
    onWin:(t,fn)=>{if(!winListeners.has(t))winListeners.set(t,[]);winListeners.get(t).push(fn)},
    dead:()=>false,conflict103:()=>false,
    rawSave:()=>saveRaw,snapshot20:()=>saveSnapshot,tradeIV428:async()=>[],
    get paused(){return paused},get pureAFK(){return pureAFK},
    get saveApplied(){return saveApplied},get saveSequence(){return saveSequence},
    get saveRaw(){return saveRaw},get saveSnapshot(){return saveSnapshot},get saveObject(){return saveObject}
  };
  env.globalThis=env;env.self=env;env.window=env;
  vm.runInNewContext(fs.readFileSync(path.join(CHROME,'core.js'),'utf8'),env,{filename:'core.js'});
  vm.runInNewContext(fs.readFileSync(path.join(CHROME,'trade428.js'),'utf8'),env,{filename:'trade428.js'});
  const helpers=gameSource.indexOf('const syncInFlight578='),end=gameSource.indexOf('// Check live zone members',helpers);
  assert(helpers>=0&&end>helpers,'shared snapshot and trade helpers');
  vm.runInNewContext(gameSource.slice(helpers,end)+gameSource.slice(i0,i1),env,{filename:'game.js:trade'});

  return {
    doc,screen,root,timers,intervals,workerLog,pendingMarketJobs,
    flush,advanceTo,
    bind:()=>screenBind(),
    tickIntervals:()=>{for(const iv of intervals.values())iv.fn()},
    getNow:()=>now,setNow:t=>{now=t},
    getNativeClicks:()=>nativeClicks,
    cachedOffer(id){
      const owner=PCP.ugOwner(saveSnapshot),stamp=env.marketStamp578(saveSnapshot,now),hour=Math.floor(now/HOUR);
      return {pcpMarket221Idle:{owner,stamp,hour,key:owner+'|'+hour+'|'+stamp,
        data:{now:hour*HOUR,until:(hour+4)*HOUR,hours:[],rows:[{id,at:now+1000,end:now+MIN,tier:0,shiny:id!==7}]}}};
    },
    setFailNextMarketJob:v=>{failNextMarketJob=v},
    setSave(uid,key,extra={}){
      rawObj=syntheticSave(20,uid,extra);
      saveRaw=JSON.stringify(rawObj);
      saveSnapshot=PCP.slim(rawObj,{});
      saveObject={tradeKey72:key};
    }
  };
}

async function testAvatarsMysteryAndSearch(){
  const t0=Date.parse('2026-12-27T10:15:00Z');
  const h=mountGameTradeHarness(game,workerSource,{
    startNow:t0,
    customRows:payload=>({
      now:payload.now,
      until:payload.now+(payload.minutes||180)*MIN,
      hours:[],
      rows:[
        {at:payload.now+1000,end:payload.now+MIN,tier:0,id:25,shiny:false,wish:true,missing:true},
        {at:payload.now+2000,end:payload.now+60*MIN,tier:1,id:25,shiny:true,wish:false,missing:true},
        {at:payload.now+3000,end:payload.now+60*MIN,tier:2,id:66603,shiny:true,wish:true,missing:true},
        {at:payload.now+4000,end:payload.now+60*MIN,tier:2,id:0,shiny:true,wish:false,missing:false},
        {at:payload.now+5000,end:payload.now+60*MIN,tier:0,id:47901,shiny:false,wish:false,missing:false}
      ]
    })
  });
  h.bind();
  await h.flush();
  const sec=h.screen.querySelector('[data-pcp="market72"] [data-market-preview]');
  sec.querySelector('button').click();
  await h.flush();
  const panel=sec.children.find(c=>c.tagName==='DIV');
  const list=panel.children[3];
  assert.deepEqual(list.querySelectorAll('img').map(n=>n.dataset.id),['25','66603']);
  assert.ok(list.children[0].querySelector('img').src.endsWith('/pokemon/shiny/25.png'));
  const totals=panel.querySelector('[data-wish-totals]'),nextWish=panel.querySelector('[data-wish-next]');
  assert.match(totals.textContent,/在架 0 · 待上架 2 · 已下架 0/);
  assert.match(nextWish.textContent,/异色皮卡丘 上架/);
  panel.querySelector('[data-wish-scope]').click();
  assert.equal(list.children.length,5);
  assert.equal(list.children[0].querySelector('.ot-wish-ic'),null,'source wish is not a favourite');
  assert.ok(list.children[1].querySelector('.ot-wish-ic'),'natural rolls matching a star count');
  await h.advanceTo(t0+2001);
  assert.match(totals.textContent,/在架 1 · 待上架 1 · 已下架 0/);

  // Row 0: normal Pikachu -> pokemon/25.png
  const img0=list.children[0].querySelector('img');
  assert.ok(img0&&img0.src.endsWith('/pokemon/25.png'));
  assert.equal(img0.loading,'lazy');
  assert.equal(img0.decoding,'async');
  assert.equal(img0.width,24);assert.equal(img0.height,24);
  assert.equal(img0.alt,'');assert.equal(img0.dataset.id,'25');

  // Row 1: shiny Pikachu -> pokemon/shiny/25.png
  assert.ok(list.children[1].querySelector('img').src.endsWith('/pokemon/shiny/25.png'));

  // Row 2: shiny Vivillon form 66603 -> pokemon/shiny/66603.png
  assert.ok(list.children[2].querySelector('img').src.endsWith('/pokemon/shiny/66603.png'));

  // Row 3: mystery offer id=0 -> NO <img>, renders '?' badge
  assert.equal(list.children[3].querySelector('img'),null,'mystery offer must not render broken 0.png img');
  assert.ok(list.children[3].textContent.includes('?'));
  assert.ok(list.children[3].textContent.includes('神秘报价'));

  // Row 4: normal Rotom form 47901 -> pokemon/47901.png
  assert.ok(list.children[4].querySelector('img').src.endsWith('/pokemon/47901.png'));

  // Numeric dex ID search (specifically validates /^\d+$/ regex!)
  const input=panel.querySelector('input');
  input.value='25';input.oninput();
  assert.equal(list.children.length,2,'numeric search 25 must match both normal and shiny #25');
  input.value='66603';input.oninput();
  assert.equal(list.children.length,1,'numeric search 66603 must match form id');
  input.value='神秘';input.oninput();
  assert.equal(list.children.length,1,'text search matches mystery row');
  input.value='';input.oninput();
  assert.equal(list.children.length,5);
  h.setNow(t0+MIN);
  h.tickIntervals();await h.flush();
  assert.match(list.children[0].textContent,/已下架/);
  assert.doesNotMatch(list.children[1].textContent,/已下架/);
  assert.match(totals.textContent,/在架 2 · 待上架 0 · 已下架 0/);
  assert.match(nextWish.textContent,/异色皮卡丘 下架/);
  assert.equal(h.workerLog.filter(w=>w.file==='market221.js').length,1);
  assert.doesNotMatch(nextWish.textContent,/明天|后天/);
  const jump=panel.querySelector('[data-npc-jump]');
  for(const [index,prefix] of [[8,'明天 18:15'],[15,'后天 15:15']]){
    jump.selectedIndex=index;jump.onchange();await h.flush();
    assert.equal(nextWish.textContent,prefix+' 异色皮卡丘 上架');
    assert.equal(panel.querySelector('[data-wish-scope]').dataset.wishScope,'all');
    assert.equal(list.children.length,5,'showing all offers survives a time jump');
  }
  assert.equal(h.getNativeClicks(),0,'must never trigger native trade click');
}

async function testLateStorage718(){
  for(const scenario of ['reopen','close','owner','leave','changed','hour','timeout']){
    const pending=[];
    const h=mountGameTradeHarness(game,workerSource,{
      readIdle:()=>new Promise(resolve=>pending.push(resolve)),
      customRows:p=>({now:p.now,until:p.now+180*MIN,hours:[],rows:[]})
    });
    h.bind();await h.flush();
    const sec=h.screen.querySelector('[data-market-preview]'),button=sec.querySelector('button');
    const panel=sec.children.find(c=>c.tagName==='DIV');
    button.click();await h.flush();
    const late=pending.shift(),old=h.cachedOffer(25);
    assert.equal(typeof late,'function');
    if(scenario==='reopen'||scenario==='close')button.click();
    if(scenario==='reopen'){
      button.click();await h.flush();
      pending.shift()(h.cachedOffer(7));await h.flush();
      assert.equal(panel.querySelector('img')?.dataset.id,'7');
    }
    if(scenario==='leave'){h.screen.className='screen';h.bind()}
    if(scenario==='owner'){h.setSave('tr-B','kB');h.tickIntervals()}
    if(scenario==='changed')h.setSave('tr-A','different-wishes');
    if(scenario==='hour')h.setNow(h.getNow()+6*MIN);
    if(scenario==='timeout')await h.advanceTo(h.getNow()+3000);
    late(scenario==='close'||scenario==='owner'?{}:old);
    await h.flush();
    assert.equal(panel.querySelector('img')?.dataset.id,scenario==='reopen'?'7':undefined,scenario+' late reply');
    assert.equal(h.workerLog.filter(w=>w.file==='market221.js').length,['hour','timeout'].includes(scenario)?1:0,scenario+' orphan worker');
    if(scenario==='close')assert.equal(panel.textContent,'');
    if(scenario==='hour')assert.match(panel.children[0].textContent,/北京时间 19:01/);
    h.screen.className='screen';h.bind();
    assert.equal(h.timers.size,0,scenario+' teardown');
    assert.equal(h.getNativeClicks(),0);
  }
  console.log('PASS NPC delayed storage after reopen, close, trainer, screen, changed save, hour and timeout');
}

async function testStaleFrame(){
  const h=mountGameTradeHarness(game,workerSource,{customRows:p=>({now:p.now,until:p.now-1,rows:[]})});
  h.bind();await h.flush();
  const sec=h.screen.querySelector('[data-market-preview]');
  sec.querySelector('button').click();await h.flush();
  assert.match(sec.textContent,/时段已变化/);
  assert.equal(sec.querySelectorAll('img').length,0);
}
async function testJumpFailure(){
  const t0=Date.parse('2026-12-31T14:37:00Z');
  const jobs=[];
  let rejectAt=8,release;
  const h=mountGameTradeHarness(game,workerSource,{startNow:t0,customRows:p=>{
    const index=(p.now-t0)/(180*MIN);
    jobs.push(index);
    if(index===rejectAt)return {error:'预报暂不可用'};
    if(index===10)return new Promise(resolve=>{release=()=>resolve({now:p.now,until:p.now+180*MIN,rows:[]})});
    return {now:p.now,until:p.now+180*MIN,rows:[
      {at:p.now+MIN,end:p.now+5*MIN,tier:1,id:25,shiny:true}
    ]};
  }});
  h.bind();await h.flush();
  const sec=h.screen.querySelector('[data-market-preview]');
  sec.querySelector('button').click();await h.flush();
  const jump=sec.querySelector('[data-npc-jump]'),bar=sec.querySelector('[data-market-paging]');
  const select=async i=>{jump.selectedIndex=i;jump.onchange();await h.flush()};
  const first=sec.querySelector('[data-npc-state]');
  assert.ok(first.getClientRects().length);
  await select(8);
  const status=sec.querySelector('[data-npc-status]');
  assert.equal(status.hidden,false);assert.match(status.textContent,/预报暂不可用/);
  assert.equal(jump.disabled,false);
  console.log('failed jump',jump.selectedIndex,'previous rows',first.getClientRects().length,'paging visible',!bar.hidden);
  assert.equal(first.getClientRects().length,0,'do not show old quotes when selected forecast fails');
  assert.equal(jump.selectedIndex,8,'show the segment retry will calculate');
  assert.equal(bar.hidden,true);
  await select(0);
  assert.equal(status.hidden,true);assert.equal(bar.hidden,false);
  assert.deepEqual(jobs,[0,8],'returning to the cached first segment is free');
  await select(8);
  rejectAt=-1;
  status.querySelector('button').click();await h.flush();
  assert.equal(status.hidden,true);assert.equal(jump.selectedIndex,8);
  assert.equal(bar.hidden,false);
  assert.match(sec.querySelector('[data-wish-next]').textContent,/明天 22:38/);
  sec.querySelector('[data-preview-seg="next"]').click();await h.flush();
  assert.equal(jump.selectedIndex,9);
  assert.deepEqual(jobs,[0,8,8,8,9]);
  await select(10);
  assert.equal(jump.disabled,true);
  assert.equal(bar.hidden,true);
  assert.equal(sec.querySelector('[data-npc-state]').getClientRects().length,0);
  await h.advanceTo(t0+18001);
  assert.match(status.textContent,/计算超时/);assert.equal(jump.disabled,false);
  await select(9);assert.equal(status.hidden,true);
  release();await h.flush();
  assert.equal(jump.selectedIndex,9);
  assert.ok(sec.querySelector('[data-npc-state]').getClientRects().length);
  assert.deepEqual(jobs,[0,8,8,8,9,10]);assert.equal(h.getNativeClicks(),0);
}
async function testSegmented48hAndHourTimerRefresh(){
  const t0=Date.parse('2026-12-27T10:55:00Z'); // 5 min before 11:00Z (same Paris day 2026-12-27)
  const h=mountGameTradeHarness(game,workerSource,{startNow:t0});
  h.bind();
  await h.flush();

  const sec=h.screen.querySelector('[data-pcp="market72"] [data-market-preview]');
  sec.querySelector('button').click();
  await h.flush();

  const mCalls=()=>h.workerLog.filter(w=>w.file==='market221.js');
  assert.equal(mCalls().length,1,'initial open calls market221 worker once');
  assert.equal(mCalls()[0].msg.now,t0);
  assert.equal(mCalls()[0].msg.minutes,180);

  let panel=sec.children.find(c=>c.tagName==='DIV');
  const head0=panel.children[0].textContent;
  assert.match(head0,/北京时间 18:55–21:55/);
  assert.equal(panel.children[3].querySelectorAll('img').length<=15,true,'page DOM cap <= 15 imgs');

  // Same-hour repeat interval ticks -> ZERO extra market221 workers
  h.setNow(t0+2*MIN);
  h.tickIntervals();
  await h.flush();
  assert.equal(mCalls().length,1,'same-hour interval tick must reuse preview cache');

  // Set user filters (shiny + missing) and step segments: seg 0 -> seg 1 -> seg 0 (cache hit!)
  const selects=panel.querySelectorAll('select');
  selects[1].selectedIndex=1;selects[1].onchange(); // 异色
  selects[2].selectedIndex=1;selects[2].onchange(); // 缺图鉴
  const prevSegBtn=panel.querySelector('[data-preview-seg="prev"]');
  const nextSegBtn=panel.querySelector('[data-preview-seg="next"]');
  assert.equal(prevSegBtn.disabled,true,'seg 0 disables prevSeg');
  assert.equal(nextSegBtn.disabled,false,'seg 0 enables nextSeg');

  nextSegBtn.click(); // -> seg 1 (+3h..+6h)
  await h.flush();
  assert.equal(mCalls().length,2,'stepping to seg 1 invokes worker once');
  assert.equal(mCalls()[1].msg.now,t0+180*MIN,'seg 1 starts exactly where seg 0 ended');
  assert.equal(mCalls()[1].msg.minutes,180);
  panel=sec.children.find(c=>c.tagName==='DIV');
  assert.match(panel.children[0].textContent,/第 2\/16 段/);
  // Filters preserved across segment switch!
  assert.equal(panel.querySelectorAll('select')[1].selectedIndex,1,'shiny filter preserved across segments');
  assert.equal(panel.querySelectorAll('select')[2].selectedIndex,1,'missing filter preserved across segments');

  // Folding the panel is a temporary action, not a new request.
  sec.querySelector('button').click();await h.flush();
  assert.equal(panel.children.length,0);
  sec.querySelector('button').click();await h.flush();
  assert.equal(mCalls().length,2,'same visit reopens without a new simulation');
  assert.match(panel.children[0].textContent,/第 2\/16 段/);
  assert.equal(panel.querySelectorAll('select')[1].selectedIndex,1);
  assert.equal(panel.querySelectorAll('select')[2].selectedIndex,1);

  // Step back to seg 0 within same hour -> segCache HIT (0 worker calls!)
  panel.querySelector('[data-preview-seg="prev"]').click();
  await h.flush();
  assert.equal(mCalls().length,2,'stepping back to cached seg 0 must not re-run worker');
  assert.equal(panel.children[0].textContent,head0);

  // Compare the entire reply, including every quote and its expiry, with sequential navigation.
  const jump=panel.querySelector('[data-npc-jump]');
  assert.ok(jump,'direct segment selector');
  assert.equal(jump.children.length,16);
  assert.equal(jump.children[0].textContent,'当前 18:55');
  assert.equal(jump.children[8].textContent,'明天 18:55');
  assert.equal(jump.children[15].textContent,'后天 15:55');
  jump.selectedIndex=8;jump.onchange();await h.flush();
  assert.equal(mCalls().length,3,'only one extra job to jump forward 24h');
  assert.equal(mCalls()[2].msg.now,t0+24*60*MIN);
  const direct=mCalls()[2].worker.replyHash;
  assert.ok(direct);assert.match(panel.children[0].textContent,/第 9\/16 段/);
  jump.onchange();await h.flush();
  jump.selectedIndex=0;jump.onchange();await h.flush();
  assert.equal(mCalls().length,3,'same segment and cached first segment need no work');
  assert.equal(jump.selectedIndex,0);
  // Step all the way to seg 15 (+45h..+48h) to verify bounded cache & max segment disable
  for(let s=1;s<=15;s++){
    panel.querySelector('[data-preview-seg="next"]').click();
    await h.flush();
  }
  const ninth=mCalls().filter(job=>job.msg.now===t0+24*60*MIN);
  assert.equal(ninth.length,2,'compare separate jobs after cache eviction');
  assert.equal(ninth[1].worker.replyHash,direct);
  assert.equal(jump.selectedIndex,15);
  assert.equal(panel.querySelector('[data-preview-seg="next"]').disabled,true,'seg 15 (+45h..48h) disables nextSeg');
  assert.match(panel.children[0].textContent,/第 16\/16 段/);
  // Go back to seg 1 via prev clicks or fresh open -> test natural hourTimer rollover at 11:00:00.025Z!
  const callsBeforeTimer=mCalls().length;
  const headBeforeTimer=panel.children[0].textContent;
  await h.advanceTo(Date.parse('2026-12-27T11:00:05Z'));
  assert.equal(mCalls().length,callsBeforeTimer+1,'hourTimer must refresh preview across same-day hour boundary');
  assert.equal(mCalls().at(-1).msg.now,t0+48*HOUR,'recompute only the added tail');
  assert.equal(Math.round(mCalls().at(-1).msg.minutes*MIN),5*MIN+25);
  assert.notEqual(panel.children[0].textContent,headBeforeTimer,'header must update after hourTimer refresh');
  assert.equal(jump.children[0].textContent,'当前 19:00');
  assert.equal(jump.children[8].textContent,'明天 19:00');
  assert.equal(jump.selectedIndex,15);
  assert.equal(panel.querySelectorAll('select')[1].selectedIndex,1,'filters preserved across hourTimer refresh');

  // Verify Paris midnight via hourTimer (22:59:50Z -> 23:00:05Z) does NOT spawn stale market221 worker
  h.setNow(Date.parse('2026-12-27T22:59:00Z'));
  h.tickIntervals();
  await h.flush();
  const mBeforeMid=mCalls().length;
  const wBeforeMid=h.workerLog.filter(w=>w.file==='worker.js').length;
  await h.advanceTo(Date.parse('2026-12-27T23:00:05Z'));
  assert.equal(mCalls().length,mBeforeMid,'Paris midnight hourTimer must not run stale-day market221 worker');
  assert.ok(h.workerLog.filter(w=>w.file==='worker.js').length>wBeforeMid,'Paris midnight triggers market72 refresh');
  const pMid=h.screen.querySelector('[data-pcp="market72"] [data-market-preview]');
  assert.equal(pMid.children.find(c=>c.tagName==='DIV').hidden,true,'preview reset on Paris midnight');

  // Close & safe mode teardown clears all timers
  pMid.querySelector('button').click();
  await h.flush();
  pMid.querySelector('button').click(); // close
  h.doc.documentElement.setAttribute('data-pcp-safe','');
  h.bind();
  assert.equal(h.timers.size,0,'teardown leaves zero dangling timers');
  assert.equal(h.getNativeClicks(),0);
}

async function testTrainerSwitchEdgeCases(){
  const t0=Date.parse('2026-12-27T14:00:00Z');
  const h=mountGameTradeHarness(game,workerSource,{startNow:t0,manualWorker:true});
  h.bind();
  await h.flush();
  assert.equal(h.pendingMarketJobs.length,1,'trainer A job dispatched');
  const jobA=h.pendingMarketJobs.shift();
  // Same raw JSON, different request fingerprint (e.g. a new client build).
  h.setSave('tr-A','kA-1');
  jobA.deliver();
  await h.flush();
  assert.equal(h.screen.querySelectorAll('[data-market-preview]').length,0,'ignore superseded report');
  assert.equal(h.pendingMarketJobs.length,1,'replacement must start without waiting for the next interval');
  h.pendingMarketJobs.shift().deliver();await h.flush();
  assert.ok(h.screen.querySelector('[data-market-preview]'));

  // Case A: Switch trainer while previous trainer's market72 job is IN FLIGHT
  // Trigger a refresh for trainer A by updating tradeKey72
  h.setNow(t0+5000);
  h.setSave('tr-A','kA-2');
  h.tickIntervals();
  await h.flush();
  assert.equal(h.pendingMarketJobs.length,1,'trainer A second job in flight');
  const inFlightA=h.pendingMarketJobs.shift();
  assert.equal(inFlightA.worker.terminated,false);

  // Immediately switch to trainer B BEFORE trainer A's job resolves (still inside 4.5s retry72 window!)
  h.setSave('tr-B','kB-1');
  h.tickIntervals();
  await h.flush();
  assert.equal(inFlightA.worker.terminated,true,'switching trainer must terminate in-flight previous worker');
  assert.equal(h.pendingMarketJobs.length,1,'trainer B job must start immediately');
  inFlightA.deliver(); // late delivery ignored
  const jobB=h.pendingMarketJobs.shift();
  jobB.deliver();
  await h.flush();
  assert.ok(h.screen.querySelector('[data-pcp="market72"] [data-market-preview]'),'trainer B rendered cleanly');

  // Case B: Trainer B enters 30s error backoff -> switch to trainer C must recompute IMMEDIATELY
  h.setNow(t0+10000);
  h.setFailNextMarketJob(true);
  h.setSave('tr-B','kB-err');
  h.tickIntervals();
  await h.flush();
  h.pendingMarketJobs.shift().deliver(); // triggers onerror -> retry72 = now + 30000
  await h.flush();
  assert.match(h.screen.querySelector('[data-pcp="market72"]').textContent,/报价未同步/);

  // 1s later (well inside 30s backoff!), switch to trainer C
  h.setNow(t0+11000);
  h.setSave('tr-C','kC-1');
  h.tickIntervals();
  await h.flush();
  assert.equal(h.pendingMarketJobs.length,1,'trainer C must bypass trainer B 30s error backoff');
  h.pendingMarketJobs.shift().deliver();
  await h.flush();
  assert.ok(h.screen.querySelector('[data-pcp="market72"] [data-market-preview]'),'trainer C rendered cleanly');
  assert.equal(h.getNativeClicks(),0);
}


(async()=>{
 await testLateStorage718();
 const long=testSchedule48hAndSegments();
 const days=testParisDayAndCoreCaches();
 const worker=await testMarket221WorkerEdgeCases();
 await testAvatarsMysteryAndSearch();await testStaleFrame();
 await testJumpFailure();await testSegmented48hAndHourTimerRefresh();
 await testTrainerSwitchEdgeCases();
 console.log('PASS NPC 48h, Paris midnight, 16 segments, filters, rollover, trainer switch, no trade',long,days.dateChecks,worker);
})().catch(e=>{console.error(e);process.exitCode=1});
