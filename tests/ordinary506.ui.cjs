'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const shots=process.env.PCP_SHOTS;
const source=fs.readFileSync('chrome/app.js','utf8');
const app=source.replace('window.PCP_APP={setSnap,',`window.PCP_APP={fixture:(id,disabled=false)=>{
 const s=PCP.slim({trainer:{id,since:11},mons:[],team:[],dex:{25:{caught:1},1:{caught:1},7:{caught:1},10:{caught:1}},wildN:32000,
  adv:{chapter:0,unlocked:101,badges:{},capture:{on:!disabled,shiny:true,target:'new'},gifts:{},nodes:[{name:'Route 1',type:'wild'}]}});
 SNAP=s;SH=C.shinyCtx(s);TAB='wild';MAINHTML=null;huntByPeriod=true;huntOpen=true;guide105=false;wildEdit=null;
 paintMain(wildPanel(),false,0);
},view506:()=>({q:WQUEUE.items.map(x=>[x.at,x.formId,x.normal506]),rows:ordinary506?.rows.length,query:ordinary506?.query,owner:PCP.ugOwner(SNAP),open:!!ordinary506,only:WCATCH505}),setSnap,`);
async function run(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves&&PCP_APP.data().capture&&PCP_APP.data().wild);
  page.on('pageerror',e=>console.error(e.message));
  await page.evaluate(()=>PCP_APP.fixture(100));
  const state=()=>page.evaluate(()=>PCP_APP.view506());
  await page.locator('[data-ws-toggle=ws-filter]').click();
  const enabled=page.locator('#ws-filter [data-wcatch505=hit]');
  assert.equal(await enabled.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-catch505=escape]').count(),0);
  await page.locator('#ws-filter [data-wcatch505=all]').click();
  await page.waitForFunction(()=>!PCP_APP.view506().only);
  assert(await page.locator('[data-catch505]').count()>0);
  await enabled.click();
  const first=page.locator('[data-normal506=open]');
  await first.click();
  const button=page.locator('[data-normal506=book]:enabled').first();
  await button.waitFor();
  const target=await button.evaluate(x=>x.closest('[data-normal-id]').dataset.normalId);
  assert(target);
  const layout=await page.locator('#ordinary506').evaluate(x=>[x.scrollWidth,x.clientWidth,x.querySelector('[data-normal506=book]').getBoundingClientRect().right]);
  assert(layout[0]<=layout[1]+2&&layout[2]<=width,JSON.stringify(layout));
  await button.click();
  await page.waitForFunction(()=>PCP_APP.view506().q.length===1);
  const q=(await state()).q;assert.equal(q[0][1],+target);assert.equal(q[0][2],'new');
  await page.locator('[data-wq-del]').first().click();
  await page.waitForFunction(()=>!PCP_APP.view506().q.length);
  await page.locator('[data-normal506=add]').click();
  await page.locator('[data-normal506=add][aria-pressed=true]').waitFor();await button.waitFor();
  await page.fill('#query506','皮卡丘');await page.locator('#search506 button').click();
  await page.waitForFunction(()=>PCP_APP.view506().rows===1&&document.querySelectorAll('[data-normal-id]').length===1&&!!document.querySelector('[data-normal-id="25"]'));
  assert.equal(await page.locator('[data-normal-id]').count(),1);
  await button.click();
  await page.waitForFunction(()=>PCP_APP.view506().q[0]?.[2]==='add');
  await page.locator('[data-wq-del]').first().click();
  await page.waitForFunction(()=>!PCP_APP.view506().q.length);
  await page.evaluate(()=>PCP_APP.fixture(101,true));
  assert.equal((await state()).open,false);
  await first.click();
  await page.waitForFunction(()=>document.getElementById('ordinary506').textContent.includes('开启捕捉'));
  await first.click();
  assert.equal((await state()).open,false);assert.deepEqual(errors,[]);
  console.log(engine,width,'shiny filter, ordinary new/+1, search, queue, remove, owner, off, width OK');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[320,720],[390,844],[820,1180]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
