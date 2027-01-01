'use strict';
// Load the distribution file without browser extensions or access to game data.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {roster,visit}=require('./planner879.bench.cjs');
const url='https://pokecatch-online.app/';
async function run(engine){
  const b=await pw[engine].launch({headless:true});
  try{
    const errors=[];
    const ctx=await b.newContext({viewport:{width:820,height:1180},hasTouch:true,timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
    await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh"><meta charset="utf-8"><body><div id="app">游戏</div></body></html>'}):r.abort());
    await ctx.addInitScript(()=>{
      const post=Worker.prototype.postMessage,set=Storage.prototype.setItem;
      window.out879={jobs:0,plans:0,fail:0,writes:0};
      Worker.prototype.postMessage=function(m,...args){
        if(m?.t==='megaGuide879'){
          out879.jobs++;
          this.addEventListener('message',e=>{
            if(e.data?.t!==m.t)return;
            if(e.data.plan?.bid===m.bid)out879.plans++;
            else out879.fail++;
          });
        }
        return post.call(this,m,...args);
      };
      Storage.prototype.setItem=function(k,v){
        if(k==='gachamon-save-v1'){out879.writes++;throw Error('game save write')}
        return set.call(this,k,v);
      };
    });
    const p=await ctx.newPage();p.setDefaultTimeout(20000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);
    await p.addScriptTag({path:path.resolve(process.env.PCP_SCRIPT879||'pcplanner.user.js')});
    await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
    const panel=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await panel.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await panel.evaluate(s=>PCP_APP.setSnap(s,'manual'),roster(480));
    await panel.waitForSelector('#main[data-page=home] .home105');
    await panel.evaluate(visit,'raids');await panel.evaluate(visit,'megashiny630');
    await panel.waitForSelector('.msg630-calc');
    const content=await panel.locator('.msg630-rate').textContent();
    const stat=async()=>{
      const counters=await Promise.all([p,panel].map(page=>page.evaluate(()=>window.out879||null)));
      return Object.fromEntries(['jobs','plans','fail','writes'].map(k=>[k,counters.reduce((n,c)=>n+(c?.[k]||0),0)]));
    };
    assert.deepEqual(await stat(),{jobs:1,plans:1,fail:0,writes:0});
    await panel.locator('[data-msg630="71501"]').tap();
    await panel.waitForSelector('.msg630-calc');
    assert.deepEqual(await stat(),{jobs:2,plans:2,fail:0,writes:0});
    await panel.locator('[data-msg630="73831"]').tap();
    assert.equal(await panel.locator('.msg630-rate').textContent(),content);
    await panel.locator('.msg630-calc').tap();
    await panel.waitForSelector('#bc584-root');
    assert.deepEqual(await stat(),{jobs:2,plans:2,fail:0,writes:0});
    assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'bundled userscript, two worker receipts, exact cached revisit, calculator and no game writes');
  }finally{await b.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
