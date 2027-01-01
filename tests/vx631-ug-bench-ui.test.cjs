'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium,firefox}=require('playwright');
const file=name=>path.resolve(__dirname,'../chrome',name);
const species=require(file('data/species.json'));
const eg=structuredClone(require(file('data/endgame565.json')));
const themes=Object.keys(eg.ug);
const ids=Object.keys(eg.tastes).map(Number).filter(i=>i<1000&&species.sp[i]);
const starters=[[73831,1],[ids[0],0],[ids[0],1],...ids.slice(1,34).map((id,j)=>[id,j%2])];
const bench=[[70031,0],...ids.slice(34,48).map((id,j)=>[id,j%2])];
assert.equal(new Set([...starters,...bench].map(String)).size,51);
for(const tier of [eg,eg.allMega]){
  tier.ug={};tier.ugFloors={};tier.ugWaves={};tier.ugBench={};
  themes.forEach((b,j)=>{
    const team=tier.ug[b]=starters.slice(3*j,3*j+3);
    tier.ugFloors[b]=286.4-j;
    tier.ugBench[b]=bench;
    tier.ugWaves[b]=[{team,floor:286.4-j},{team:bench.slice(0,3),floor:250.6},{team:bench.slice(3,6),floor:222}];
  });
}
const snap={items:{},mons:[...starters,...bench].flatMap(([i,s],j)=>j%3===2?[]:
  [{i,s,u:String(j),l:j%3?60:100,r:5,taste:{up:{[eg.tastes[i][0]]:25}}}])};
