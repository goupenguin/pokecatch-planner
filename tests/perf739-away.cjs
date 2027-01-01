'use strict';
// Run in the repository. Both versions receive the same synthetic saves,
// same weather data and same exact encounter counters. No game storage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const W=require('../chrome/data/wild.json'),species=require('../chrome/data/species.json');
const table=require('./legacy-weather.cjs')('wx'),now=Date.parse('2026-12-11T06:01:00+08:00');
const before=process.env.PCP_BASE739||'46b2b6bb7d39';
function load(old){
  const path='chrome/core.js';
  const code=old?execFileSync('git',['show',before+':'+path],{encoding:'utf8',windowsHide:true,maxBuffer:8<<20}):fs.readFileSync(path,'utf8');
  const counts={rolls:0,parses:0,weatherHashes:0,registrations:0};
  class CheckedDate extends Date{static parse(s){counts.parses++;return Date.parse(s)}}
  const context=vm.createContext({Date:CheckedDate,counts});context.self=context;
  vm.runInContext(code.replace('function wildRegistered(species,snap){','function wildRegistered(species,snap){counts.registrations++;')
    .replace('for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);',
      'counts.weatherHashes++;for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);'),context);
  const p=context.PCP;p.setWildMeta(W,{});
  return {p,counts,roll(seed){
    const base=p.mkRoll(W.key,seed.since,seed.id);
    return Object.assign((...args)=>{counts.rolls++;return base(...args)},{_seedTag:base._seedTag});
  }};
}
const old=load(true),current=load(false),seed={id:122,since:33};
function replay({p,roll,counts}){
  const outcomes=[],cache={};
  const input={seed,story:{unlocked:100},wildGifts:{'axew-nest':true},dexCaught:Array.from({length:718},(_,i)=>i+1),
    dexLost:[720,721],dexHere:{},wildN:37,rst:{ch:2},items:{},buffs:{},mons:[{i:31,l:80}]};
  for(let i=0;i<50;i++){
    const s=structuredClone(input);
    s.readAt=now+i*100;s.money=i*10;s.stats={battles:1+i};s.mons[0].xp=i;
    const R=roll(s.seed),rate=W.shinyRate;
    const first=p.predictWildShiny(R,s.wildN,rate);
    const next=p.predictWildShiny(R,first.at+1,rate);
    const periods=p.predictWildShinies(R,s.wildN,rate,7);
    const hunt=p.huntSearch(W,species,s,610,s.readAt,cache,800);
    const skies=[];
    for(const ch of W.ch)for(const r of ch.routes||[]){
      skies.push(p.wildSky(ch.i,r.nm,r.indoor,s.readAt,null,table));
    }
    outcomes.push([first,next,periods,hunt.at,hunt.scanned,hunt.wait,skies]);
  }
  return {counts:{...counts},outcomes:JSON.stringify(outcomes)};
}
const a=replay(old),b=replay(current);
assert.equal(b.outcomes,a.outcomes,'weather, hunt and rolling periods');
for(const k of Object.keys(a.counts))assert(b.counts[k]<a.counts[k]*.8,k+' '+JSON.stringify([a.counts,b.counts]));
const p=current.p;
// Different players, skipped and rewound counters, changes in shiny odds,
// long tails and custom search limits must agree with an uncached oracle.
for(const id of [1,2,1])for(const rate of [.03,.015]){
  const R=current.roll({id,since:7}),ref=(...args)=>R(...args);
  let n=19;
  for(let i=0;i<65;i++){
    if(i===17)n+=163;
    if(i===29)n-=107;
    if(i===43)n=2;
    const count=1+i%20;
    const actual=p.predictWildShinies(R,n,rate,count);
    assert.equal(JSON.stringify(actual),JSON.stringify(p.predictWildShinies(ref,n,rate,count)));
    assert.equal(JSON.stringify(p.predictWildShinies(R,n,rate,count,20)),JSON.stringify(p.predictWildShinies(ref,n,rate,count,20)));
    n=actual[0].at+1;
  }
}
// Live overrides, expiry, hourly changes, a changed origin and a replaced
// series all re-enter the game rules, regardless of prior date-cache hits.
const wx={t0:table.t0,ch:{1:{nodes:{field:{eff:['rain','snow']}}}}};
assert.equal(p.wildSky(1,'field',false,now,null,wx),'rain');
assert.equal(p.wildSky(1,'field',false,now+3600000,null,wx),'snow');
wx.t0='2026-12-11 05:00';
assert.equal(p.wildSky(1,'field',false,now,null,wx),'snow');
wx.ch[1].nodes.field.eff[1]='sun';
assert.equal(p.wildSky(1,'field',false,now,null,wx),'sun');
const roam={at:{243:{ch:1,until:now+1000}},caught:[]};
assert.notEqual(p.wildSky(1,'field',false,now,roam,wx),'sun');
assert.equal(p.wildSky(1,'field',false,now+1000,roam,wx),'sun');
roam.caught.push(243);assert.equal(p.wildSky(1,'field',false,now,roam,wx),'sun');
console.log('PASS PERF739 wild / away',JSON.stringify({old:a.counts,new:b.counts}));
