'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const app=fs.readFileSync('chrome/app.js','utf8').replace('window.PCP_APP={setSnap,',`
window.PCP_APP={sample(id){
  const mons=Array.from({length:6},(_,i)=>({id:i+1,uid:String(i+1),level:99,rank:i?i-1:5,where:'box'}));
  const raw={trainer:{id,since:1},mons,team:mons.map(m=>m.uid),updatedAt:Date.now(),
    items:{'rare-candy':99},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
    adv:{chapter:5,unlocked:101,badges:['Maître','Maître Hoenn','Maître Kalos']}};
  SNAP=PCP.slim(raw,{});SH=C.shinyCtx(SNAP);TAB='lv';trainingView='scores';MAINHTML=null;render();
  return owner7();
},details(){
  const plan=currentCandy();
  return {lines:plan.lines,ids:plan.rows.map(row=>String(row.uid)),pref:config7().candyMode441};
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
  const sample=async id=>{
    const owner=await page.evaluate(id=>PCP_APP.sample(id),id);
    await page.locator('[data-training=scores][aria-pressed=true]').waitFor();
    await page.evaluate(()=>{
      if(!window.__feedCount){
        window.__feedCount={calls:0};
        const original=PCP_CACHE.schedule;
        PCP_CACHE.schedule=function(...args){window.__feedCount.calls++;return original.apply(this,args)};
      }
      window.__feedCount.calls=0;
    });
    await page.locator('[data-training=feed]').click();
    await select.waitFor();
    return owner;
  };
  async function check(mode,shot=false){
    const yellow=mode==='yellow',levels=yellow?[98,91,85,79,73,67]:[null,null,96,89,83,77];
    await page.waitForFunction(mode=>document.querySelector('.candy-plan select[data-pref7=candyMode441]')?.value===mode&&
      document.querySelector('.candy-tiers')?.textContent.includes(mode==='red'?'96':'85'),mode);
    assert.deepEqual(await select.locator('option').evaluateAll(os=>os.map(o=>o.value).sort()),['red','yellow']);
    const data=await page.evaluate(()=>PCP_APP.details());
    assert.deepEqual(data.lines,levels);
    assert.equal(await page.evaluate(()=>window.__feedCount.calls),0,'feed must not schedule underground searches');
    assert.deepEqual(data.ids.sort(),yellow?['2','3','4','5','6']:['4','5','6']);
    const tiers=await card.locator('.candy-tiers b').allTextContents();
    assert.deepEqual(tiers,levels.map(n=>n==null?'不喂':n+' 级'));
    assert.doesNotMatch(await card.innerText(),/绿线|智能糖线/);
    if(!yellow)assert.doesNotMatch(await page.locator('.tlv').innerText(),/喂糖 · 全队已达到/);
    await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const geometry=()=>card.evaluate(el=>[el.offsetHeight,el.offsetWidth,document.documentElement.scrollWidth-innerWidth,
      ...[el,...el.querySelectorAll('select,.candy-tiers,.candy-tiers span')].map(x=>x.scrollWidth-x.clientWidth)]);
    const before=await geometry();
    assert(before.slice(2).every(n=>n<=1),JSON.stringify(before));
    await page.waitForTimeout(120);
    assert.deepEqual(await geometry(),before);
    if(shot&&process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'line-'+engine+'-'+width+'-'+mode+'.png')});
  }
  const owner=await sample(10);assert(owner);
  await check('red',true);
  await select.selectOption('yellow');await check('yellow',true);
  assert.equal((await page.evaluate(()=>PCP_APP.details())).pref,'yellow');
  assert.equal(await page.evaluate(async o=>(await browser.storage.local.get())['pcpCandyMode441-'+o],owner),'yellow');
  assert.notEqual(await sample(11),owner);await check('red');
  await sample(10);await check('yellow');
  await select.selectOption('red');await check('red');
  assert.equal((await page.evaluate(()=>PCP_APP.details())).pref,'red');
  assert.equal(await page.evaluate(async o=>(await browser.storage.local.get())['pcpCandyMode441-'+o],owner),'red');
  await page.locator('[data-training=plan]').click();
  await page.waitForFunction(()=>window.__feedCount.calls>0);
  await page.locator('[data-training=plan][aria-pressed=true]').waitFor();
  assert.equal(await select.inputValue(),'red');
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'red/yellow, tiers, party, owner isolation, memory, layout');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
