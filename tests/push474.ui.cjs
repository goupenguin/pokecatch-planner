'use strict';
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 for(const engine of ['chromium','firefox']){
  const browser=await play[engine].launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
   await page.setContent('<main class="active" data-tab="push" id="screen-casino"><div id="cs-sum"><b>1,237</b></div><div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div><section data-game425="push"><aside></aside></section></main>');
   for(const f of ['core','push425'])await page.addScriptTag({path:'chrome/'+f+'.js'});
   await page.evaluate(()=>{
    const box=document.querySelector('section'),screen=document.querySelector('main');
    const snap=window.snap={seed:{since:1,id:1},story:{unlocked:50},casino:{coins:1237,push:{played:20,paid:200,won:0,mc:3299,gg:49,k:2,board474:{t:1,items:[[82,160,'it:gem:water.2',0]]}}}};
    const f=window.forecast=PCP.pushForecast426(box.lastElementChild);
    f.update(snap,{});window.fires=0;
    window.controller=PCP.push425({screen,box,owner:'one',forecast:f,snapshot:()=>snap.casino,refresh(){},guard:()=>''});
    screen.querySelector('.cs-ulaunch').onclick=()=>fires++;
   });
   assert.equal(await page.locator('[data-aim440]').inputValue(),'items');
   assert.equal(await page.locator('input:visible').count(),0);
   for(const [pct,count] of [[10,12],[25,30],[50,61],[100,123]]){
    const b=page.locator('[data-pct474="'+pct+'"]');await b.tap();
    assert.equal(await b.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-count425]').inputValue(),String(count));
    assert.equal(await page.locator('[data-note425]').textContent(),count+' 枚 · '+(10*count).toLocaleString('zh-CN')+' 代币');
   }
   const ok=await page.evaluate(()=>{
    const p=snap.casino.push,f=forecast,bar=document.querySelector('progress');
    const left=()=>document.querySelector('[data-left474]').textContent;
    const move=(t,x)=>{p.board474={t,items:[[x,160,'it:gem:water.2',0]]};f.update(snap,{});return f.target474()};
    const shifted=move(5,68),same=move(5,68),still=move(9,68);
    if(shifted.drift!==-14||same.target!==shifted.target||same.drift!==-14||
       still.drift!==0||still.target!==PCP.pushAim474(p).target)throw Error('drift did not settle');
    const first=left();f.coin(21);const second=left();f.coin(22);const third=f.blocked()&&bar.value===3300;
    p.played=22;p.k=3;p.gg=1;p.mc=0;f.update(snap,{});
    if(!f.blocked()||left()!=='等待上台')throw Error('counter reset while stone in flight');
    p.hasMega=true;f.update(snap,{});
    const fourth=f.blocked()&&left()==='台上待领';
    p.hasMega=false;p.alakaziteShiny=true;f.update(snap,{});
    const fifth=!f.blocked()&&bar.value===0&&document.querySelector('[data-shiny474]').dataset.ready==='true';
    p.alakaziteNormal=p.alakaziteDone=true;f.update(snap,{});
    const complete=bar.value===3300&&left().includes('2/2');
    snap.seed.id++;p.alakaziteNormal=p.alakaziteShiny=p.alakaziteDone=false;p.played=0;p.mc=34;p.gg=2;f.update(snap,{});
    const reset=bar.value===34&&f.target474()?.drift===0;
    controller.destroy();return [first,second,third,fourth,fifth,complete,reset,fires];
   });
   assert.deepEqual(ok,['还差 2 枚','还差 1 枚',true,true,true,true,true,0]);
   console.log('PASS',engine,'percentage budgets, no keyboard, no launches, air drop, protection, Mega and account reset');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
