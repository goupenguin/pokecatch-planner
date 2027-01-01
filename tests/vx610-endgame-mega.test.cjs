'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {chromium,firefox}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
global.self=global;
for(const f of ['core','bloc','cf','graduation403','endgame-view565'])require('../chrome/'+f+'.js');
const {PCGraduate:G,PCEndgameView565:E}=global;
const D={};
for(const n of ['species','whole403','endgame565','obtainable'])D[n]=require('../chrome/data/'+n+'.json');
const {whole403:whole,endgame565:eg,obtainable:o}=D;
const raids=PCP.megaIds417;
const released=[73801,73821],announced=73831;
const regular=o.megas.filter(i=>!raids.includes(i));
assert.equal(regular.length,42);
assert.equal(raids.length,8);
for(const i of [...regular,...raids]){
  const available=regular.includes(i)||released.includes(i);
  assert.equal(o.ids.includes(i),available);
  assert.equal(o.megas.includes(i),available);
  assert.equal(o.excluded.some(x=>x.id===i),!available);
  for(const s of [0,1]){
    assert.equal(G.open408({i,s},whole),available||i===announced);
    assert(G.open408({i,s},whole,true));
  }
  assert.equal(eg.tastes[i].length,2);
}
for(const all of [false,true]){
  for(const i of [493,49301,49317,90125])assert(!G.open408({i,s:1},whole,all));
  for(const i of [493,49301,49317])assert(G.open408({i,s:1},whole,all,{client640:true}));
  for(const i of [90025,90225])assert(!G.open408({i,s:0},whole,all));
  const tier=all?eg.allMega:eg;
  const keys=new Set(tier.cores.map(([i,s])=>i+':'+s));
  assert.equal(keys.size,tier.cores.length);
  for(const [i,s,plus,minus] of tier.cores){
    assert(G.open408({i,s},whole,all,{client640:true}));
    assert.deepEqual([plus,minus],eg.tastes[i]);
  }
  for(const [mode,n,size] of [['candy',18,6],['bloc',16,10],['ug',12,3]]){
    assert.equal(Object.keys(tier[mode]).length,n);
    for(const team of Object.values(tier[mode])){
      assert.equal(team.length,size);
      assert((mode==='bloc'?PCB:PCF).legal(team.map(([i,s])=>({i,s}))),JSON.stringify(team));
      for(const [i,s] of team)assert(keys.has(i+':'+s));
    }
  }
  for(const i of all?[71501,71502,73831,73841,77191]:[73831])assert(keys.has(i+':1'));
}
console.log('PASS VX610A 42 + 8 Megas, 92 legal teams, shared canonical tastes');

const pairs=[[383,73831],[214,72141],[382,73821],[150,71501]];
const mon=(i,s=1,done=false)=>({i,s,u:i+':'+s,w:'box',l:100,r:5,
  taste:{up:done?{[eg.tastes[i][0]]:25}:{}}});
const snap={mons:pairs.map(([i])=>mon(i,1,true)),items:{heracronite:1,'red-orb':1,'blue-orb':1},
  mega:{g:{214:1,383:1},s:{214:1,383:1}}};
const owned=E.bestOwnedMap(snap);
const open=E.summarize(snap,D,null);
const full=E.summarize(snap,D,null,{scope:'allMega'});
assert.equal(open.eg,eg);
assert.equal(full.eg,eg.allMega);
assert.equal(E.summarize(snap,D,null,{scope:'open'}),open);
assert.equal(E.summarize(snap,D,null,{scope:'allMega'}),full);
assert.equal(E.summarize(snap,{...D,endgame565:{...eg,allMega:null}},null,{scope:'allMega'}).scope,'open');
for(const sum of [open,full]){
  assert.equal(sum.todo.length,0);
  assert.equal(sum.done.length+sum.missing.length,sum.items.length);
  for(const i of [73831,72141])assert.equal(sum.byKey.get(i+':1').status,'missing');
}
const both={...snap,mons:[...snap.mons,...pairs.map(([,i])=>mon(i)),mon(73831,0,true)]};
const mixed=E.summarize(both,D,null,{scope:'allMega'});
for(const [base,mega] of pairs){
  assert(owned.has(base+':1')&&!owned.has(mega+':1'));
  assert.equal(full.byKey.get(base+':1').status,'done');
  assert.equal(full.byKey.get(mega+':1').status,'missing');
  assert.equal(mixed.byKey.get(base+':1').status,'done');
  assert.equal(mixed.byKey.get(mega+':1').status,'todo');
  assert.equal(E.summarize({mons:[mon(mega,1,true)]},D,null,{scope:'allMega'}).byKey.get(base+':1').status,'missing');
}
assert.equal(mixed.todo.length,4);
assert.equal(mixed.done.length,4);
console.log('PASS VX610A base + stone, Mega, normal and shiny ownership and graduation stay separate');

