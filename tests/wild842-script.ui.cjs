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
      await p.addScriptTag({path:path.resolve('pcplanner.user.js')});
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
    assert.deepEqual(await queue(),[]);
    await row.locator('[data-book842="5034"]').click();
    await f.locator('.wq-row.active').first().waitFor();
    const items=await queue();
    assert.equal(items.length,1);assert.equal(items[0].formId,322);
    assert.equal(items[0].at,5034);assert(items[0].requireCatch505&&!items[0].candy561);
    await f.locator('[data-wq-del]').first().click();
    await f.locator('.wq-row.active').waitFor({state:'detached'});
    assert.deepEqual(await queue(),[]);
    assert.deepEqual(await Promise.all(p.frames().map(x=>x.evaluate(()=>gameWrites842))),[0,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS WILD842 userscript',engine,'offline worker, predecessor, forecast, book, cancel, zero game writes');
  }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
