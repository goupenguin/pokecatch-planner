'use strict';
// Exercise both production timer versions in a real DOM. Only Date/setTimeout are virtualized.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {pair,fixture}=require('./perf445.test.cjs');
function compare({pair,body}){
  const make=new Function('return '+body)(),result={};
  document.body.innerHTML='<main id="trips"></main>'+'<article><span>队伍</span><i></i></article>'.repeat(240);
  for(const [name,tab,ends] of [['home','home',[]],['empty','ug',[]],['finished','ug',[99000]],['live','ug',[99999999,98999999,97999999]]]){
    const times=[[],[]],stats=[];
    for(let pass=0;pass<9;pass++)for(const i of pass%2?[1,0]:[0,1]){
      const run=make(pair[i],document);
      run.paint(tab,ends);
      const t=performance.now();
      run.advance(86400000);
      const ms=performance.now()-t;
      if(pass>=2)times[i].push(ms);
      stats[i]={...run.stats(),text:run.text()};
    }
    result[name]={ms:times.map(xs=>+xs.sort((a,b)=>a-b)[3].toFixed(3)),stats};
  }
  return result;
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{
      const page=await browser.newPage({viewport:{width:390,height:844}});
      const result=await page.evaluate(compare,{pair,body:fixture.toString()});
      for(const [name,{ms,stats}] of Object.entries(result)){
        console.log(engine,name,'ms',ms,'calls',stats.map(s=>s.calls),'scans',stats.map(s=>s.scans));
        assert.deepEqual(stats[1].text,stats[0].text);
        assert.deepEqual(stats.map(s=>s.calls),[86400,name==='live'?86400:8640]);
        assert.deepEqual(stats.map(s=>s.scans),[86401,name==='home'?0:name==='live'?86401:1]);
      }
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
