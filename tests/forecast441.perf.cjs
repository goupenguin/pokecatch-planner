'use strict';
// Optional comparison against the pre-change worktree. Only exercise the
// countdown and the small lock-only projection, no battle or reward roll.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
global.self=global;
require('../chrome/core.js');
require('../chrome/reminders.js');
require('../chrome/calc.js');
const base=process.argv[2]||'a9fe770',old=path=>cp.execFileSync('git',['show',base+':chrome/'+path],{encoding:'utf8'});
const src=fs.readFileSync('chrome/game.js','utf8');
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j)};
const state={trainer:{id:0,since:1},mons:[],stats:{battles:1},adv:{chapter:0,node:0,nodes:[],event:{raid:true,reg:'kanto',date:'2026-12-24'},battle:{raid:true,enemies:[{id:25}]}},raids:{pity:Object.fromEntries(['kanto','johto','hoenn','sinnoh','unova','kalos'].map((reg,i)=>[reg,{date:'2026-12-24',n:i+1}]))},mega:{}};
async function size(source){
 const worker={PCP,PCC},scope={};
 new Function('self',source)(scope);
 let result;
 const run=scope.__pcpCreateSaveProcessor({...worker,postMessage:r=>{result=r}});
 await run({data:{type:'save',id:1,raw:JSON.stringify(state),lockOnly:true}});
 assert.equal(result.type,'result');
 assert.equal(result.save.raids.pity.kanto.n,1);
 return Buffer.byteLength(JSON.stringify(result.save.raids));
}
(async()=>{
 const oldGame=old('game.js'),M=require('./legacy-weather.cjs')('mega');
 const t=Date.parse('2026-12-24T13:27:48+08:00'),end=(Math.floor(t/36e5)+1)*36e5;
 const raid=M.stones.find(r=>r.k==='pidgeotite');
 let parses=0,paints=0;
 class TestDate extends Date{constructor(...a){super(...a);if(typeof a[0]==='string')parses++}static now(){return t}}
 const before=new Function('window','Date',part(oldGame,'  function raidLeftTxt(','  // Only observed battle-entry')+';return raidLeftTxt')({__pcpMegaD:M},TestDate);
 const timer={set textContent(x){this.text=x;paints++},get textContent(){return this.text}};
 const after=new Function('PCR','timer','let tickBoss441;'+part(src,'  function clockText441(','  function legLines(')+part(src,'  let rules441=','  function chapterLine441(')+'timer441=timer;return bossTime441')(PCR,timer);
 const n=1000;
 function measure(fn){const start=process.hrtime.bigint();for(let i=0;i<n;i++)fn();return Number(process.hrtime.bigint()-start)/1e6}
 const a=measure(()=>before(raid.k)),b=measure(()=>after(end,'换时段',t));
 assert.equal(parses,n*2*raid.raidWin.length);assert.equal(paints,1);
 assert.match(timer.text,/14:00.*00时33分/);
 const oldBytes=await size(old('save-worker.js')),newBytes=await size(fs.readFileSync('chrome/save-worker.js','utf8'));
 assert(newBytes<oldBytes*.8);
 console.log({n,oldParses:parses,newParses:0,newPaints:paints,oldClockMs:a,newClockMs:b,oldPityBytes:oldBytes,newPityBytes:newBytes});
})().catch(err=>{console.error(err.stack);process.exitCode=1});