async function ui(launcher){
  const browser=await launcher.launch({headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.route('**/*',r=>r.request().isNavigationRequest()
      ?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="main"><section class="card" id="endgame565-card"></section></main>'})
      :r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>'}));
    async function load(legacy=false){
      await page.goto('https://planner.test/');
      await page.addStyleTag({path:path.join(root,'chrome/style.css')});
      for(const f of ['core','planner-store569','vx570-ui','endgame-view565']){
        await page.addScriptTag({path:path.join(root,'chrome',f+'.js')});
      }
      await page.evaluate(({D,snap,legacy})=>{
        if(legacy)delete D.endgame565.allMega;
        const box=document.getElementById('endgame565-card');
        const api={todayCandy:'electric',modeSummaries:{tower:{winsNeeded:4,nextTier:'S'}}};
        PCEndgameView565.render(box,snap,D,api);
        PCEndgameView565.render(box,snap,D,api);
      },{D,snap:both,legacy});
    }
    const chip=scope=>page.locator('[data-eg-scope610="'+scope+'"]');
    const hub=page.locator('[data-endgame565]');
    async function check(scope){
      assert.equal(await chip(scope).getAttribute('aria-pressed'),'true');
      assert.equal(await hub.locator('.roi570').count(),1);
      assert.equal(await hub.locator('[data-endgame-today565]').count(),1);
      assert.equal(await hub.locator('.roi570[data-endgame-today565] details[data-pri600]').count(),1);
      const overflow=await hub.evaluate(box=>Math.max(document.documentElement.scrollWidth-innerWidth,
        ...[box,...box.querySelectorAll('button,[data-core-row565],.eg565-team-grid')].map(n=>n.scrollWidth-n.clientWidth)));
      assert(overflow<=0,launcher.name()+' '+scope+' overflow '+overflow);
      assert((await page.screenshot()).length>0);
    }
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      await load();
      await hub.locator('[data-fold631=progress699] > summary').click();
      assert.equal(await chip('open').innerText(),'已开放终极');
      assert.equal(await chip('allMega').innerText(),'含全传说 Mega');
      assert.equal(await chip('open').getAttribute('aria-pressed'),'true');
      await hub.getByRole('button',{name:/全部核心/}).click();
      for(const scope of ['open','allMega']){
        if(scope==='allMega')await chip(scope).click();
        await check(scope);
        const tier=scope==='open'?eg:eg.allMega;
        const rows=await hub.locator('[data-core-row565]').evaluateAll(nodes=>nodes.map(n=>[
          n.dataset.coreRow565,n.querySelector('.eg610-mega')?.textContent||''
        ]));
        assert.deepEqual(rows,tier.cores.map(([i,s])=>[i+':'+s,regular.includes(i)||raids.includes(i)?'MEGA':'']));
        await hub.getByRole('button',{name:/各玩法最强队/}).click();
        await check(scope);
        const electric=hub.locator('[data-proof846=electric]');
        await electric.scrollIntoViewIfNeeded();
        assert.equal(await hub.locator('[data-proof846]').count(),18);
        assert((await electric.innerText()).includes(tier.proof846.candy.electric.best[1].toFixed(2)+' 层'));
        assert.match(await electric.innerText(),/640 趟.*带 Mega.*无 Mega/s);
        assert.equal(await hub.locator('.eg565-team-grid .eg610-mega:visible').count(),1);
        if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,
          'team846-'+launcher.name()+'-'+scope+'-'+width+'.png')});
        const grass=hub.locator('[data-proof846=grass]');
        if(scope==='open')assert.match(await grass.textContent(),/无 Mega 平均 .*带 Mega 平均/);
        await hub.getByRole('button',{name:/宝可方块 · 16/}).click();
        assert.equal(await hub.locator('[data-proof846]').count(),16);
        assert.match(await hub.locator('[data-proof846]').first().textContent(),/1536 趟.* 块/);
        await hub.getByRole('button',{name:/糖果工厂 · 18/}).click();
        await hub.getByRole('button',{name:/全部核心/}).click();
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem('pcp-eg-scope610')),'allMega');
      await load(true);
      assert(await chip('allMega').isDisabled());
      await check('open');
      await load();
      await check('allMega');
      await hub.locator('[data-fold631=progress699] > summary').click();
      await chip('open').click();
      assert.equal(await page.evaluate(()=>localStorage.getItem('pcp-eg-scope610')),'open');
      assert.deepEqual(errors,[]);
      console.log('PASS VX610A',launcher.name(),width+'x'+height,'both scopes, badges, persistence, fallback, single ROI, zero overflow/errors');
    }
  }finally{await browser.close()}
}
(async()=>{
  for(const launcher of [chromium,firefox])await ui(launcher);
  // The final full check owns both scopes, all modes and the native polish.
  const pre=spawnSync(process.execPath,['scripts/precompute-endgame565.cjs','--check'],{cwd:root,windowsHide:true,encoding:'utf8'});
  if(pre.error)throw pre.error;
  assert.equal(pre.status,0,pre.stderr);
  console.log('PASS VX610A full precompute --check');
})().catch(e=>{console.error(e);process.exitCode=1});
