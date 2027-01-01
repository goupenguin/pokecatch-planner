'use strict';
// Real client and button receipts, isolated synthetic save. No live game requests.
const assert=require('node:assert/strict'),run=require('./candy514.ui.cjs');
function prepare(kind){
 const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
 m.id=490;m.rank=kind==='zero'?0:1;m.level=85;m.xp=104166;m.shiny=true;
 s.items={'exp-candy-s':13,'exp-candy-m':8,'exp-candy-xl':149,'exp-candy-big':64,'rare-candy':22};
 if(kind==='short')s.items={'exp-candy-s':2,'rare-candy':22};
 s.candyRare=true;s.candyBig=true;s.adv.chapter=81;
 E.save();a.Screens.team.render();
}
async function probe(page,unused,kind){
 const toggle=page.locator('.dc-head [data-pcp=candy-green]'),action=page.locator('[data-pcp=feed503]');
 const row=page.locator('[data-pcp=feed514]'),line=kind==='zero'?98:91;
 const state=()=>page.evaluate(()=>{
   const E=real440.Game,s=E.S,m=E.getMon(2);
   return {lv:m.level,rank:m.rank,rare:s.items['rare-candy'],n:at440.length,calls:work440.calls,plans:window.plans||0,
    steps:at440.map(x=>x[1]),msg:document.querySelector('[data-pcp=feed514]').innerText};
 });
 await toggle.tap();
 assert.equal(await toggle.getAttribute('data-mode'),'orange');
 await toggle.tap();
 if(kind==='optout')await row.locator('input').uncheck();
 if(kind==='reserve'){
   await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+PCP.ugOwner(PCP.slim(real440.Game.S,{}))]:19}));
   // The fixture starts at 10. Wait for the requested 19, including the refreshed snapshot.
   await page.waitForFunction(()=>document.querySelector('[data-pcp=feed514]')?.textContent.includes('留 19 颗'));
 }
 // A cold device can load XP data after the line preferences. Only allow
 // that specific loading state to settle. A disabled ready card still fails.
 await page.waitForFunction(()=>!document.querySelector('[data-pcp=feed514]')?.textContent.includes('正在读取资料'),null,{timeout:4500});
 const before=await state();
 assert.equal(before.n,0);assert.equal(before.rare,22);assert.equal(before.lv,85);
 if(kind==='short'){
   // Since FEED851, insufficient stock must leave the entire inventory intact.
   assert.match(before.msg,/经验糖不足/);
   assert.equal(await action.isEnabled(),false);
   await action.evaluate(b=>b.click());
   await page.waitForTimeout(180);
   const after=await state();
   assert.equal(after.n,0);assert.equal(after.lv,before.lv);assert.equal(after.rare,before.rare);
   assert.equal(await page.evaluate(()=>real440.Game.S.items['exp-candy-s']),2);
   console.log('PASS short disabled, no XP or rare candy spent');
   return;
 }
 assert(await action.isEnabled(),before.msg);
 assert.match(await toggle.textContent(),/红线/);assert((await row.innerText()).includes('黄线 '+line));
 const a=await action.boundingBox(),grid=await page.locator('.dc-candies').boundingBox();
 assert(a.height>=44&&a.y+a.height<=grid.y+1&&a.x>=0&&a.x+a.width<=page.viewportSize().width);
 assert(await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await page.screenshot({path:'dist/feed676-'+process.env.ENGINE407+'-'+page.viewportSize().width+'-'+kind+'.png'});
 await action.tap();
 await page.waitForFunction(()=>at440.length>0&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖',null,{timeout:12000});
 const after=await state();
 assert.equal(after.rank,before.rank);
 assert.equal(after.calls,0);assert.equal(after.plans,1);
 assert.equal(after.rare,kind==='reserve'?19:kind==='optout'?22:22-(100-line));
 assert.equal(after.lv,kind==='optout'?line:kind==='reserve'?line+3:100);
 assert.equal(await page.evaluate(async()=>{const k='pcpCardLine615-'+PCP.ugOwner(PCP.slim(real440.Game.S,{}));return (await browser.storage.local.get(k))[k]}),'red');
 console.log('PASS',kind,after.lv,after.rare,after.n);
}
(async()=>{const cases=process.argv.slice(3);for(const kind of cases.length?cases:['zero','one','optout','reserve','short'])await run(kind,{prepare,probe})})().catch(e=>{console.error(e);process.exitCode=1});
