'use strict';
const assert=require('node:assert/strict');
process.env.PCP_PUBLIC_APP||='dist/public-0635b-app.js';
const run=require('./candy514.ui.cjs');
const width=+process.argv[2]||390,engine=process.env.ENGINE407||'chromium';
function prepare(kind){
  // Hold an actual offline game write until the test releases it. The planner
  // never receives a fake success and must not issue another click meanwhile.
  const set=Storage.prototype.setItem;
  const stops=kind==='slow'?[5,17]:[5];
  Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1'&&stops[0]===at440.length+1){
      stops.shift();
      window.release636=()=>{window.release636=null;set.call(this,k,v)};
      return;
    }
    return set.call(this,k,v);
  };
}
async function check(kind){
  await run('long',{prepare,prepareArg:kind,probe:async page=>{
    const b=page.locator('[data-pcp=feed503]'),info=page.locator('[data-pcp=feed514]');
    const state=()=>page.evaluate(()=>({count:at440.length,rare:real440.Game.S.items['rare-candy'],level:real440.Game.getMon(2).level,
      plans:window.plans,calls:work440.calls,rank:real440.Game.getMon(2).rank}));
    await b.tap();
    const held=async n=>{
      await page.waitForFunction(n=>window.release636&&at440.length===n,n);
      await page.waitForTimeout(135);
      assert.equal((await state()).count,n,'another click preceded the save receipt');
      assert.equal(await b.textContent(),'取消喂糖');
    };
    await held(5);
    if(kind==='slow'){
      await page.evaluate(()=>release636());await held(17);
      assert.match(await info.textContent(),/已喂 16 颗 · 等待确认/);
      await b.scrollIntoViewIfNeeded();
      const shape=await info.evaluate(el=>{
        const r=el.getBoundingClientRect(),a=el.querySelector('button').getBoundingClientRect();
        const grid=document.querySelector('.dc-candies').getBoundingClientRect();
        return el.scrollWidth<=el.clientWidth+1&&r.x>=0&&r.right<=innerWidth+1&&r.bottom<=grid.top+1&&
          a.height>=44&&document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)===el.querySelector('button');
      });
      assert.equal(shape,true,'cancel or progress clipped');
      await page.screenshot({path:'dist/vx636-'+engine+'-'+width+'-feed.png'});
      await page.evaluate(()=>release636());
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent==='升阶');
      assert.deepEqual(await state(),{count:104,rare:205,level:100,rank:4,plans:1,calls:0});
    }else{
      if(kind==='cancel'||kind==='resume')await b.tap();
      else await page.evaluate(k=>{
        const E=real440.Game;
        if(k==='switch')document.querySelector('.mon-card').dataset.uid='other';
        if(k==='detach')document.querySelector('.mon-card').remove();
        if(k==='replace')document.querySelector('[data-pcp=feed514]').remove();
        if(k==='close')document.querySelector('#modal-root').classList.remove('open');
        if(k==='blur')window.dispatchEvent(new Event('blur'));
        if(k==='stock'){E.S.items['rare-candy']++;E.save()}
        if(k==='owner'){E.S.trainer.id++;E.save()}
      },kind);
      if(kind!=='stock'&&kind!=='owner')await page.evaluate(()=>release636());
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent!=='取消喂糖');
      await page.waitForTimeout(240);
      const r=await state();
      assert.equal(r.count,5);assert.equal(r.rare,kind==='stock'?233:232);assert.equal(r.plans,1);
      if(kind==='cancel'||kind==='resume')assert.match(await info.textContent(),/已取消/);
      if(kind==='detach'||kind==='close')assert.equal(await b.count(),0);
      if(kind==='replace')assert.equal(await b.count(),1);
      if(kind==='resume'){
        await b.tap();
        await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent==='升阶');
        assert.deepEqual(await state(),{count:104,rare:205,level:100,rank:4,plans:2,calls:0});
      }
    }
  }});
  console.log('PASS',engine,width,kind);
}
(async()=>{
  const kinds=process.argv.slice(3);
  if(!kinds.length)kinds.push('slow','cancel','switch','stock','owner','blur','detach','replace','close','resume');
  for(const kind of kinds)await check(kind);
})().catch(e=>{console.error(e);process.exitCode=1});
