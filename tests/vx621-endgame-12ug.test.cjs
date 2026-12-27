'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium,firefox}=require('playwright');
const root=path.resolve(__dirname,'..');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403'])require('../chrome/'+f+'.js');
const {PCC:C,PCF:F,PCGraduate:G}=global;
const D={};
for(const n of ['species','bloc','moves','evo','whole403','endgame565','guides','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);
const zh={flooded:'水草电',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'矿道',
  lush:'繁茂',industrial:'工业',frozen:'冰封',ossuary:'骸骨',hideout:'巢穴',meteor:'陨石'};
const eg=D.endgame565;
assert.deepEqual(C.ugBiomes().sort(),Object.keys(zh).sort());
for(const all of [false,true]){
  const tier=all?eg.allMega:eg;
  const allowed=m=>G.open408(m,D.whole403,all);
  assert.deepEqual(Object.keys(tier.ug).sort(),Object.keys(zh).sort());
  for(const [b,rows] of Object.entries(tier.ug)){
    const team=rows.map(([i,s])=>({i,s,u:String(i)}));
    assert.equal(team.length,3);
    assert.equal(new Set(team.map(m=>m.i)).size,3);
    assert(team.filter(m=>C.isMegaForm(m.i)).length<=1);
    assert(F.legal(team)&&C.teamLegal(team,C.BOSSRULE.ug),b);
    for(const m of team){
      assert.equal(m.s,1);
      assert(allowed(m)&&!team.some(n=>C.megaPair(m.i,n.i)));
      const core=tier.cores.find(x=>x[0]===m.i&&x[1]===1);
      assert(core[6].includes(b));
      assert.deepEqual(core.slice(2,4),eg.tastes[m.i]);
    }
    const guide=D.guides.underground[b];
    if(guide){
      const first=guide.withLegend.find(({ids})=>{
        const t=ids.map(i=>({i,s:1}));
        return t.length===3&&t.every(allowed)&&F.legal(t);
      });
      assert.deepEqual(team.map(m=>m.i),first.ids);
    }
  }
}
console.log('PASS VX621A 24 legal shiny teams, original guides, both scopes and canonical tastes');
const start=performance.now();
execFileSync(process.execPath,['scripts/precompute-endgame565.cjs','--check'],{cwd:root,timeout:20000});
const elapsed=performance.now()-start;
console.log('PASS deterministic precompute --check '+Math.round(elapsed)+' ms (target <8000 ms)');

async function ui(launcher){
  const browser=await launcher.launch({headless:true});
  try{
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      await page.route('**/*',r=>r.request().isNavigationRequest()
        ?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="main"><section class="card" id="endgame565-card"></section></main>'})
        :r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
      await page.goto('https://planner.test/');
      await page.addStyleTag({path:path.join(root,'chrome/style.css')});
      for(const f of ['planner-store569','vx570-ui','endgame-view565']){
        await page.addScriptTag({path:path.join(root,'chrome',f+'.js')});
      }
      await page.evaluate(data=>{
        const snap={mons:[{i:250,u:'1',s:1,l:100,r:5,w:'box'}],items:{}};
        PCEndgameView565.render(document.querySelector('.card'),snap,data,{todayCandy:'ghost',modeSummaries:{tower:{winsNeeded:4,nextTier:'S'}}});
      },{species:D.species,whole403:D.whole403,endgame565:eg});
      const hub=page.locator('[data-endgame565]');
      await hub.getByRole('button',{name:/各玩法最强队/}).click();
      await hub.getByRole('button',{name:/地下通道 · 12生态/}).click();
      for(const scope of ['open','allMega']){
        if(scope==='allMega')await hub.locator('[data-eg-scope610="allMega"]').click();
        assert.equal(await hub.locator('[data-eg-scope610="'+scope+'"]').getAttribute('aria-pressed'),'true');
        assert.equal(await hub.locator('[data-endgame-today565]').count(),1);
        assert.equal(await hub.locator('.roi570').count(),1);
        assert.equal(await hub.locator('.roi570[data-endgame-today565] details[data-pri600]').count(),1);
        assert.equal(await page.locator('[data-global569="1"] .gs569-row').count(),0);
        const cards=hub.locator('details:has(> .eg565-team-grid)');
        const names=await cards.evaluateAll(nodes=>nodes.map(card=>{
          card.open=true;
          return card.querySelector('summary span').innerText;
        }));
        assert.deepEqual(names.sort(),Object.values(zh).map(n=>n+'通道').sort());
        assert.equal(await hub.locator('.eg565-team-grid > :visible').count(),36);
        const overflow=await hub.evaluate(box=>[document.documentElement,box,...box.querySelectorAll('button,details,summary,.eg565-team-grid,.eg565-team-grid > *')]
          .filter(x=>x.scrollWidth>x.clientWidth).map(x=>[x.tagName,x.className,x.scrollWidth-x.clientWidth]));
        assert.deepEqual(overflow,[]);
        assert((await page.screenshot({fullPage:true})).length>1000);
      }
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS '+launcher.name()+' '+width+'x'+height+' both scopes, 12 Chinese biomes, 36 members, single ROI, zero overflow/errors');
    }
  }finally{await browser.close()}
}
(async()=>{await ui(chromium);await ui(firefox)})().catch(e=>{console.error(e);process.exitCode=1});
