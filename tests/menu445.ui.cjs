'use strict';
// A private in-memory page. No game requests, files or stored saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),shots=process.env.PCP_SHOTS;
const src=fs.readFileSync('chrome/app.js','utf8');
const hook='window.PCP_APP={setSnap,';
assert(src.includes(hook));
const app=src.replace(hook,'window.PCP_APP={fixture445:'+fixture445.toString()+',setSnap,');
function fixture445(kind,same){
  const forms=Object.keys(D.species.sp).map(Number);
  const ms=forms.flatMap(id=>[false,true].flatMap(shiny=>
    id===90225&&shiny||kind==='fairy'&&id===49317||kind==='raid'&&id===71501?[]:
    [{id,uid:id*2+Number(shiny),level:100,rank:5,shiny}]));
  const doors={regirock:true,regice:true,registeel:true,regigigas:true,landorus:true,keldeo:true};
  const stock=Object.fromEntries(D.mega.stones.map(s=>[s.k,1]));
  const gifts=Object.fromEntries(PCP.firstEvents.map(r=>[r.key,true]));
  SNAP=PCP.slim({adv:{chapter:1,unlocked:101,badges:{},gifts},trainer:{id:1,since:10},mons:ms,
    zoneDoors:kind==='unknown'?undefined:kind==='none'?{}:kind==='one'?{...doors,regice:false}:doors,
    mega:{g:stock,s:{...stock}},under:{day:PCP.ugDate(),plates:{fairy:true}}});
  SNAP.dexCaught=forms;SNAP.dexShiny=forms.filter(id=>id!==90225);
  SH=C.shinyCtx(SNAP);TAB='dex';DEXF='normal';dexDone=false;
  if(!same)MAINHTML=null;
  const html=dex();
  if(html!==MAINHTML)paintMain(html,!!same,0);
}
async function run(browser,engine,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'test',getURL:p=>location.origin+'/'+p,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const q=s=>page.locator(s),tap=s=>q(s)[width<1000?'tap':'click']();
  const show=async(kind,same=false)=>{
    await page.evaluate(([k,s])=>PCP_APP.fixture445(k,s),[kind,same]);
    if(!await q('[data-fold=dex-filter699]').evaluate(e=>e.open))await tap('[data-fold=dex-filter699]>summary');
    if(!await q('.check-home').evaluate(e=>e.open))await tap('.check-home>summary');
  };
  async function check(name,selector){
    const node=q(selector);
    await node.scrollIntoViewIfNeeded();
    const measure=()=>node.evaluate(e=>[e.offsetHeight,e.offsetWidth,e.offsetLeft,e.offsetTop,e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth]);
    const before=await measure();await page.waitForTimeout(130);
    assert.deepEqual(await measure(),before,name+' moved during idle');
    assert(before[4]<=1&&before[5]<=1,name+' overflow '+before);
    if(shots)await page.screenshot({path:path.join(shots,'menu445-'+engine+'-'+width+'-'+name+'.png')});
  }
  const doors='[data-fold=doors445]',done='[data-fold=done441-dex]',advanced='[data-fold=collection-advanced]';
  await show('none');
  assert.match(await q(doors+' summary').innerText(),/还差 6 项/);
  await tap(doors+'>summary');
  assert.equal(await q(doors+' [data-door]').count(),6);
  assert.match(await q('[data-door="378"]').innerText(),/等待/);
  assert.match(await q('[data-door="647"]').innerText(),/毕力吉翁/);
  await check('doors',doors);
  await show('all',true);
  assert.equal(await q(doors).count(),0);
  assert.equal(await q(done).evaluate(e=>e.open),false);
  await tap(done+'>summary');assert.match(await q(done).innerText(),/石门解谜 · 6/);
  await check('solved',done);
  await show('one',true);
  await tap(doors+'>summary');
  assert.equal(await q(doors+' [data-door]').count(),1);
  assert.match(await q(doors).innerText(),/等待/);
  assert.match(await q(done).innerText(),/石门解谜 · 5/);
  await show('unknown',true);
  assert.match(await q('.check-home').innerText(),/石门解谜 · 待同步/);
  assert.doesNotMatch(await q(done).innerText(),/石门解谜/);
  await show('all');
  await tap(advanced+'>summary');
  const complete='[data-fold=done441-forms]';
  await q(complete).waitFor();
  assert.equal(await q(complete).evaluate(e=>e.open),false);
  await tap(complete+'>summary');
  assert.match(await q(complete).innerText(),/插画家皮卡丘 · 仅普通色 · 已持有/);
  await check('forms',complete);
  await show('fairy',true);
  assert.equal(await q('[data-form-how="49317"]').count(),1,'same national count must reveal missing Fairy form');
  await show('all',true);
  assert.equal(await q(complete).count(),1);
  await tap(advanced+'>summary');
  await show('raid',true);
  await tap(advanced+'>summary');
  await q('[data-fold=form-dex]').waitFor();
  assert.equal(await q('[data-form-how="71501"]').count(),1,'reopening after a snapshot update must refresh the list');
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'doors, solved, unknown, missing form with unchanged totals, reopen');
  await page.close();
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,engine,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
