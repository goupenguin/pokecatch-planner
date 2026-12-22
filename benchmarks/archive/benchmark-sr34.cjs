'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
function setup(dir){
 dir=path.resolve(dir);
 const g=fs.readFileSync(dir+'/game.js','utf8'),get=k=>require(dir+'/data/'+k+'.json');
 const c=vm.createContext({Date:class extends Date{static now(){return Date.parse('2026-12-17T00:37:00+08:00')}},LIVE:get('live'),wildData:get('wild'),__pcpWX:get('wx'),__pcpMegaD:get('mega')});
 c.self=c.window=c;c.LIVE.routes105=get('route');
 vm.runInContext(fs.readFileSync(dir+'/core.js','utf8'),c);
 for(const name of ['chapterRaid90','raidTarget87','stoneCatalog104']){
  const i=g.indexOf('function '+name+'(');
  vm.runInContext(g.slice(i,g.indexOf('\n}',i)+2),c);
 }
 const S={trainer:{id:45,since:123},adv:{chapter:52,unlocked:101},stats:{battles:100},mons:[],mega:{}};
 c.saveSnapshot=c.PCP.slim(S,{});
 const key='blazikenite',rank=c.PCP.stoneRanks105;
 let n=0;c.PCP.stoneRanks105=(...a)=>{n++;return rank(...a)};
 const one=g.includes('dropOnly:true');
 return ()=>{delete c.stoneCatalog104.last34;n=0;let row;
 for(let j=0;j<10;j++){
 const ci=j%2?33:32;
 let rows=c.stoneCatalog104(c.LIVE,one?{key,ci,fallbackCi:31,dropOnly:true}:{key,ci});
 if(!one&&!rows.some(r=>r.k===key&&r.ci===ci))rows=c.stoneCatalog104(c.LIVE,{key,ci:31});
 row=rows.find(r=>r.k===key);assert.equal(row?.ci,31);
 }return [n,JSON.stringify(row)]};
}
const pair=process.argv.slice(2).map(setup),samples=[[],[]],last=[];
for(let i=0;i<9;i++)for(const j of i%2?[1,0]:[0,1]){
 const start=process.cpuUsage();last[j]=pair[j]();const d=process.cpuUsage(start);
 if(i>1)samples[j].push((d.user+d.system)/1000);
}
assert.equal(last[0][1],last[1][1]);console.log('CPU ms',samples.map(x=>x.sort((a,b)=>a-b)[3]),'rank calls',last.map(x=>x[0]));
