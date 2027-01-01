'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('chrome/app.js','utf8');
function section(a,b,src=source){
  const start=src.indexOf(a),end=src.indexOf(b,start);
  assert(start>=0&&end>start,a);return src.slice(start,end);
}
const ctx={console};ctx.self=ctx;vm.runInNewContext(fs.readFileSync('chrome/core.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('chrome/calc.js','utf8'),ctx);ctx.C=ctx.PCC;
const {PCP}=ctx,now=Date.now(),day=PCP.ugDate(now);
const sim={win:1,team:[1],trial:{n:1000,wins:1000}};
let level=0,scans=0;
const s={under:{day,extra:0,sent:8},story:{unlocked:101,badges:['Maître Hoenn']},bloc:{played:day,runs:2},candy:{played:day,runs:2},mons:[{u:1,i:1,l:100,r:2},{u:2,i:2,l:100,r:1},{u:3,i:3,l:99,r:4}],team:[1,2,3]};
const species=require('../chrome/data/species.json');
Object.assign(ctx,{SNAP:s,esc:String,nm:String,sprImg:()=>'',D:{guides:{legends:{}},species},ugSource301:()=>null,ugPool301:()=>null,
  bossRule:()=>({}),MEGA_RAID_L:[],bossPlanFor:()=>sim,
  cacheGet:key=>({res:key.startsWith('theo')?{ids:[2],win:1}:sim}),megaOf:()=>null,theoOk:()=>new Set(),monBy:u=>s.mons.find(m=>m.u===u),
  coach7:()=>'',currentCandy:()=>({mode:'red'}),candyPlanCard:()=>'',levelTimes:()=>{level++;return {t:{},sim:1}},lvPaceOf:()=>null,
  PCDecisions:{trainingHours:()=>({n:0})},meter:()=>'',REGIC:{},SH:{reg:{kanto:{n:4,all:4,bonus:.2,need:0,zh:'关都'}}}});
vm.runInNewContext([
  section('const collectionCache=','function goalsCard('),
  section('function dailyDone441(','function todoCard('),
  section('function teamLvCard(','function levelStrip('),
  section('function availableBoss674(','function winText('),
  section('const pcW=','const wOrD='),
  section('function trainingOpen874(','function targetMember874('),
  section('function trainingTheory(','// ---------- 0.4.19'),
  section('function regionProgress(','function sourceInfo('),
  section('let formIndex441','function collectionChecklist(')
].join('\n'),ctx);
const a=ctx.dailyDone441(now);
assert.match(a,/今日 3 项/);
assert.equal(ctx.dailyDone441(now+86400000),'','day reset must restore');
s.candy.run={};s.bloc.run={};s.under.sent=7;
assert.equal(ctx.dailyDone441(now),'','ongoing or remaining');
s.candy.run=null;s.candy.last={day,at:now-100};s.program8={day,candyReset:now};
assert.equal(ctx.dailyDone441(now),'','extra factory attempt');
assert.match(ctx.regionProgress(),/done441-regions/);
ctx.SH.reg.kanto.n=3;
assert.doesNotMatch(ctx.regionProgress(),/done441-regions/);
assert.match(ctx.teamLvCard(),/已完成 · 1 只满级/);assert.equal(level,1);
s.mons[2].l=100;level=0;assert.match(ctx.teamLvCard(),/已完成 · 2 只满级/);assert.equal(level,0);
s.mons[1].l=5;assert.match(ctx.teamLvCard(),/已完成 · 1 只满级/);
assert.match(ctx.trainingTheory('boss:1'),/模拟全胜/);
assert.match(ctx.trainingTheory('boss:1',true),/培养步骤/);
for(const patch of [{win:.99999},{quick:true},{cut:true},{partial:true},{invalid:true},{trial:null},{trial:{n:0,wins:0}},{trial:{n:1000,wins:999}}]){
  const backup={...sim};Object.assign(sim,patch);
  assert.doesNotMatch(ctx.trainingTheory('boss:1'),/模拟全胜/);
  for(const k of Object.keys(patch))delete sim[k];Object.assign(sim,backup);
}
const tracked=Array.from({length:1530},(_,i)=>({get i(){scans++;return i%721+1},s:i%2}));
const fixture={mons:tracked,dexCaught:[20101],dexShiny:[],seenShiny:[25]};
const result=ctx.collection(fixture);
assert.equal(result.counts.shiny,0);
assert(result.sets.normal.has(201));
const first=scans;
for(let i=0;i<100;i++)assert.equal(ctx.collection(fixture),result);
assert.equal(scans,first);
const ids=new Set([49301]);
s.under.plates=['water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel'];s.under.plateRemaining252=0;
const calc=()=>ctx.plateProgress441({held:ids,spark:new Set()});
assert.equal(calc().count,16);assert.equal(calc().total,17);
const onlyShiny={held:ids,spark:new Set([49317])};
assert.equal(ctx.plateProgress441(onlyShiny).count,17,'legacy ownership');
s.client640=true;
assert.equal(ctx.plateProgress441(onlyShiny).count,16,'shiny form does not consume the modern plate');
s.under.plates.push('fairy');assert.equal(calc().count,17);
assert.equal(ctx.plateProgress441(onlyShiny).count,17,'claimed plate still counts');
delete s.client640;
ctx.D.species={...species,sp:{...species.sp,49318:{b:493,t:['NewType']}}};
assert.equal(calc().total,18);assert.equal(calc().count,17);
assert.notEqual(ctx.collection(fixture),result);
console.log('PASS exact wins, max-level reset, regional progress, daily rollover/bonus, plates, immutable cache');
if(process.argv[2]){
  const base=require('node:child_process').execFileSync('git',['show',process.argv[2]+':chrome/app.js'],{encoding:'utf8',maxBuffer:10000000});
  for(const [name,src] of [['base',base],['fold',source]]){
    let iterations=0,forecasts=0,lookups=0;
    const mons=new Proxy(tracked,{get(a,k){if(k===Symbol.iterator)iterations++;return a[k]}});
    const stones=require('../chrome/data/mega.json').stones;
    const g=Object.fromEntries(stones.map(x=>[x.k,1]));
    const box={D:{species,mega:{stones}},SNAP:{mons,mega:{g,s:{...g}}},PCP,ugSource301:()=>null,ugPool301:()=>null,
      stoneClock:()=>'',MSEL:null,availRanges:()=>({kind:'always'}),windows90:()=>[],
      stoneForecast:()=>{forecasts++;return []},rock105:()=>{lookups++;return new Map()},itemUrl:String,sprUrl:String,esc:String,
      megaCardCd:()=>'',timetable84:()=>'',megaQueuePanel:()=>'',megaRoad7:()=>'',megaRaidOverview:()=>'',comboCard:()=>''};
    vm.runInNewContext(section('const collectionCache=','function goalsCard(',src)+section('function mega(){','// ---------- 刷钱',src),box);
    for(let i=0;i<101;i++)box.collection(box.SNAP);
    const counts=[];
    for(const key of [null,stones[0].k]){
      forecasts=lookups=0;
      if(key)delete box.SNAP.mega.s[key];
      const html=box.mega();
      assert.equal((html.match(/data-st="/g)||[]).length,stones.length);
      counts.push([forecasts,lookups]);
    }
    assert.deepEqual(counts,name==='base'?[[42,42],[42,42]]:[[0,0],[1,1]]);
    assert.equal(iterations,name==='base'?2:1);
    console.log(name,'roster traversals',iterations,'forecast and route lookups, full then one missing',counts);
  }
}
