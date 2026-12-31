'use strict';
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 for(const engine of ['chromium','firefox']){
  const browser=await play[engine].launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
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
   const aim=page.locator('[data-aim440]');
   assert.equal(await aim.inputValue(),'value');
   assert.equal(await page.evaluate(()=>forecast.target474().target),136);
   await aim.selectOption('items');
   assert.equal(await aim.inputValue(),'items');
   assert.equal(await page.locator('input:visible').count(),0);
   assert.equal(await page.locator('[data-budget474],[data-pct474],[data-all425]').count(),0);
   assert.equal(await page.locator('[data-go425]').textContent(),'一键投完所有');
   for(const coins of [0,9,10,19,20,11006,1237]){
    await page.evaluate(n=>{snap.casino.coins=n;document.querySelector('#cs-sum b').textContent=n.toLocaleString('en-US')},coins);
    assert.equal(await page.locator('[data-count425]').inputValue(),String(Math.floor(coins/10)));
    assert.equal(await page.locator('[data-go425]').isDisabled(),coins<10);
    assert.equal(await page.locator('[data-plan574]').isVisible(),coins>=10);
    if(coins>=10){
     assert.ok((await page.locator('[data-plan-eta574]').textContent()).includes('投完 '+coins.toLocaleString('zh-CN')+' 币'));
     assert.match(await page.locator('[data-note425]').textContent(),/回币会继续投/);
    }
   }
   const ok=await page.evaluate(()=>{
    const p=snap.casino.push,f=forecast,bar=document.querySelector('progress');
    const left=()=>document.querySelector('[data-left474]').textContent;
    const extra=document.querySelector('[data-other497]');
    const order=()=>bar.getBoundingClientRect().left<extra.getBoundingClientRect().left;
    if(!order()||extra.value!==0||bar.value!==3299)throw Error('first stone and unopened second');
    const move=(t,x)=>{p.board474={t,items:[[x,160,'it:gem:water.2',0]]};f.update(snap,{});return f.target474()};
    const shifted=move(5,68),same=move(5,68),still=move(9,68);
    if(shifted.drift!==-14||same.target!==shifted.target||same.drift!==-14||
       still.drift!==0||still.target!==PCP.pushAim474(p).target)throw Error('drift did not settle');
    f.settings();
    p.board474={t:13,items:[[56,145,'it:gem:water.2',0]]};f.update(snap,{});
    const mode=document.querySelector('[data-strategy440]');
    if(!mode.textContent.includes('左侧道具 · 投左路 · 侧边纠偏')||!mode.textContent.includes('可能多耗币'))throw Error('missing edge hint');
    const outward=f.target474().target;
    p.board474={t:17,items:[[56,145,'it:gem:water.2',0]]};f.update(snap,{});
    if(f.target474().target<=outward||f.target474().drift!==0)throw Error('persistent edge drift');
    p.board474={t:21,items:[[216,145,'it:gem:water.2',0]]};f.update(snap,{});
    if(!mode.textContent.includes('右侧道具 · 投右路 · 侧边纠偏'))throw Error('mirrored hint');
    const first=left();f.coin(21);const second=left();f.coin(22);const third=f.blocked()&&bar.value===3300;
    p.played=22;p.k=3;p.gg=1;p.mc=0;f.update(snap,{});
    if(!f.blocked()||left()!=='等待上台')throw Error('counter reset while stone in flight');
    p.hasMega=true;f.update(snap,{});
    const fourth=f.blocked()&&left()==='台上待领';
    p.hasMega=false;p.alakaziteShiny=true;f.update(snap,{});
    const fifth=!f.blocked()&&bar.value===0&&document.querySelector('[data-shiny474]').dataset.ready==='true';
    p.alakaziteNormal=p.alakaziteDone=true;f.update(snap,{});
    const complete=bar.value===3300&&left().includes('2/2')&&extra.value===1&&!order();
    snap.seed.id++;p.alakaziteNormal=p.alakaziteShiny=p.alakaziteDone=false;p.played=0;p.mc=34;p.gg=2;f.update(snap,{});
    const reset=bar.value===34&&f.target474()?.drift===0&&extra.value===0&&order();
    controller.destroy();return [first,second,third,fourth,fifth,complete,reset,fires];
   });
   assert.deepEqual(ok,['还差 2 枚','还差 1 枚',true,true,true,true,true,0]);
   const checks=await page.evaluate(()=>{
    let now=1000;
    Object.defineProperty(performance,'now',{value:()=>now});
    const memory=new Map(),host=document.querySelector('section'),open=()=>{const f=PCP.pushForecast426(host,memory);f.aim.value='items';return f};
    const sample=(played,mc,t,extra={})=>({seed:{id:17,since:2},casino:{push:{played,mc,gg:played%50,k:0,
      board474:{t,items:[[64,195,'it:gem:water.2',0],[208,140,'it:fire-stone',0],[208,157,'it:fire-stone',0],
        [208,174,'it:fire-stone',0],[208,191,'it:fire-stone',0]]},...extra}}});
    let v=open();const a=[];
    v.update(sample(10,3299,10));v.settings();
    a.push(v.target474().target>136&&host.textContent.includes('投中右'));
    now+=9000;v.update(sample(9,3298,9));a.push(!v.target474());
    v=open();v.update(sample(10,3299,10));a.push(!v.target474());
    v.update(sample(11,0,11));v.coin(11);a.push(v.blocked());
    v=open();v.update(sample(11,0,11));a.push(v.blocked());
    v.update(sample(11,0,12,{hasMega:true}));a.push(v.blocked());
    v.update(sample(11,0,13));a.push(v.blocked());
    v=open();v.update(sample(11,0,13));a.push(v.blocked());
    v.update(sample(11,0,14,{hasMega:true}));a.push(v.blocked());
    v.update(sample(11,0,15,{alakaziteNormal:true}));a.push(!v.blocked());
    v.update(sample(11,0,14,{hasMega:true}));a.push(!v.blocked()&&v.target474().t===15);
    v.update(sample(12,1,16,{alakaziteNormal:true}));a.push(!v.blocked());
    const next=sample(12,1,16,{hasMega:true});v.update(next);
    const guest=sample(1,1,2);guest.seed.id=42;v.update(guest);a.push(!v.blocked()&&v.target474().t===2);
    const both=sample(100,1,123,{board474:{t:123,items:[[51,105,'it:fire-stone',0],[177,227,'it:moon-stone',0]]}});
    v.update(both);v.settings();
    a.push(v.target474().id==='it:moon-stone');
    v.budget510(400);
    a.push(v.target474().id==='it:fire-stone'&&host.textContent.includes('长局'));
    v.coin(101,399);v.update(both);
    a.push(v.target474().id==='it:fire-stone');
    v.coin(101,64);
    a.push(v.target474().id==='it:moon-stone'&&host.textContent.includes('收尾'));
    v.budget510(600);v.update(guest);v.update(both);
    a.push(v.target474().id==='it:moon-stone');
    v.budget510(600);v=open();v.update(both);
    a.push(v.target474().id==='it:moon-stone');
    v.budget510(600);v.budget510();
    a.push(v.target474().id==='it:moon-stone');
    now+=8600;v.budget510(600);v.coin(102,63);
    a.push(!v.target474());
    return a;
   });
   assert.deepEqual(checks,Array(21).fill(true));
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,'full wallet and item targeting, no keyboard, no launches, air drop, protection, Mega and account reset');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
