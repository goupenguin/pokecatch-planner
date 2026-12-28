'use strict';
// Real packed user script. Only a synthetic in-memory planner snapshot is provided.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const host='https://pokecatch-online.app/';
async function run(engine){
  const browser=await play[engine].launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
    await ctx.route('**/*',r=>{
      if(r.request().url()===host)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>Game</title><div id="app">游戏</div>'});
      return r.abort();
    });
    const p=await ctx.newPage(),errors=[];
    p.setDefaultTimeout(14000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(host);
    await p.addScriptTag({path:path.resolve(__dirname,'../pcplanner.user.js')});
    await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
    const frame=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await frame.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await frame.evaluate(()=>{
      const mons=[248,473,461,464,471,131].map((i,j)=>({i,s:1,u:String(j+1),l:100,r:5,w:'box'}));
      PCP_APP.setSnap({v:1,readAt:Date.now(),seed:{id:2,since:1},mons,team:mons.map(m=>m.u),
        eventTeams:{'zone:150':mons.map(m=>m.u)},items:{},elite:{},story:{chapter:101,unlocked:101,badges:[]},
        dexShiny:[],dexCaught:[],under:{day:PCP.ugDate(),slots:[],next:[],shown:[]},mega:{g:{},s:{}}},'test667');
    });
    await frame.click('#tabs button[data-t="raids"]');
    await frame.click('.hub-nav567 button[data-t="bosscalc"]');
    await frame.selectOption('#bc584-boss','150');
    await frame.click('[data-bc584-act="sizes"]');
    await frame.waitForSelector('#bc667-host .bc667-results,#bc667-host .bc667-error',{timeout:25000});
    const result=await frame.locator('#bc667-host').innerText();
    assert.match(result,/带 4 只/);
    assert.match(result,/5\.2 秒/);
    assert.equal(await frame.locator('.bc667-line').count(),22);
    assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
    assert.deepEqual(errors,[]);
    console.log('PASS PLAN667 packed script',engine,'22 teams, fastest 4, 5.2 seconds, no game save');
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
