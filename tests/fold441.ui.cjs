'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const shots=process.env.PCP_SHOTS;
const source=fs.readFileSync('chrome/app.js','utf8');
const app=source.replace('window.PCP_APP={setSnap,',`window.PCP_APP={fixture:(kind,tab)=>{
    const all=kind==='all',unknown=kind==='unknown',species=D.species,day=PCP.ugDate();
    const forms=Object.keys(species.sp).map(Number),base=forms.filter(id=>id<=721);
    const plates=['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
    const ids=all?forms:unknown?[1]:[...base,49301];
    const mons=ids.flatMap(id=>[false,true].map(shiny=>({id,level:100,rank:5,uid:id*2+Number(shiny),shiny})));
    const gifts=Object.fromEntries(PCP.firstEvents.slice(0,all?undefined:-1).map(r=>[r.key,true]));
    const inventory=Object.fromEntries(D.mega.stones.map(x=>[x.k,[1,0]]));
    const raw={trainer:{id:22,since:11},mons,team:[2,4,6,8,10,12],adv:{chapter:0,unlocked:101,badges:{},gifts},
      mega:{g:inventory,s:{...inventory}},under:{day,extra:0,sent:8,plates:Object.fromEntries(plates.slice(1,all?undefined:-1).map(t=>[t,true])),slots:[]}};
    const s=PCP.slim(raw);
    s.dexCaught=all?forms:base;
    s.dexShiny=all?forms:base.slice(0,-1).concat(PCP.rotomRoutes.slice(0,-1).map(r=>r.id));
    if(!all){s.mega.s[D.mega.stones[0].k]=[0,0];s.eggs=[{id:17201}];s.under.plateRemaining252=0}
    if(unknown){delete s.under;delete s.mega;delete s.wildGifts;s.dexCaught=[];s.dexShiny=[];s.eggs=[]}
    SNAP=s;SH=C.shinyCtx(s);TAB=tab;MAINHTML=null;MSEL=null;DEXF='normal';dexDone=false;
    paintMain(tab==='dex'?dex():mega(),false,0);
  },setSnap,`);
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
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const q=s=>page.locator(s),tap=s=>q(s)[width<1000?'tap':'click']();
  const show=async (kind,tab='dex')=>{
    await page.evaluate(([a,b])=>PCP_APP.fixture(a,b),[kind,tab]);
    await page.waitForFunction(()=>!!document.querySelector('#main .card, #main .done441'));
    if(tab==='dex'){
      await tap('[data-fold=dex-filter699]>summary');
      assert.equal(await q('.check-home').evaluate(e=>e.open),false);
      await tap('.check-home>summary');
    }
    assert.deepEqual(errors,[]);
  };
  async function check(name,selector){
    const el=q(selector);
    await el.scrollIntoViewIfNeeded();
    const measure=()=>el.evaluate(e=>[e.offsetHeight,e.offsetWidth,e.offsetLeft,e.offsetTop,e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth]);
    const before=await measure();
    await page.waitForTimeout(130);
    assert.deepEqual(await measure(),before,name+' changed on idle');
    assert(before[4]<=1&&before[5]<=1,name+' overflow '+before);
    if(shots)await page.screenshot({path:path.join(shots,'fold441-'+engine+'-'+width+'-'+name+'.png')});
  }
  const drawer='[data-fold="done441-dex"]',pending='[data-fold="collection86"]';
  await show('partial');
  assert(await q(pending+' [data-collection=shiny]').isVisible());
  assert.match(await q(pending+' [data-t=mega]').innerText(),/缺 1 组/);
  assert.match(await q(pending+' [data-t=ug]').innerText(),/缺 1 块/);
  assert.match(await q(pending+' [data-t=breed]').innerText(),/待孵化/);
  assert.match(await q('[data-fold=first441] summary').innerText(),/还差 1 项/);
  assert.equal(await q(drawer).evaluate(e=>e.open),false);
  assert.equal(await q(drawer+' [data-collection=normal]').isVisible(),false);
  await check('partial','.check-home');
  await tap(drawer+'>summary');
  assert(await q(drawer+' [data-collection=normal]').isVisible());
  await check('open',drawer);
  await tap(drawer+' [data-collection=normal]');
  await q('#dex-gaps [data-dex-done="1"].on').waitFor();
  await q('.dex-list .dex-row').first().waitFor();
  await tap('#dex-gaps [data-dex-done="0"]');
  await q('#dex-gaps [data-dex-done="0"].on').waitFor({state:'attached'});
  await show('all');
  assert.equal(await q(pending).count(),0);
  assert.equal(await q(drawer).evaluate(e=>e.open),false);
  assert.equal(await q('#rotom-times').evaluate(e=>e.open),false);
  await check('all','.check-home');
  await tap(drawer+'>summary');
  assert.match(await q(drawer+' [data-t=ug]').innerText(),/17 \/ 17/);
  assert.match(await q(drawer+' [data-t=mega]').innerText(),/已集齐/);
  await tap('[data-fold=collection-advanced]>summary');
  await q('[data-fold=done441-forms]').waitFor();
  await show('new');
  assert.match(await q(pending+' [data-t=mega]').innerText(),/缺 1 组/);
  assert.equal(await q('#rotom-times [data-rotom-id]').count(),1);
  await tap('[data-fold=collection-advanced]>summary');
  await q('[data-fold=form-dex]').waitFor();
  await show('unknown');
  assert.match(await q(pending+' [data-t=ug]').innerText(),/待同步/);
  assert.match(await q(pending+' [data-t=mega]').innerText(),/待同步/);
  assert.equal(await q(drawer).count(),0);
  await show('all','mega');
  const stones='[data-fold=done441-stones]';
  assert.equal(await q(stones).evaluate(e=>e.open),false);
  assert.equal(await q(stones+' [data-st]').count(),0,'completed collection should not build hidden cards');
  assert.equal(await q('.mq-card').isVisible(),false);
  await check('mega',stones);
  await tap(stones+'>summary');
  const cards=q(stones+' .mgrid>.stc[data-st]');
  await cards.nth(41).waitFor({timeout:3000});
  assert.equal(await cards.count(),42);
  assert.equal(new Set(await cards.evaluateAll(els=>els.map(e=>e.dataset.st))).size,42);
  assert(await q('.mq-card').isVisible());
  await cards.first()[width<1000?'tap':'click']();
  await q('.mdet').waitFor();
  assert.equal(await q('#main .mdet').count(),1);
  await show('partial','mega');
  assert.equal(await q('.mgrid>.stc:not(.full)').count(),1);
  assert(await q('.mq-card').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'read, expand, filter, incomplete, new, unknown, details, stable');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
