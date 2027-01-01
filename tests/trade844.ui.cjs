'use strict';
// Real planner controls, synthetic offline orders. The fixture rejects all game-save writes.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const before=process.env.MEASURE844==='1';
const start=Date.UTC(2026,11,30,4,15);
async function run(browser,width,height){
  const {page,load,fixture,errors}=await prepare699(browser,width,height);
  try{
    await load();await fixture('normal');
    const show=async kind=>page.evaluate(kind=>{
      const now=Date.now(),day=PCP.ugDate(now);
      const s=structuredClone(sample699);
      s._sig=kind;s._calcSig='trade-calc';s.savedAt435=s.readAt=now;
      // Same species and two different wants. Only the first gets a live NPC forecast.
      const first={id:25,want:4,paidFee:35,dem:3,day,at:now-60000,expires:now+179*60000};
      const second={id:25,want:7,paidFee:86,day,dem:3,tt:120,at:now-120*60000+2200,expires:now+60*60000+2200};
      const ordinary={id:25,want:1,paidFee:12,expires:now+4800};
      const live={...first,npc409:{state:'match',at:now+5500,expires:first.expires}};
      s.trade107={day,used:[0,0,0],wishes:[{id:47901,shiny:true},{id:7,shiny:false}],
        offers:[live,second],normalOffers:[ordinary],totalOffers:3};
      if(kind==='plain')Object.assign(s.trade107,{offers:[second],normalOffers:[],totalOffers:1});
      if(kind==='expire')Object.assign(s.trade107,{offers:[{...first,at:now-180*60000+2500,expires:now+2500}],normalOffers:[],totalOffers:1});
      if(kind==='legacy')s.trade107={day,wishes:[{id:7,shiny:true}],used:[],
        offers:[{id:7,want:25,day,dem:null,at:0,expires:0}]};
      if(kind==='other'){
        s.seed={id:'other',since:52};
        s.trade107={day,offers:[],wishes:[],used:[0,0,0],totalOffers:0};
      }
      window.order844=s;
      PCP_APP.setSnap(s,'manual');
    },kind);
    const to=async tab=>{
      await page.evaluate(to=>postMessage({pcp:'jump',to},location.origin),tab);
      await page.waitForFunction(t=>document.querySelector('main')?.dataset.page===t,tab);
    };
    // setFixedTime changes Date, while native setTimeout still uses wall time.
    // Let the scheduled edge run without fabricating a save or visibility event.
    let clock=0;
    const advance=async ms=>{
      await page.clock.setFixedTime(start+ms);
      await page.waitForTimeout(ms-clock+120);
      clock=ms;
    };
    await show('plain');await to('trade');
    const card=page.locator('.trade699'),row=card.locator('[data-trade-order]');
    await card.waitFor();
    const initial=await card.innerText();
    assert.match(initial,/待成交/);
    await advance(3500);
    const late=await card.innerText();
    console.log(engine,width,'late check',late.includes('核对成交记录'));
    if(!before){
      assert.match(late,/已满 2 小时，?请核对成交记录/);
      assert.equal(await row.first().getAttribute('data-trade-status'),'到点待核对');
      assert.equal(await row.first().locator('.trade-state590').innerText(),'到点待核对');
    }
    await show('mixed');await page.waitForFunction(()=>document.querySelector('.trade699')?.innerText.includes('35 ₽'));
    const rows=await row.allInnerTexts();
    console.log(engine,width,'orders',rows.length,'names',(await card.innerText()).split('皮卡丘').length-1);
    if(shots){fs.mkdirSync(shots,{recursive:true});await page.screenshot({path:path.join(shots,'trade-'+engine+'-'+width+'.png')})}
    const quiet=()=>page.evaluate(()=>{
      window.ref844=document.querySelector('.trade699 [data-fold="trade-protect699"] summary');
      window.work844={rows:0,advice:0};
      for(const [obj,name,k] of [[PCP,'tradeNotes221','rows'],[PCP_UI570,'tradeListingAdvisor','advice']]){
        const original=obj[name];obj[name]=function(...args){work844[k]++;return original.apply(this,args)};
      }
      for(let i=1;i<=20;i++){
        const s=structuredClone(order844);s._sig='battle-'+i;s.battles=i;s.money=i*10;
        PCP_APP.setSnap(s,'live572');
      }
      return {...work844};
    });
    if(before){console.log('20 quiet saves',await quiet());return}
    assert.equal(rows.length,3);
    assert.match(rows[0],/异色皮卡丘\s*→\s*小火龙.*预计.*还剩.*35 ₽/s);
    assert.match(rows[1],/异色皮卡丘\s*→\s*杰尼龟.*待成交.*86 ₽/s);
    assert.match(rows[2],/普通皮卡丘\s*→\s*妙蛙种子.*12 ₽/s);
    assert.doesNotMatch(rows[2],/承诺|异色|还剩/);
    for(const line of rows)assert.equal(line.split('皮卡丘').length-1,1);
    assert(await page.evaluate(()=>[...document.querySelectorAll('[data-trade-order]')].every(n=>{
      const box=n.getBoundingClientRect();return n.scrollWidth<=n.clientWidth+1&&box.x>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight;
    })));
    const button=card.locator('[data-fold="trade-protect699"] summary');
    await button.scrollIntoViewIfNeeded();
    const xy=await button.boundingBox();
    await page.mouse.move(xy.x+xy.width/2,xy.y+xy.height/2);await page.mouse.down();
    const counts=await quiet();
    console.log('20 quiet saves',counts);
    assert.deepEqual(counts,{rows:0,advice:0},'quiet saves should not rebuild order data');
    await advance(6500);
    assert.equal(await page.evaluate(()=>ref844===document.querySelector('.trade699 [data-fold="trade-protect699"] summary')),true);
    await page.mouse.up();
    assert(await button.evaluate(n=>n.parentElement.open),'lost click during refresh');
    assert.match(await row.nth(0).innerText(),/还剩 3 秒/);
    assert.match(await row.nth(1).innerText(),/核对成交记录/);
    const held=await button.boundingBox();
    await page.mouse.move(held.x+held.width/2,held.y+held.height/2);await page.mouse.down();
    await advance(9500);
    const atExpiry=await button.boundingBox();
    await page.mouse.up();
    assert(await page.evaluate(()=>ref844===document.querySelector('.trade699 [data-fold="trade-protect699"] summary')),'expiry replaced controls');
    assert.equal(await button.evaluate(n=>n.parentElement.open),false,'lost click at expiry');
    assert.deepEqual(atExpiry,held,'expiry moved controls under the pointer');
    assert.equal(await page.evaluate(()=>work844.advice),0,'expiry regenerated recommendations');
    await button.click();
    assert.match(await row.nth(0).innerText(),/等游戏结算/);
    assert.doesNotMatch(await row.nth(2).innerText(),/主动撤单/);
    assert.match(await row.nth(2).innerText(),/已到期.*实付 12 ₽.*等游戏结算/);
    assert(await button.evaluate(n=>n.parentElement.open));
    await show('expire');await advance(13000);
    const after=await card.innerText();
    assert.match(after,/到期/);assert.doesNotMatch(after,/主动撤单/);
    assert.match(after,/在途 1\/3/);assert.match(after,/暂占 1/);
    const settled=await page.evaluate(()=>({...work844}));await advance(15500);
    assert.deepEqual(await page.evaluate(()=>work844),settled,'idle orders still updating');
    await show('plain');
    await page.waitForFunction(()=>document.querySelector('.trade699')?.innerText.includes('待成交'));
    await to('home');
    const away=await page.evaluate(()=>({...work844}));
    await advance(18500);
    assert.deepEqual(await page.evaluate(()=>work844),away,'hidden orders still updating');
    await to('trade');
    assert.match(await card.innerText(),/已满 2 小时，?请核对成交记录/);
    await show('legacy');
    await page.waitForFunction(()=>document.querySelector('[data-trade-order]')?.innerText.includes('实付手续费未知'));
    assert.match(await card.innerText(),/已扣 待核/);
    assert.doesNotMatch(await card.innerText(),/档余 \d+ 次/);
    const wishes=page.locator('[data-fold="trade107"]');
    await wishes.locator('summary').click();
    assert.match(await wishes.innerText(),/额度待同步/);
    assert.match(await wishes.innerText(),/异色 1\/5\s*杰尼龟/);
    await show('other');await page.waitForFunction(()=>!document.querySelector('[data-trade-order]'));
    assert.doesNotMatch(await card.innerText(),/35 ₽|86 ₽|预计接单|撤单将损失/);
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'same species, statuses, held click, expiry, switch, quiet save calls',counts);
  }finally{await page.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
