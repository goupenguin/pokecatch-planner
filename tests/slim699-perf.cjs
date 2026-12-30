'use strict';
// node tests/slim699-perf.cjs <unpacked previous Chrome zip> [candidate directory] [pairs]
// Local fixture, identical click paths, no remote images. TaskDuration covers the
// renderer main thread, not background workers, OS power or device battery life.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {prepare699}=require('./slim699.ui.cjs');
const [base,candidate='chrome',pairs='5']=process.argv.slice(2);
assert(base&&Number.isSafeInteger(+pairs)&&+pairs>0);
delete process.env.PCP_ICONS699;
const med=xs=>[...xs].sort((a,b)=>a-b)[xs.length>>1];
const fields=['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount'];
const fixed=n=>Math.round(n*100)/100;
async function test(browser,dir,scenario){
  const {page,load,fixture,errors,version}=await prepare699(browser,390,844,path.resolve(dir));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const measure=async fn=>{
    const a=await metrics(),data=await fn(),b=await metrics();
    return {...Object.fromEntries(fields.map(k=>[k,fixed((b[k]-a[k])*(k.endsWith('Duration')?1000:1))])),...data};
  };
  try{
    await load();
    const cold=await measure(async()=>{
      await fixture(scenario);
      return page.evaluate(()=>({height:document.body.offsetHeight,nodes:document.querySelectorAll('main *').length,mons:sample699.mons.length}));
    });
    assert.equal(cold.mons,scenario==='large'?1544:155);
    await page.evaluate(()=>{
      const main=document.querySelector('main');
      window.step699=async t=>{
        const start=performance.now();
        const btn=document.querySelector('#tabs [data-t="'+t+'"]')||document.querySelector('main .hub-nav567 [data-t="'+t+'"]');
        if(!btn)throw Error('missing navigation '+main.dataset.page+' to '+t);
        btn.click();
        await Promise.resolve();
        if(main.dataset.page!==t)await new Promise(r=>setTimeout(r,10));
        if(main.dataset.page!==t||main.textContent.includes('这一页算的时候出错了')||main.textContent.length<20)
          throw Error('wrong tab '+main.dataset.page+' / '+t);
        void main.offsetHeight;
        const elapsed=performance.now()-start;
        return [elapsed,main.querySelectorAll('*').length];
      };
      window.cycle699=async n=>{
        const seen={},steps=['dex','mega','trade','lv','home','raids','bosses','home'];
        let work=0,nodes=0;
        for(let j=0;j<n;j++)for(const t of steps){
          const [delta,size]=await step699(t);
          seen[t]=(seen[t]||0)+delta;
          work+=delta;nodes+=size;
        }
        return {ms:work/n,nodes:nodes/n,each:Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,v/n]))};
      };
    });
    await page.waitForTimeout(150);
    const first=await measure(()=>page.evaluate(()=>cycle699(1)));
    const repeat=await measure(()=>page.evaluate(()=>cycle699(5)));
    const idle=await measure(()=>page.waitForTimeout(1100));
    // Include a real roster change and an inventory change, preserving all
    // eight navigations and all 36 cards in a page of the collection.
    const change=await measure(()=>page.evaluate(async()=>{
      const copy=structuredClone(sample699);
      copy.mons[1].l++;copy.items['rare-candy']++;copy.dexCaught.push(699);
      copy._sig='changed';copy._calcSig='new-level';
      PCP_APP.setSnap(copy,'manual');
      const result=await cycle699(1);
      return result;
    }));
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>window.saveWrites),0);
    return {version,cold,first,repeat,idle,change};
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const output={};
    for(const scenario of (process.env.PCP_BENCH699||'normal large').split(' ')){
      const samples={base:[],candidate:[]};
      for(let i=0;i<+pairs;i++)for(const side of (i%2?['candidate','base']:['base','candidate'])){
        const m=await test(browser,side==='base'?base:candidate,scenario);
        samples[side].push(m);
        console.log(scenario,i+1,side,m.version,'first / repeat / change',...[m.first,m.repeat,m.change].map(v=>fixed(v.ms)));
      }
      const result={};
      for(const group of ['cold','first','repeat','idle','change']){
        const keys=Object.keys(samples.base[0][group]).filter(k=>k!=='each');
        result[group]={};
        for(const k of keys){
          const m=side=>med(samples[side].map(t=>t[group][k])),a=m('base'),b=m('candidate');
          result[group][k]=[fixed(a),fixed(b),a?fixed(100*b/a):null];
        }
        if(group==='repeat'){
          for(const tab of Object.keys(samples.base[0].repeat.each)){
            const m=side=>med(samples[side].map(t=>t.repeat.each[tab])),a=m('base'),b=m('candidate');
            result[group][tab]=[fixed(a),fixed(b),a?fixed(100*b/a):null];
          }
        }
      }
      output[scenario]={result,samples};console.log(scenario,JSON.stringify(result));
      if(process.env.PCP_PERF699)fs.writeFileSync(process.env.PCP_PERF699,JSON.stringify(output,null,2));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
