'use strict';
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await pw[engine].launch();
  try{for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
   const p=await b.newPage({viewport:{width,height}});
   p.setDefaultTimeout(4000);
   await p.setContent('<main id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top"></div><div id="pen-eggs"><div class="pen-egg" data-egg="2"></div></div><div id="pen-pc"></div></div></main>');
   for(const name of ['core','pichu'])await p.addScriptTag({path:'chrome/'+name+'.js'});
   await p.evaluate(key=>{
    window.s={seed:{since:456,id:123},eggLaid:13,belue:4,mons:[132,26,25].map(i=>({i,w:'pension',s:0})),eggs:[{uid:2,id:592,known:true,shiny:true}]};
    window.refresh=PCP.pichu.mount(()=>window.s,key,()=>false,()=>true);
   },require('../chrome/data/wild.json').key);
   const box=p.locator('[data-pcp=eggs171]'),rows=box.locator('[data-current446]');
   const counts=box.locator('[data-short527]:visible,[data-spiky527]:visible');
   assert.equal(await counts.count(),1);
   await box.locator(':scope > summary').click();
   await rows.first().waitFor();
   assert.equal(await counts.count(),1);
   assert.equal(await counts.getAttribute('data-spiky527'),'');
   assert.equal(await rows.count(),8);
   await box.locator('[data-egg-sequence] summary').click();
   assert.equal(await rows.count(),24);
   await box.getByText(/已产蛋 ·/).click();
   assert.match(await box.innerText(),/已记录.*异色/);
   assert.equal(await box.locator('th').first().innerText(),'未产蛋');
   assert.equal(await rows.first().evaluate(el=>el.closest('td').textContent.startsWith('#14')),true);
   assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(process.env.PCP_SHOTS)await box.screenshot({path:process.env.PCP_SHOTS+'/breed-'+engine+width+'.png'});
   await p.evaluate(()=>{window.residents=window.s.mons;window.s={...window.s,mons:[],eggLaid:829};window.refresh()});
   await box.getByText(/百变怪.*亲本/).first().waitFor({state:'attached'});
   assert.match(await rows.first().textContent(),/未放亲本/);
   assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await p.evaluate(()=>{window.s={...window.s,mons:window.residents};window.refresh()});
   assert.match(await rows.first().textContent(),/预计[普闪]/);
   await p.evaluate(()=>{window.s={...window.s,seed:{id:4,since:5},eggs:[]};window.refresh()});
   assert.equal(await rows.count(),0);
   assert.equal(await counts.count(),1);
   assert.equal(await counts.getAttribute('data-short527'),'');
   assert.doesNotMatch(await box.textContent(),/已记录/);
   await p.evaluate(()=>{window.s={...window.s,eggServer:true};window.refresh()});
   await box.locator(':scope > summary').click();
   await box.locator('[data-egg-content] > div').first().waitFor();
   assert.equal(await rows.count(),0);
   await p.close();console.log('PASS',engine,width);
  }}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
