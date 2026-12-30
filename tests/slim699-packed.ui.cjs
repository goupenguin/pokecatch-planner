'use strict';
// Run the same clicks inside an unpacked extension or the actual exported script.
// PCP_BUNDLE699 is either the unpacked directory or a built .user.js file.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {prepare699,snapshot699}=require('./slim699.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const bundle=path.resolve(process.env.PCP_BUNDLE699||'pcplanner.user.js');
const script=bundle.endsWith('.user.js'),version=require('../chrome/manifest.json').version;
async function scriptPanel(browser,width,height){
  const host='https://pokecatch-online.app/';
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(16000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(Date.UTC(2026,11,30,4,15));
  await page.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app">游戏</div>'}):r.abort());
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem;window.saveWrites=0;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1')throw new Error('attempted save write '+(++saveWrites));
      return original.call(this,k,v);
    };
  });
  await page.goto(host);await page.addScriptTag({path:bundle});
  await page.locator('[data-pcp=btn]').evaluate(b=>b.click());
  const frame=await (await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await frame.waitForFunction(()=>window.PCP_APP?.data()?.capture&&PCP_APP.data().endgame565);
  return {page,errors,load:()=>frame,fixture:s=>frame.evaluate(snapshot699,s)};
}
async function run(browser,width,height){
  const {page,errors,load,fixture}=await (script?scriptPanel(browser,width,height):prepare699(browser,width,height,bundle,true));
  try{
    const p=await load(),loc=s=>p.locator(s).first();
    await fixture('normal');await loc('.route106').waitFor();
    assert.ok((await loc('#ver').innerText()).includes(version));
    const tap=async s=>{await loc(s)[width<1000?'tap':'click']();await page.waitForTimeout(160)};
    const check=async tab=>{
      assert.equal(await loc('main').getAttribute('data-page'),tab);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.doesNotMatch(await loc('main').innerText(),/这一页算的时候出错了/);
      if(shots){
        fs.mkdirSync(shots,{recursive:true});
        await page.screenshot({path:path.join(shots,[engine,script?'user':'ext',width,tab].join('-')+'.png')});
      }
    };
    await check('home');
    await tap('[data-queue641]');await loc('[data-endgame-today565]').waitFor();
    await check('lv');assert.equal(await p.locator('[data-slot641]').count(),2);
    await tap('#tabs [data-t=dex]');await loc('#dex-find').waitFor();await check('dex');
    await loc('#dex-find').fill('#244');await loc('[data-action302="story:roam-244"]').waitFor();
    await tap('#tabs [data-t=mega]');await loc('.focus699 [data-st]').waitFor();await check('mega');
    await tap('[data-fold="stone-grid699"]>summary');await loc('.mgrid>.stc').waitFor();
    assert.equal(await p.locator('.mgrid>.stc').count(),42);
    await tap('#tabs [data-t=trade]');await loc('.tr-target699').waitFor();await check('trade');
    assert.equal(await p.locator('.tr-target699').count(),3);
    await tap('#tabs [data-t=home]');await tap('#tabs [data-t=raids]');
    await loc('.boss-focus699').waitFor();await check('raids');
    await tap('.hub-nav567 [data-t=bosses]');await loc('[data-fold="boss-grid699"]').waitFor();await check('bosses');
    await tap('[data-fold="boss-grid699"]>summary');await tap('.bmini[data-bo="145"]');await loc('#bdetail').waitFor();
    assert.equal(await p.locator('#bdetail').count(),1);
    for(const f of new Set([page,p])){
      assert.equal(await f.evaluate(()=>window.saveWrites),0);
      assert.equal(await f.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',version,engine,script?'userscript':'extension',width,'today, queue, dex, stones, trade, raids and bosses');
  }catch(e){
    console.error('panel state',await (await load()).evaluate(()=>[document.querySelector('main')?.dataset.page,document.body.innerText.slice(0,230)]));
    throw e;
  }finally{await page.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
