'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {fixture690}=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
async function main(){
  const b=await pw[engine].launch({headless:true});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(12000);
    const host='https://pokecatch-online.app/';
    await p.clock.setFixedTime(Date.UTC(2026,11,28,2));
    await p.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
    await p.addInitScript(()=>{
      window.gameWrites842=0;
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='gachamon-save-v1'){gameWrites842++;throw Error('unexpected game save')}
        return write.call(this,k,v);
      };
    });
    async function launch(){
      await p.goto(host);
      await p.addScriptTag({path:path.resolve(process.env.PCP_USER842||'pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(el=>el.click());
      const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await f.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
      return f;
    }
    const f=await launch();
    await f.evaluate(fixture690,'new');
    await f.locator('[data-t=wild]:visible').first().click();
    await f.locator('.ws-lead').waitFor();
    const queue=()=>f.evaluate(async()=>(await browser.storage.local.get('pcpWildLockQueue')).pcpWildLockQueue?.items||[]);
    const row=f.locator('[data-result842="322"]');
    await f.fill('#wild-search','喷火驼');
    await row.waitFor();
    assert.match(await row.innerText(),/呆火驼 → 进化成 喷火驼.*预计北京时间 10:01:00.*还差 30 只/s);
    assert.doesNotMatch(await f.locator('#wildcard').innerText(),/没有能直接抓到的匹配目标|0 处匹配且预计可抓/);
    assert.deepEqual(await queue(),[]);
    await row.locator('[data-book842="5034"]').click();
    await f.locator('.wq-row.active').first().waitFor();
    const items=await queue();
    assert.equal(items.length,1);assert.equal(items[0].formId,322);
    assert.equal(items[0].at,5034);assert(items[0].requireCatch505&&!items[0].candy561);
    assert.equal(await f.locator('[data-wq-toast]').count(),0);
    await f.fill('#wild-search','大钳蟹');
    const next=f.locator('[data-result842="98"] [data-book842]');
    await next.waitFor();
    const pos=await next.evaluate(btn=>{
      const r=btn.getBoundingClientRect();
      return {top:r.top,bottom:r.bottom,height:innerHeight,hit:btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    });
    console.log('SECOND',engine,pos);
    assert(pos.top>=0&&pos.bottom<=pos.height&&pos.hit,'second reservation must fit the floating panel');
    assert.deepEqual(await queue(),items);
    await next.tap();
    const toast=f.locator('[data-wq-toast]');
    await toast.waitFor();
    assert.match(await toast.innerText(),/已预约 大钳蟹/);
    const booked=await queue();
    assert.equal(booked.length,2);assert.equal(booked[0].uid,items[0].uid);
    assert.equal(booked[1].formId,98);assert(booked[1].at>booked[0].at);
    await f.locator('[data-ws-toggle=ws-queue]').tap();
    await f.locator('#ws-queue [data-wq-at="'+booked[1].at+'"] [data-wq-del]').tap();
    await f.locator('[data-ws-toggle=ws-queue]').tap();
    assert.deepEqual((await queue()).map(t=>t.uid),[items[0].uid]);
    await f.locator('[data-wq-del]').first().click();
    await f.locator('.wq-row.active').waitFor({state:'detached'});
    assert.deepEqual(await queue(),[]);
    assert.deepEqual(await Promise.all(p.frames().map(x=>x.evaluate(()=>gameWrites842))),[0,0]);

    await f.locator('[data-normal506=open]').tap();
    const ordinary=f.locator('[data-normal506=book]:enabled').first();
    await ordinary.waitFor();
    const id=await ordinary.evaluate(el=>+el.closest('[data-normal-id]').dataset.normalId);
    const normal=f.locator('#query506');
    await normal.fill('不存在的名字');
    assert.equal(await ordinary.isVisible(),false,'do not offer a stale target');
    await normal.fill('＃'+id);
    const choice=f.locator('[data-normal-id="'+id+'"] [data-normal506=book]:enabled');
    await choice.waitFor();
    assert.deepEqual(await queue(),[]);
    const at=await choice.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return {bottom:r.bottom,height:innerHeight,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    });
    console.log('ORDINARY',engine,at);
    assert(at.hit&&at.bottom<=at.height);
    // A frame-local hit can still be intercepted by the host resize grip.
    const box=await choice.boundingBox();
    assert(box);
    const touch={x:Math.floor(box.x+box.width/2),y:Math.floor(box.y+box.height/2)};
    const cross=await p.evaluate(({x,y})=>{
      const frame=document.querySelector('iframe[data-pcp=panel]');
      const grip=document.querySelector('[data-pcp=grip-r]'),g=grip.getBoundingClientRect();
      const hit=(x,y)=>document.elementFromPoint(x,y);
      return {center:hit(x,y)===frame,corner:grip.contains(hit(g.right-10,g.bottom-10)),
        clear:hit(g.left+6,g.top+6)===frame,top:g.top};
    },touch);
    console.log('OUTER',engine,cross,'bottom',box.y+box.height);
    assert(cross.center&&cross.corner&&cross.clear&&box.y+box.height<=cross.top,'keep the button above the resize corner');
    await p.touchscreen.tap(touch.x,touch.y);
    await f.locator('.wq-row.active').first().waitFor();
    const normalQueue=await queue();
    assert.equal(normalQueue.length,1);assert.equal(normalQueue[0].normal506,'new');
    assert.equal(normalQueue[0].formId,id);
    await f.locator('[data-wq-del]').first().tap();
    await f.locator('.wq-row.active').waitFor({state:'detached'});
    assert.deepEqual(await queue(),[]);
    assert.equal(await p.evaluate(()=>scrollY),0);
    assert.deepEqual(await Promise.all(p.frames().map(x=>x.evaluate(()=>gameWrites842))),[0,0]);

    // The actual floating panel has less room than a 390 × 844 planner tab.
    await p.clock.setFixedTime(Date.UTC(2026,11,31,15,30));
    const panel=await launch();
    await panel.evaluate(fixture690,'new');
    await panel.locator('[data-t=wild]:visible').first().tap();
    await panel.locator('.ws-lead').waitFor();
    await panel.locator('[data-ws-toggle=ws-filter]').tap();
    await panel.locator('[data-hour312="1"]').tap();
    const all=panel.locator('[data-diff312=all]');
    await all.waitFor();
    const geometry=()=>panel.evaluate(()=>{
      const first=document.querySelector('.wild-grid .wild-row summary').getBoundingClientRect();
      const hit=s=>{
        const el=document.querySelector(s),r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      };
      return {visible:first.top>=0&&first.bottom<=innerHeight+1,search:hit('#wild-search'),hour:hit('[data-hour312="1"]'),y:scrollY};
    });
    const check=async()=>{
      const pos=await geometry();
      assert.ok(pos.visible&&pos.search&&pos.hour,JSON.stringify(pos));
      return pos.y;
    };
    const y=await check();
    const search=panel.locator('#wild-search');
    await search.fill('未知图腾');
    assert.equal(await all.innerText(),'全部 2 种');
    assert.equal(await check(),y,'keep typing in place');
    await search.fill('');
    for(const tab of ['add','lost','all']){
      await panel.locator('[data-diff312='+tab+']').tap();
      await check();
    }
    assert.equal(await p.evaluate(()=>scrollY),0,'the game behind the planner must stay in place');
    assert.equal(await panel.evaluate(async()=>(await browser.storage.local.get('pcpWildLockQueue')).pcpWildLockQueue?.items?.length||0),0);
    assert.deepEqual(await Promise.all(p.frames().map(x=>x.evaluate(()=>gameWrites842))),[0,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS WILD842 userscript',engine,'offline worker, predecessor, forecast, book, cancel, short preview, zero game writes');
  }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
