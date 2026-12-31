'use strict';
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 const browser=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
 try{
   const page=await browser.newPage({viewport:{width:320,height:700},hasTouch:true});
   await page.setContent('<main><div id="cs-sum"><span><b>500</b></span></div><div class="cs-shop"><div class="cs-cas"></div></div></main>');
   await page.evaluate(()=>window.PCP={});
   await page.addScriptTag({path:'chrome/push425.js'});
   const result=await page.evaluate(async()=>{
     const ok=(test,msg)=>{if(!test)throw Error(msg)};
     const pay=PCP.pushCash438;
     const sample={balls:20,paid:200,won:250,items:{'fire-stone':1}};
     let checks=0;
     for(const balls of [1,2,7,20,49,50,360,3300]){
       for(const extra of [-10,0,1,10,33,300]){
         for(const amount of [0,9,10,98,100,600,30000]){
           const paid=balls*10;
           const entry=pay(amount,amount,{balls,paid,won:paid+extra});
           for(const price of [1,24,48,100,240,360,600,30000]){
             const quote=entry.quote(price).replaceAll(',',''),gap=price-amount;
             if(gap<=0)ok(quote==='换后余 '+(-gap)+' 币','surplus '+quote);
             else if(extra<=0||amount<10)ok(quote==='还差 '+gap+' 币','unfunded '+quote);
             else{
               const n=Number(quote.match(/约投 (\d+) 枚/)?.[1]);
               ok(n*extra>=gap*balls&&(n-1)*extra<gap*balls,'round up '+quote);
             }
             checks++;
           }
         }
       }
     }
     for(const bad of [null,{},{balls:0,paid:0,won:150},{...sample,paid:198},{...sample,won:-1},{...sample,balls:1.5}]){
       const v=pay(500,500,bad);
       ok(!v.summary&&v.quote(600)==='还差 100 币','bad totals');
     }
     const screen=document.querySelector('main'),root=screen.querySelector('.cs-cas');
     let taps=0;
     for(const price of [24,500,600,640,900,0]){
       const row=document.createElement('div');
       row.className='sh-prize'+(price===640?' cs-locked':'');
       row.innerHTML='<div class="sh-name"><h4>目标</h4><small>Lv.5</small></div><button>'+price+'</button>';
       if(price>=500)row.innerHTML='<div class="sh-top">'+row.innerHTML+'</div>';
       const btn=row.querySelector('button');
       if(price!==900)btn.dataset.price=String(price);
       btn.disabled=price>500;btn.onclick=()=>taps++;
       root.append(row);
     }
     const h=PCP.pushShop438(screen);
     const visible=()=>[...screen.querySelectorAll('[data-cash438]')].map(e=>e.textContent);
     h.update(500,sample);
     ok(visible().join('|')==='换后余 476 币|换后余 0 币|还差 100 币 · 约投 40 枚','exact labels');
     ok(screen.querySelector('[data-net438]').textContent.includes('净赚 50'),'positive rate');
     ok(root.querySelectorAll('.sh-prize[data-has-cash438]').length===3&&root.querySelectorAll('.sh-top[data-has-cash438]').length===2,'mark both flat and nested prices');
     const obs=new MutationObserver(()=>{});
     obs.observe(screen,{childList:true,subtree:true,characterData:true,attributes:true});
     let formats=0;
     const format=Number.prototype.toLocaleString;
     Number.prototype.toLocaleString=function(...args){formats++;return format.apply(this,args)};
     try{for(let i=0;i<150;i++)h.update(500,{...sample})}
     finally{Number.prototype.toLocaleString=format}
     ok(!formats,'repeated prices should reuse previous quotes');
     ok(obs.takeRecords().length===0,'unchanged layout must not write');
     obs.disconnect();
     const holder=screen.querySelector('b');holder.textContent='475';
     h.update(500,sample);
     ok(!screen.querySelector('[data-net438]')&&visible().at(-1)==='还差 125 币','no stale rate');
     h.update(475,{...sample,won:80});
     ok(screen.querySelector('[data-net438]').textContent.includes('净花 120')&&visible().at(-1)==='还差 125 币','net cost');
     holder.textContent='1,200';h.update(1200,{...sample,won:200});
     ok(visible().at(-1)==='换后余 600 币'&&screen.querySelector('[data-net438]').textContent.includes('持平'),'break even');
     holder.textContent='?';h.update(500,sample);
     ok(!visible().length&&!screen.querySelector('[data-net438],[data-has-cash438]'),'unreadable balance');
     holder.textContent='500';h.update(500,sample);h.destroy();
     ok(!visible().length&&!screen.querySelector('[data-net438]')&&root.querySelectorAll('button').length===6&&taps===0,'no changes to native buttons');
     return checks;
   });
   assert.equal(result,2688);
   console.log('PASS shop438 / 2688 quotes, payout, insufficient credit, locked, unknown, refresh and 150 renders without extra writes or formatting');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,430));process.exitCode=1});
