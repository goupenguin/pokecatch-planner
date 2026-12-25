'use strict';
// Count work on unchanged, moving, and paid frames without simulating inputs.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),cp=require('node:child_process');
const file='chrome/push425.js';
const builds=[cp.execFileSync('git',['show','cc2e04e:'+file],{encoding:'utf8'}),fs.readFileSync(file,'utf8')];
(async()=>{
 for(const name of ['chromium','firefox']){
  const b=await play[name].launch();
  try{
   const p=await b.newPage({viewport:{width:390,height:844},offline:true});
   await p.addScriptTag({path:'chrome/core.js'});
   const results=await p.evaluate(src=>{
    const snapshot=(n,x,t,id=7)=>({seed:{id,since:7},story:{unlocked:99},casino:{push:{k:Math.floor(n/50),gg:n%50,played:n,mc:n-Math.floor(n/50),paid:10*n,won:0,
      board474:{t,items:[[x,105,'it:moon-stone',0],[204,182,'it:rare-candy',0]]}}}});
    const rows=Array.from({length:1200},(_,i)=>snapshot(i<900?10:10+Math.floor((i-900)/3),i<600?72:70+i%11,4*i));
    const test=src.map(s=>{
     const api={...PCP,checks:0,search:0};
     new Function('PCP',s.replace('function display425(el,key,value){','function display425(el,key,value){PCP.checks++;')
       .replace('const board=push?.board474;', 'PCP.search++;const board=push?.board474;'))(api);
     const host=document.createElement('section');document.body.append(host);
     return ()=>{
      const f=api.pushForecast426(host,new Map());api.checks=api.search=0;
      const begin=performance.now();let sum=0;
      for(const q of rows){f.update(q,{});sum+=f.target474().target}
      const ms=performance.now()-begin;
      const results={ms,sum,checks:api.checks,search:api.search,summary:host.textContent};
      const last=structuredClone(rows.at(-1)),stone=last.casino.push;
      stone.hasMega=true;f.update(last,{});if(!f.blocked()||!host.textContent.includes('手动瞄准'))throw Error('stone');
      stone.hasMega=false;stone.alakaziteNormal=true;f.update(last,{});
      if(f.blocked()||!host.textContent.includes('普通✓'))throw Error('receipt');
      f.settings();f.update(last,{});if(!host.textContent.includes('台上'))throw Error('expand');
      f.toggle.click();f.update(snapshot(1,103,1,8),{});
      if(host.textContent.includes('普通✓'))throw Error('owner');
      return results;
     }
    });
    const out=[[],[]];for(let n=0;n<15;n++)for(const k of n%2?[0,1]:[1,0]){const x=test[k]();if(n>=4)out[k].push(x)}
    return out.map(x=>x.sort((a,b)=>a.ms-b.ms)[5]);
   },builds);
   const [prev,next]=results;
   assert.equal(prev.sum,next.sum);assert.equal(prev.search,next.search);assert.equal(prev.summary,next.summary);
   assert(next.checks<prev.checks*.2);
   console.log('PASS 1200 updates',name,results.map(x=>[x.checks,x.search,+x.ms.toFixed(2)]));
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
