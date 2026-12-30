'use strict';
// Sample the frame where the native search removes vg-flat. A settled
// screenshot alone misses a one-frame intrinsic height on a scored block.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const assert=require('node:assert/strict');
const script=process.env.SCRIPT724,trace=process.env.TRACE724==='1';
if(script)process.env.REF515='off';
process.env.BOX515='1544';
assert.equal(require('./client673.cjs').selected?.id,'06354');
async function prepare(p){
  await p.evaluate(()=>{
    const app=real440,game=app.Game,s=game.S;
    for(const [i,m] of s.mons.entries()){
      m.level=i%3===0?72:100;m.rank=i%3;m.fav=i%7===0;m.taste=null;
    }
    s.stats.battles++;window.battles724=s.stats.battles;
    game.save();app.Screens.team.render();
    window.rows724=()=>{
      const grid=document.getElementById('pc-grid'),flat=grid.classList.contains('vg-flat');
      let visible=0,pending=0,clipped=0;
      for(const el of grid.querySelectorAll('.pc-cell[data-uid]')){
        const r=el.getBoundingClientRect();
        if(!r.width||r.bottom<=0||r.top>=innerHeight)continue;
        visible++;
        if(!el.dataset.pcpNativeScore){pending++;continue}
        const b=el.closest('.vg-block'),style=b&&getComputedStyle(b);
        if(style?.contentVisibility!=='auto')continue;
        const score=getComputedStyle(el,'::before'),tag=el.querySelector('.pcp-tb679');
        const bottom=tag?tag.getBoundingClientRect().bottom:
          r.top+parseFloat(getComputedStyle(el).borderTopWidth)+parseFloat(score.top)+parseFloat(score.height);
        if(!Number.isFinite(bottom)||bottom>b.getBoundingClientRect().bottom+parseFloat(style.overflowClipMargin))clipped++;
      }
      return {flat,visible,pending,clipped};
    };
  });
}
async function check(p){
  if(script){
    await p.evaluate(()=>{delete window.browser});await p.addScriptTag({path:script});
    await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
    await prepare(p);
  }
  p.setDefaultTimeout(20000);
  await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats?.battles===battles724);
  const bar=p.locator('[data-qtab679=tb]'),grid=p.locator('#pc-grid'),search=p.locator('#screen-team #pc-search');
  const move=()=>grid.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-350));
  const stable=async()=>{
    await p.waitForFunction(()=>{
      const row=rows724();
      return !row.flat&&row.visible>0&&!row.pending;
    });
  };
  await bar.waitFor();await move();await stable();
  let frames=0,clipped=0,animated=0;
  const delays=[30,90,145,180,210,235,260,300,350,400,460,520,590,660];
  for(const delay of delays){
    await bar.tap();await move();
    await p.locator('#pc-grid [data-pcp-taste679]').first().waitFor({state:'attached'});
    await stable();
    await search.fill('杰尼龟');await move();await p.waitForTimeout(690);await stable();
    await search.fill('');await move();await p.waitForTimeout(delay);
    await bar.tap();await move();
    const result=await p.evaluate(()=>new Promise(resolve=>{
      const start=performance.now();let n=0,flat=0,cut=0;
      const tick=()=>{
        const row=rows724();n++;if(row.flat)flat++;if(row.clipped)cut++;
        if(performance.now()-start>740)resolve({n,flat,cut});else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }));
    frames+=result.n;if(result.cut)clipped++;if(result.flat)animated++;
    await stable();
    const last=await p.evaluate(()=>rows724());
    assert.equal(last.clipped,0);assert(last.visible>0);
    assert.equal(await p.locator('#screen-team [data-pcp-taste679]').count(),0);
  }
  console.log('LIFE724',p.context().browser().browserType().name(),p.viewportSize().width,
    {frames,animated,clipped,cases:delays.length});
  assert(frames>delays.length&&animated>0,'native animation not exercised');
  if(!trace)assert.equal(clipped,0,'scored row outside its block during native search');
}
(async()=>{
  const b=await pw[process.env.ENGINE407||'firefox'].launch({headless:true});
  try{await setup(b,Number(process.env.WIDTH724||820),check,prepare)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
