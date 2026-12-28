'use strict';
// Complete exported user script against an isolated, offline page. No live accounts.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const host='https://pokecatch-online.app/';
const version=require('../chrome/manifest.json').version;
async function test(engine){
 const b=await pw[engine].launch({headless:true});
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true});
  await ctx.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>Game</title><div id="app">游戏</div>'}):r.abort());
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(16000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(host);
  await p.addScriptTag({path:path.resolve(__dirname,'../pcplanner.user.js')});
  await p.waitForFunction(()=>window.PCPD&&document.querySelector('[data-pcp=btn]'));
  await p.evaluate(()=>{
    PCPD.swallow('team.receipt',new TypeError('PRIVATE_game_name'));
    PCPD.swallow('PRIVATE_token',new RangeError('PRIVATE'));
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(){throw new Error('denied')}}});
  });
  const health=p.locator('[data-pcp=health220]');
  await health.evaluate(n=>n.click());
  const dialog=p.locator('[data-pcp=health-dialog]');
  await dialog.getByRole('button',{name:/复制脱敏诊断码/}).click();
  const manual=dialog.locator('textarea');
  await manual.waitFor();
  const msg=await manual.inputValue();
  assert.match(msg,/team.receipt TypeError/);assert.doesNotMatch(msg,/PRIVATE/);
  assert(await manual.evaluate(n=>n.readOnly&&n.selectionEnd===n.value.length));
  await dialog.getByRole('button',{name:'关闭'}).click();
  await p.locator('[data-pcp=btn]').evaluate(n=>n.click());
  const frame=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await frame.waitForFunction(()=>window.PCP_APP?.data()?.species);
  await frame.evaluate(()=>{
    const app=document.querySelector('script[data-pcp-file="app.js"]');
    if(!app)throw Error('missing packed script label');
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copied669=text}}});
    dispatchEvent(new ErrorEvent('error',{filename:app.src,lineno:217,error:new RangeError('PRIVATE_player_X'),message:'PRIVATE_player_Z'}));
  });
  await frame.locator('#tools summary').click();
  await frame.locator('#copy-diag669').click();
  await frame.waitForFunction(()=>!!window.copied669);
  const code=await frame.evaluate(()=>copied669);
  assert(code.includes(version));assert.match(code,/ui\.app\.js:217 RangeError/);
  assert.match(code,/team\.receipt TypeError/);
  assert.doesNotMatch(code,/PRIVATE|blob:|gachamon|https?:|token/);
  const report=frame.locator('#diag669-status');
  assert.match(await report.innerText(),/已复制/);
  const [download]=await Promise.all([p.waitForEvent('download'),frame.locator('#export-diag569').click()]);
  const out=JSON.parse(require('node:fs').readFileSync(await download.path(),'utf8'));
  assert(out.game.some(row=>row.tag==='team.receipt'));
  assert(out.swallowed.some(row=>row.tag==='ui.app.js:217'));
  assert.doesNotMatch(JSON.stringify(out),/PRIVATE|blob:|gachamon|https?:|token/);
  const denied=await frame.evaluate(async()=>{
    const c=new MessageChannel();
    return new Promise(resolve=>{
      c.port1.onmessage=()=>resolve(false);
      parent.postMessage({pcp:'diagnose669',tk:'different'},'https://pokecatch-online.app',[c.port2]);
      setTimeout(()=>{c.port1.close();resolve(true)},140);
    });
  });
  assert(denied);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS PLAN669 packed',engine,'in-page game, blob name, manual HUD copy, JSON, wrong request ignored, no save');
 }finally{await b.close()}
}
(async()=>{for(const e of ['chromium','firefox'])await test(e)})().catch(e=>{console.error(e);process.exitCode=1});
