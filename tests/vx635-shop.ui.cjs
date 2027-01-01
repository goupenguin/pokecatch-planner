'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  const result=await page.evaluate(()=>{
    const shop=document.createElement('div');shop.id='screen-shop';shop.className='active';
    shop.style.cssText='background:#192132;color:white;margin:8px;padding:16px';
    const ids=['exp-candy-s','exp-candy-m','exp-candy-xl','exp-candy-big','exp-candy-future','fire-stone'];
    const log=[];
    shop.innerHTML=ids.map(k=>'<div class="sh-item sh-sell" data-id="'+k+'"><h4>'+k+'</h4><div class="sh-price">普通价格</div><div class="sh-buy"><input class="sh-qty" value="1"><button class="btn sell">出售</button></div></div>').join('')+
      '<div class="sh-item" data-id="exp-candy-s"><button class="buy">购买 S 糖</button></div>';
    document.body.prepend(shop);
    const locked=[];
    for(const row of shop.querySelectorAll('.sh-sell')){
      const b=row.querySelector('.sell'),qty=row.querySelector('.sh-qty');
      b.onclick=()=>log.push(row.dataset.id);
      qty.onkeydown=e=>{if(e.key==='Enter')b.click()};
      if(!b.getClientRects().length&&getComputedStyle(row,'::after').content.includes('留作喂糖'))locked.push(row.dataset.id);
      b.click();qty.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    }
    const buy=shop.querySelector('.buy');buy.onclick=()=>log.push('buy');buy.click();
    return {log,locked};
  });
  assert.deepEqual(result,{locked:['exp-candy-s','exp-candy-m','exp-candy-xl','exp-candy-big','exp-candy-future'],log:['fire-stone','fire-stone','buy']});
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'dist/vx635-'+(process.env.ENGINE407||'chromium')+'-'+width+'-shop.png'});
  console.log('PASS shop',width,'all XP candy protected, Enter blocked, other rows and purchases intact');
},{width,height,mini:width<1200}).catch(e=>{console.error(e);process.exitCode=1});
