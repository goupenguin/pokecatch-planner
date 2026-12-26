'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict');
const current=fs.readFileSync('chrome/core.js','utf8');
const old=cp.execFileSync('git',['show','c64781f:chrome/core.js'],{encoding:'utf8',maxBuffer:8e6});
const hour=3600000,t=Date.parse('2026-12-22T12:00:00Z');
function load(src,none=false){
  const c=vm.createContext({scans:0});c.self=c;
  const signature=/function raidHour\(key,time(?:,roamOrSnap)?\)\{/;
  assert.match(src,signature);
  vm.runInContext(src.replace(signature,'$&scans++;'+(none?'return false;':'')),c);
  return c;
}
const a=load(old),b=load(current),empty=load(current,true);
const keys=['pidgeotite','absolite','glalitite','latiosite','steelixite','banettite','mawilite','manectite','altarianite','diancite'];
for(const now of [t,t+hour-1,t+hour,t+hour*12,t-1,t]){
  for(const k of keys)assert.equal(a.PCP.nextMegaHour(k,now),b.PCP.nextMegaHour(k,now));
}
for(let j=0;j<10;j++)assert.equal(empty.PCP.nextMegaHour('empty',t+j),null);
assert.equal(empty.scans,168);
const trial=c=>{
  c.PCP.nextMegaHour(keys[0],t-hour);c.scans=0;
  const begin=performance.now();let total=0;
  for(let j=0;j<2000;j++)for(const k of keys)total+=c.PCP.nextMegaHour(k,t+j*1000)/hour;
  return {ms:performance.now()-begin,scans:c.scans,total};
};
const prev=[],next=[];
for(let j=0;j<7;j++){
  if(j%2){prev.push(trial(a));next.push(trial(b))}else{next.push(trial(b));prev.push(trial(a))}
  assert.equal(prev[j].total,next[j].total);assert.equal(prev[j].scans,2000*next[j].scans);
}
const med=x=>x.sort((i,j)=>i.ms-j.ms)[3];
console.log('PASS same 20000, negative cache, hour change and rollback',med(prev),med(next));
