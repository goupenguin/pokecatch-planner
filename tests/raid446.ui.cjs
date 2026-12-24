'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
function probe(){
  SNAP=PCP.slim({trainer:{id:446,since:11},mons:[],team:[],adv:{chapter:0,unlocked:101,badges:{},gifts:{}}});
  SH=C.shinyCtx(SNAP);C.setTiers(SNAP);
  const b={bid:384,size:1,rule:C.BOSSRULE.plain};
  THEO_IDS=[49317];THEOQ.clear();
  const t=theoBossPlan(b),node=document.createElement('div');
  node.innerHTML=theoBossSection(b);
  node.id='raid446';document.body.replaceChildren(node);
  for(const el of node.querySelectorAll('details'))el.open=true;
  return {ids:t?.ids,quick:t?.quick,text:node.textContent};
}
async function open(browser,app,errors){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai',hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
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
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  return page;
}
async function run(engine){
  const browser=await play[engine].launch({headless:true}),errors=[];
  try{
    const hook='window.PCP_APP={setSnap,';
    const app=fs.readFileSync('chrome/app.js','utf8').replace(hook,'window.PCP_APP={probe446:('+probe.toString()+'),setSnap,');
    const page=await open(browser,app,errors);
    for(const width of [390,820,1280]){
    await page.setViewportSize({width,height:width===390?844:width===820?1180:800});
    const r=await page.evaluate(()=>PCP_APP.probe446());
    assert.deepEqual(r.ids,[49317]);assert.equal(r.quick,1);
    assert.match(r.text,/阿尔宙斯/);assert.doesNotMatch(r.text,/NaN|undefined/);
    assert.deepEqual(errors,[]);
    const box=page.locator('#raid446');
    assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.PCP_SHOTS)await box.screenshot({path:process.env.PCP_SHOTS+'/raid-'+engine+width+'.png'});
    console.log('PASS',engine,width,r.ids);
    }
  }finally{await browser.close()}
}
(async()=>{for(const engine of (process.env.ENGINE407||'chromium,firefox').split(','))await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
