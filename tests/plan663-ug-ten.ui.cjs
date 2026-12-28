'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium,firefox}=require('playwright');
const file=name=>path.resolve(__dirname,'../chrome',name);
const D={};
for(const key of ['species','endgame565'])D[key]=require(file('data/'+key+'.json'));
const eg=D.endgame565,keys=Object.keys(eg.ug);
const mons=Object.values(eg.ug).flat().map(([i,s],j)=>({i,s,u:'mon'+j,w:'box',l:j===5?40:100,r:5,taste:{up:{[eg.tastes[i][0]]:25}}}));
const snap={mons:mons.slice(0,-2),items:{},seed:{since:112},under:{day:'2026-12-28',extra:3,sent:1,slots:[{bay:1,mons:['mon0']}],next:keys.slice(0,4),used:{mon9:true},regionBlocked:[]}};
const log=process.env.PCP_QA_663;
async function verify(browser,width,height){
  const page=await browser.newPage({viewport:{width,height}});
  const browserName=browser.browserType().name(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().isNavigationRequest()
    ?r.fulfill({contentType:'text/html',body:'<!doctype html><main id="main"><section class="card" id="hub"></section></main>'})
    :r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#72adbc"/></svg>'}));
  await page.goto('https://planner.test/');
  await page.addStyleTag({path:file('style.css')});
  for(const f of ['core','planner-store569','vx570-ui','endgame-view565'])await page.addScriptTag({path:file(f+'.js')});
  await page.evaluate(({D,snap})=>{
    window.D=D;window.snap=snap;
    PCP.ugDate=()=>window.testDay||'2026-12-28';
    window.draw=()=>PCEndgameView565.render(document.querySelector('#hub'),window.snap,window.D);
    PCEndgameView565.openFromPlanner=draw;
    window.before=JSON.stringify(snap);
    PCEndgameView565.openUg();
  },{D,snap});
  const box=page.locator('[data-ug663]');
  const loc=s=>box.locator(s),fold=key=>loc('details[data-fold631="'+key+'663"]>summary');
  const size=n=>loc('[data-pool663="'+n+'"]');
  const route=loc('[data-route663]'),total=loc('[data-total663]');
  async function capture(step){
    const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('[data-ug663],[data-ug663] *')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.className,n.scrollWidth-n.clientWidth]));
    assert.deepEqual(bad,[]);
    if(log){
      fs.mkdirSync(log,{recursive:true});
      await box.evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.screenshot({path:path.join(log,'ug-'+step+'-'+browserName+'-'+width+'.png')});
    }
  }
  assert.equal(await box.count(),1);
  assert.equal(await loc('[data-mon631],[data-pick663]').count(),0);
  assert.match(await loc('[data-counts663]').innerText(),/30\/30 只 · 待练 0 只 · 未拥有 0 只/);
  await fold('study').click();
  await loc('[data-group663]').nth(9).waitFor();
  await size(33).click();
  assert.match(await loc('[data-counts663]').innerText(),/32\/33 只 · 待练 1 只 · 未拥有 0 只/);
  assert.equal(await loc('[data-mon631]').count(),33);
  await size(36).click();
  assert.match(await loc('[data-counts663]').innerText(),/33\/36 只 · 待练 1 只 · 未拥有 2 只/);
  assert.equal(await loc('[data-mon631]').count(),36);
  await capture('pool');
  await fold('study').click();
  await size(30).click();
  await fold('route').click();
  await route.waitFor();
  assert.match(await route.innerText(),/今日.*3\/10.*水草电.*水晶.*幽暗/);
  await box.getByText('清空',{exact:true}).click();
  assert.equal(await loc('[data-pick663]').count(),0);
  const map=loc('[data-map663="flooded"]');
  for(let i=0;i<10;i++)await map.click();
  assert(await map.isDisabled());
  assert.match(await total.innerText(),/30 只 · 10 趟共约/);
  const ids=()=>loc('[data-pick663]').evaluateAll(ns=>ns.map(n=>n.dataset.pick663));
  const picked=await ids();
  assert.equal(picked.length,30);assert.equal(new Set(picked).size,30);
  assert.match(await box.innerText(),/地下未回/);assert.match(await box.innerText(),/今天已派/);
  assert.equal(await loc('[data-pick663] img').count(),30);
  await capture('trip');
  await box.getByText('撤回一趟',{exact:true}).click();
  assert(!await map.isDisabled());
  await loc('[data-map663="meteor"]').click();
  assert.match(await route.innerText(),/10\/10.*陨石/);
  await size(36).click();
  assert.equal(new Set(await ids()).size,30);
  assert.match(await total.innerText(),/36 只 · 10 趟共约/);
  assert(await page.evaluate(()=>JSON.stringify(snap)===before),'must not change the game snapshot');
  await page.evaluate(()=>{window.snap=structuredClone(snap);window.draw()});
  await route.waitFor();assert.match(await route.innerText(),/10\/10.*陨石/);
  await page.locator('[data-eg-scope610="allMega"]').click();
  await route.waitFor();assert.match(await route.innerText(),/10\/10.*陨石/);
  assert.equal(new Set(await ids()).size,30);
  await box.getByText('带入今日地图',{exact:true}).click();
  assert.match(await route.innerText(),/3\/10/);
  await map.click();
  await page.evaluate(()=>{window.snap={...snap,seed:{since:200},under:{...snap.under,sent:10}};window.draw()});
  await route.waitFor();assert.match(await route.innerText(),/0\/10/);
  assert(await box.getByText('带入今日地图',{exact:true}).isDisabled());
  assert.equal(await size(30).getAttribute('aria-pressed'),'true');
  await map.click();await page.evaluate(()=>{window.testDay='2026-12-29';window.draw()});
  await route.waitFor();assert.match(await route.innerText(),/0\/10/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',browserName,width,height,'30/33/36 pool, ten repeats, undo, today, scope, owner, day, no writes/overflow');
}
(async()=>{
  for(const engine of [chromium,firefox]){
    const browser=await engine.launch();
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800],[320,844]])await verify(browser,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