const app=fs.readFileSync(file('app.js'),'utf8');
const section=app.slice(app.indexOf('function theoUgBody('),app.indexOf('// ---------- 给谁用',app.indexOf('function theoUgBody(')));
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().isNavigationRequest()
    ?r.fulfill({contentType:'text/html',body:'<!doctype html><main id="main"><div id="theory"></div><section class="card" id="hub"></section></main>'})
    :r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
  await page.goto('https://planner.test/');
  await page.addStyleTag({path:file('style.css')});
  for(const f of ['core','planner-store569','vx570-ui','endgame-view565'])await page.addScriptTag({path:file(f+'.js')});
  await page.evaluate(({D,SNAP})=>Object.assign(window,{D,SNAP}),{D:{species,endgame565:eg},SNAP:snap});
  // Exercise the real underground section, toggle listener and jump handler with simulated floor results.
  await page.addScriptTag({content:`(()=>{
    const pcpAppBus588={on:(t,...a)=>t.addEventListener(...a)},nm=i=>D.species.sp[i].n;
    const THEO_OPEN=new Set(),BIOME={},UG_ICON={},esc=String,C={ugBiomes:()=>Object.keys(D.endgame565.ug)};
    const theoUgPlan=()=>({zone:Object.fromEntries(C.ugBiomes().map(b=>[b,{ids:[3,6,9],floor:210}]))});
    const theoUgSteps=()=>({st:[]}),theoCards=()=>'',altList=()=>'';
    let JCTX;
    ${section}
    document.querySelector('#theory').innerHTML=theoUgSection();
    PCEndgameView565.openFromPlanner=()=>PCEndgameView565.render(document.querySelector('#hub'),SNAP,D,{todayCandy:'ghost',modeSummaries:{tower:{winsNeeded:4,nextTier:'S'}}});
  })()`});
  const overflow=async()=>assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll(
    '#hub,details,summary,button,.eg631-summary,[data-mon631],.eg631-wave-grid,.eg631-bench-grid,.eg565-team-grid')]
    .filter(n=>n.scrollWidth>n.clientWidth).map(n=>[n.className,n.scrollWidth-n.clientWidth])),[]);
  const theory=page.locator('#theory');
  assert.match(await theory.innerText(),/36 只不撞车主力/);
  await theory.locator('.theo-ug>summary').first().click();
  await theory.locator('[data-roster631]').waitFor();
  await theory.locator('.eg631-sub').evaluateAll(nodes=>nodes.forEach(n=>n.open=true));
  await theory.locator('[data-mon631]').nth(23).waitFor();
  await overflow();
  await theory.locator('[data-jump="ug631"]').click();
  await theory.evaluate(n=>n.remove());
  const hub=page.locator('#hub');
  for(const scope of ['open','allMega']){
    if(scope==='allMega')await hub.locator('[data-eg-scope610="allMega"]').click();
    const panel=hub.locator('.eg631-summary');
    assert.match(await panel.innerText(),/已毕业 12 \/ 36 只 · 待练 12 只 · 未拥有 12 只/);
    if(scope==='open')assert.equal(await hub.locator('[data-mon631]').count(),0);
    await panel.locator('summary').click();
    await panel.locator('[data-mon631]').nth(35).waitFor();
    assert.deepEqual(await panel.locator('[data-mon631]').evaluateAll(ns=>ns.map(n=>n.dataset.mon631)),starters.map(x=>x.join(':')));
    for(const status of ['done','todo','missing'])assert.equal(await panel.locator('[data-mon631] .eg631-'+status).count(),12);
    assert.equal(await panel.locator('.eg610-mega').count(),1);
    const cards=hub.locator('details:has(> .eg565-team-grid)');
    assert.equal(await cards.count(),12);
    await cards.evaluateAll(ns=>ns.forEach(n=>{n.open=true;for(const d of n.querySelectorAll('.eg631-sub'))d.open=true}));
    await hub.locator('.eg565-team-grid ~ details .eg631-bench-grid').nth(11).waitFor();
    assert.equal(await hub.locator('.eg565-team-grid > :visible').count(),36);
    const rows=await cards.evaluateAll(ns=>ns.map(n=>({
      title:n.querySelector('summary').innerText,
      waves:[...n.querySelectorAll('.eg631-wave-grid')].map(g=>g.childElementCount),
      bench:[...n.querySelectorAll('.eg631-bench-grid > div')].map(x=>x.dataset.mon631),
      badges:n.querySelectorAll('.eg610-mega').length,
      text:n.querySelector('.eg631-bench-grid').innerText,
      wave:n.querySelector('.eg631-sub').innerText
    })));
    rows.forEach((r,j)=>{
      assert(r.title.includes('约 '+(286.4-j).toFixed(1)+' 层 · 1/3 已毕业'));
      assert.deepEqual(r.waves,[3,3]);assert.deepEqual(r.bench,bench.map(x=>x.join(':')));
      assert(r.badges>=2);
      for(const token of ['普','✨','MEGA','✅','🟡','⬜','·'])assert(r.text.includes(token)&&r.wave.includes(token),token);
      assert.match(r.wave,/约 250\.6 层/);assert.match(r.wave,/约 222\.0 层/);
      assert.doesNotMatch(r.text,/undefined|待确认/);
    });
    for(const q of ['[data-endgame-today565]','.roi570','.roi570[data-endgame-today565] details[data-pri600]'])assert.equal(await hub.locator(q).count(),1);
    assert.equal(await page.locator('[data-global569="1"] .gs569-row').count(),0);
    await overflow();
    await panel.scrollIntoViewIfNeeded();
    assert((await page.screenshot()).length>1000);
    await panel.locator('summary').click();
  }
  await page.evaluate(()=>{
    const tier={...D.endgame565.allMega};
    delete tier.ugWaves;delete tier.ugBench;delete tier.ugFloors;
    tier.ug={...tier.ug,volcanic:tier.ug.flooded};
    PCEndgameView565.render(document.querySelector('#hub'),SNAP,{...D,endgame565:{...D.endgame565,allMega:tier}});
  });
  assert.equal(await hub.locator('.eg631-summary,.eg631-sub').count(),0);
  assert.equal(await hub.locator('.eg565-team-grid > *').count(),36);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS VX631B '+browser.browserType().name()+' '+width+'x'+height+' underground jump, both scopes, 36 starters, 24 backups, 180 substitutes, fallback, single ROI, zero overflow/errors');
}
(async()=>{
  for(const engine of [chromium,firefox]){
    const browser=await engine.launch();
    try{for(const [w,h] of [[320,844],[390,844],[820,1180],[1280,800]])await check(browser,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
