'use strict';
// Keep the real 0.6.354 editor, gestures and native saved roster. Delay only
// the synthetic comparison. The previous task sends a stray error first.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,receipt,close,cases,daily}=require('./vx633-all-teamswitch-matrix.test.cjs');
const baseline=process.argv.includes('--baseline');
function stale(source){
  const marker='setTimeout(()=>this.onmessage?.({data:under?';
  assert.ok(source.includes(marker));
  return source.replace(marker,`
    window.sent703=(window.sent703||0)+1;
    setTimeout(()=>{
      const wrong=under?{error:'stale boss',reqId582:msg.gen-1}:{t:'fail',id:msg.reqId582-1};
      this.onmessage?.({data:wrong});
      window.guard703.push({running:test633.status().running,done:test633.status().done});
    },10);
    `+marker);
}
async function test(b,w,h){
  const page=await open(b,w,h);
  try{
    await page.evaluate(()=>{window.guard703=[]});
    await inject(page,stale);
    for(const c of [cases[1],cases[4],cases[5],daily]){
      await scene(page,c);
      if(baseline){
        await page.waitForFunction(()=>test633.status().done&&!test633.status().running);
        const v=await page.evaluate(()=>test633.status());
        assert.match(v.friend,/未完成/);
      }else{
        const v=await receipt(page,c);
        assert.equal(v.status.confirmed,true);
      }
      await close(page);
    }
    const out=await page.evaluate(()=>[sent703,guard703]);
    assert.equal(out[0],4);
    assert.deepEqual(out[1],Array.from({length:4},()=>({running:!baseline,done:baseline})));
    assert.deepEqual(page.errors,[]);
    console.log('PASS',b.browserType().name(),w,baseline?'four false failures reproduced':'four old errors ignored and four saved lineups verified');
  }finally{await page.close()}
}
(async()=>{
  for(const name of (baseline?['chromium']:['chromium','firefox'])){
    const b=await pw[name].launch({headless:true});
    try{for(const [w,h] of (baseline?[[390,844]]:[[390,844],[820,1180],[1280,800]]))await test(b,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
