'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
function hud(dir){
 dir=path.resolve(dir);
 const g=fs.readFileSync(dir+'/game.js','utf8');
 let t=Date.parse('2026-12-16T11:00:00+08:00'),writes=0,enc=0;
 const get=k=>require(dir+'/data/'+k+'.json');
 const c=vm.createContext({Date:class extends Date{static now(){return t}},localStorage:{getItem(){return null},setItem(){writes++}},LIVE:get('live'),WILD:get('wild'),__pcpWX:get('wx')});
 c.self=c.window=c;c.LIVE.routes105=get('route');
 vm.runInContext(fs.readFileSync(dir+'/core.js','utf8'),c);
 vm.runInContext(g.slice(g.indexOf('  let SH={};'),g.indexOf('  function hoursTxt(')),c);
 const S={trainer:{id:1,since:123},adv:{chapter:0,unlocked:101},stats:{battles:300,playMs:1500000},mons:[],mega:{}};
 c.saveSnapshot=c.PCP.slim(S,{});
 const pool=c.PCP.wildPoolOf;c.PCP.wildPoolOf=(...a)=>{enc++;return pool(...a)};
 const x={kind:'drop',gems:['venusaurite'],tag:'venusaurite',n:0},F={ci:0,list:[x]};
 return ()=>{writes=enc=0;let txt;
 for(let j=0;j<1000;j++){
  t+=200;x.n+=j%10===0?1:0;c.noteStones(S,F);
  txt=c.stoneEta('n:venusaurite',1200-x.n,'',x,F,null,S);
 }
 assert(txt.includes('约'),txt);return {writes,enc,txt}};
}
const pair=process.argv.slice(2).map(hud),samples=[[],[]],last=[];
for(let i=0;i<9;i++)for(const j of i%2?[1,0]:[0,1]){
 const start=process.cpuUsage();last[j]=pair[j]();const d=process.cpuUsage(start);
 if(i>1)samples[j].push((d.user+d.system)/1000);
}
console.log('HUD',samples.map(x=>x.sort((a,b)=>a-b)[3]),last);
assert.equal(last[1].writes,0);
