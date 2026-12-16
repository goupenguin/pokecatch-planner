'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
global.self=global;require('./core');
const data=k=>require('./data/'+k+'.json');
const W=data('wild'),L=data('live'),wx=data('wx');L.routes105=data('route');
const code=fs.readFileSync(__dirname+'/giant-engine.js','utf8'),a=code.indexOf('O=[{gem:"venusaurite"');
assert(a>0);
assert.equal(JSON.stringify(vm.runInNewContext(code.slice(a+2,code.indexOf(',se=',a)),{}, {timeout:500})),JSON.stringify(L.drops));
assert(code.includes('const j=.01,g=15,')&&L.spotRate===.01&&L.spotGap===15);
let count=0;
const s=PCP.slim({trainer:{since:123,id:1},adv:{chapter:0,unlocked:101},mons:[],stats:{battles:10},mega:{g:{},s:{}},elite:{}},{});
for(let h=0;h<24;h++){
 const now=Date.parse('2026-12-16T00:00:00+08:00')+h*3600000;
 const ranked=PCP.stoneRanks105(s,W,L,wx,L.routes105,now);
 for(const d of L.drops)for(const k of [d.gem].flat())for(const row of ranked.get(k)||[]){
  const n=PCP.stoneBattles175(s,W,L,wx,row.ci,{gems:[k]},7,now);
  assert(Math.abs(n-7*d.rate*row.cost/row.expected)<1e-7,k);count++;
 }
}
assert(count>100);
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const ctx={PCP,LIVE:L,WILD:W,window:{__pcpWX:wx},saveSnapshot:s,localStorage:{getItem(){},setItem(){throw Error('unexpected write')}}};
vm.runInNewContext(game.slice(game.indexOf('  let SH={};'),game.indexOf('  function hoursTxt(')),ctx);
const eta=(left,b)=>ctx.stoneEta('q:gengarite',left,'',{}, {ci:4},{left:b},{stats:{battles:200,playMs:2000000}});
assert.match(eta(3,4),/34 场.*6 分钟/);assert.match(eta(1,0),/现在可/);
assert(!game.includes('pcpStoneHist'));
console.log('PASS source rules',L.drops.length,'hourly routes',count,'spot gap and instant retry');
