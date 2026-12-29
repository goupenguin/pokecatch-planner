'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const app=fs.readFileSync('chrome/app.js','utf8').replace('window.PCP_APP={setSnap,',`
window.PCP_APP={sample(id,legacy){
  const mons=Array.from({length:6},(_,i)=>({id:i+1,uid:String(i+1),level:99,rank:i?i-1:5,where:'box'}));
  const raw={trainer:{id,since:1},mons,team:mons.map(m=>m.uid),updatedAt:Date.now(),
    items:{'rare-candy':99},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
    adv:{chapter:5,unlocked:101,badges:['Maître','Maître Hoenn','Maître Kalos']}};
  SNAP=PCP.slim(raw,{});SH=C.shinyCtx(SNAP);
  if(legacy)localStorage.setItem('pcp7-'+owner7(),JSON.stringify({reserve:10,candyMode441:'red',line:false,rotate:false}));
  if(lastReserveOwner429!==owner7())shareReserve429();
  TAB='lv';trainingView='scores';MAINHTML=null;render();
  return owner7();
},details(){
  const plan=currentCandy();
  return {lines:plan.lines,ids:plan.rows.map(row=>String(row.uid)),pref:config7(),mode:plan.mode,reserve:plan.reserve};
},setSnap,`);
async function run(browser,width,height){
  const origin=await require("./static454.cjs")();
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,timezoneId:'America/Los_Angeles'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!==origin||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    Date.now=()=>Date.parse('2026-12-23T22:00Z');
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto(origin+'/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const card=page.locator('.candy-plan'),select=card.locator('select[data-pref7=candyMode441]');
  const sample=async (id,legacy=false)=>{
    const owner=await page.evaluate(args=>PCP_APP.sample(...args),[id,legacy]);
    await page.locator('[data-training=scores][aria-pressed=true]').waitFor();
    await page.evaluate(()=>{
      if(!window.__feedCount){
        window.__feedCount={calls:0};
        const original=PCP_CACHE.schedule;
        PCP_CACHE.schedule=function(...args){window.__feedCount.calls++;return original.apply(this,args)};
      }
      window.__feedCount.calls=0;
    });
    await page.locator('[data-training=resources]').click();
    await card.locator('.candy-tiers').waitFor();
    return owner;
  };
  async function check(owner,reserve,shot=false){
    const levels=[98,91,85,79,73,67];
    assert.equal(await card.getAttribute('data-line'),'yellow');
    assert.equal(await select.count(),0);
    assert.equal(await card.locator('[data-candy-comparison],[data-fold=candy-compare]').count(),0);
    const data=await page.evaluate(()=>PCP_APP.details());
    assert.equal(data.mode,'yellow');assert.deepEqual(data.lines,levels);
    assert.equal(data.reserve,reserve);
    if(reserve)assert.deepEqual(data.pref,{reserve:10,candyMode441:'red',line:false,rotate:false});
    assert.equal(await page.evaluate(()=>window.__feedCount.calls),0,'feed must not schedule underground searches');
    assert.deepEqual(data.ids.sort(),['2','3','4','5','6']);
    assert.deepEqual(await card.locator('.candy-tiers b').allTextContents(),levels.map(n=>n+' 级'));
    assert.equal(await card.locator('.candy-tiers b').first().evaluate(el=>getComputedStyle(el).color),'rgb(255, 210, 91)');
    assert.doesNotMatch(await card.innerText(),/红线|绿线|智能糖线|不喂/);
    assert.match(await card.innerText(),/黄线/);
    assert.equal(await page.evaluate(async o=>(await browser.storage.local.get())['pcpCandyMode441-'+o],owner),'yellow');
    assert.equal(await page.evaluate(async o=>(await browser.storage.local.get())['pcpReserve429-'+o],owner),reserve);
    await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const geometry=()=>card.evaluate(el=>[el.offsetHeight,el.offsetWidth,document.documentElement.scrollWidth-innerWidth,
      ...[el,...el.querySelectorAll('select,.candy-tiers,.candy-tiers span')].map(x=>x.scrollWidth-x.clientWidth)]);
    const before=await geometry();
    assert(before.slice(2).every(n=>n<=1),JSON.stringify(before));
    await page.waitForTimeout(120);
    assert.deepEqual(await geometry(),before);
    if(shot&&process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'line-'+engine+'-'+width+'-yellow.png')});
  }
  const owner=await sample(10,true);assert(owner);
  await check(owner,10,true);
  const next=await sample(11);assert.notEqual(next,owner);await check(next,0);
  assert.equal(await sample(10),owner);await check(owner,10);
  await page.locator('[data-training=advanced]').click();
  await page.locator('[data-training=plan]').click();
  await page.waitForFunction(()=>window.__feedCount.calls>0);
  await page.locator('[data-training=plan][aria-pressed=true]').waitFor();
  assert.equal(await select.count(),0);
  assert.equal(await card.count(),0,'VX581: plan view omits duplicate candy-plan card (unified in resources)');
  await page.locator('[data-training=resources]').click();
  assert.equal(await card.getAttribute('data-line'),'yellow');
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'yellow only, tiers, party, legacy preference, reserve, owner isolation, layout');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
