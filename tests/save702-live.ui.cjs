'use strict';
// Local public client and synthetic trainers in an isolated browser context.
// Only native Game.save() creates fixture saves. No direct game storage writes.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const script=process.env.SCRIPT702;
if(script)process.env.REF515='off';
process.env.BOX515='1544';
async function trace(page){
  await page.addInitScript(()=>{
    const log=window.ack702={jobs:[],applied:[],damaged:0};
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args);
        this.addEventListener('message',({data:m})=>{
          if(m?.type!=='result'||!m.delta||!log.arm)return;
          // Change only our copy of this incoming worker response.
          log.damaged=m.id;log.arm=false;m.delta.changes=[[-1,{u:2,i:42}]];
        });
      }
      postMessage(m,...args){
        if(m?.type==='save')log.jobs.push([m.id,m.why,m.patch123,!!m.lockAck]);
        super.postMessage(m,...args);
      }
    };
    window.addEventListener('pcp-save-ready',()=>{
      const z=window.__pcpFastSave?.(['trainer','stats']);
      if(z?.trainer)log.applied.push([z.trainer.id,z.trainer.since,z.stats?.battles,log.damaged,log.jobs.length]);
    });
  });
}
async function check(page){
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:script});
  }
  const wait=async(id,since,b)=>page.waitForFunction(([id,since,b])=>{
    const a=window.__pcpFastSave?.(['trainer','stats']);
    return a?.trainer?.id===id&&a.trainer.since===since&&(b==null||a.stats?.battles===b);
  },[id,since,b],{timeout:15000});
  await wait(498,651);
  async function act(id,since,b,damage=false){
    await page.evaluate(([id,since,b,damage])=>{
      const g=real440.Game,s=g.S;
      s.trainer.id=id;s.trainer.since=since;s.stats.battles=b;s.mons[100].xp++;
      ack702.arm=damage;g.save();
    },[id,since,b,damage]);
    await wait(id,since,b);
  }
  await act(498,651,21);
  await act(498,651,22,!script);
  await act(499,651,23);
  await act(499,652,24);
  await act(498,651,25);
  const {jobs,applied,damaged}=await page.evaluate(()=>ack702);
  const hits=jobs.filter(t=>t[1]==='resync');
  if(!script){
    assert.ok(damaged>0,'real worker must return a delta');
    assert.equal(hits.length,1);assert.equal(hits[0][0],damaged+1);
    assert.deepEqual(hits[0].slice(2),[false,false]);
    const first=applied.find(t=>t[2]===22);
    assert.ok(first&&first[4]>jobs.findIndex(t=>t[0]===hits[0][0]),'never publish the bad reply');
  }else assert.equal(hits.length,0);
  assert.deepEqual(applied.filter(t=>t[2]>=21&&t[2]<=25).map(t=>t.slice(0,3))
    .filter((t,i,a)=>!i||a[i-1][2]!==t[2]),
    [[498,651,21],[498,651,22],[499,651,23],[499,652,24],[498,651,25]]);
  console.log('PASS',page.context().browser().browserType().name(),page.viewportSize().width,
    script?'userscript':'worker','5 native saves, full rereads',hits.length);
}
(async()=>{
  for(const engine of (process.env.ENGINE702||'chromium,firefox').split(',')){
    const browser=await pw[engine].launch({headless:true});
    try{for(const w of (process.env.WIDTH702||'390,820,1280').split(',').map(Number))await setup(browser,w,check,null,trace)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
