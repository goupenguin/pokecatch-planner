'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const shots=process.env.PCP_SHOTS;
const source=fs.readFileSync('chrome/app.js','utf8');
const app=source.replace('function ugBuild302(s,pool,day){','function ugBuild302(s,pool,day){ window.calls507=(window.calls507||0)+1;').replace('window.PCP_APP={setSnap,',`window.PCP_APP={fixture:(kind,tab)=>{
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
    paintMain(ugList301()+'<section class="card"><h3>本轮计划</h3><b id="count503">收益 0</b></section>',false,0);
  },tick503:(step,changed,account)=>{
    SNAP={...SNAP,battles:step,wildN:step,readAt:Date.now()};
    if(account)SNAP={...SNAP,seed:{id:31,since:11}};
    if(changed)SNAP={...SNAP,under:{...SNAP.under,geodes:[step,0,0,step,step+1]}};
    paintMain(ugList301()+'<section class="card"><h3>本轮计划</h3><b id="count503">收益 '+step+'</b></section>',true,0);
  },other503:(tab,i)=>{
    const old=TAB;TAB=tab;
    paintMain('<details class="card" data-fold="probe503"><summary>稳定</summary><img alt="icon" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="><p>不变</p></details><p>计数 '+i+'</p>',old===tab,0);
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
  await page.waitForFunction(()=>PCP_APP.data()?.ugUlt);
  await page.evaluate(()=>PCP_APP.fixture('all','ug'));
  const sel='[data-fold="ug-pool301"]';
  await page.locator(sel+'>summary').click();
  await page.waitForFunction(()=>document.querySelector('[data-ug302] details'));
  const proof=await page.evaluate(sel=>{
    const node=document.querySelector(sel),body=node.querySelector('[data-ug302]'),img=body.querySelector('img');
    const folds=[...body.querySelectorAll('details')];folds[0].open=false;folds[1].open=true;
    const count=body.childElementCount;
    let lost=0,empty=0;
    const at=performance.now(),before=window.calls507;
    for(let i=1;i<=12;i++){
      PCP_APP.tick503(i,false,false);
      if(document.querySelector(sel)!==node||!img.isConnected)lost++;
      if(!document.querySelector('[data-ug302]')?.childElementCount)empty++;
    }
    const elapsed=performance.now()-at,kept=folds[1].open&&!folds[0].open&&folds[1].isConnected;
    PCP_APP.tick503(17,true,false);
    const ugText=document.querySelector('[data-ug302]').textContent;
    const changed=ugText.includes('🟠 橙色 ×17')&&ugText.includes('💎 超级 ×18')&&!ugText.includes('灰 ×');
    const afterFolds=document.querySelectorAll('[data-ug302] details');
    const changedOpen=!afterFolds[0]?.open&&!!afterFolds[1]?.open;
    PCP_APP.tick503(18,false,true);
    return {rebuilds:window.calls507-before,lost,empty,count,kept,elapsed,changed,changedOpen,cleared:!node.isConnected&&!document.querySelector(sel).open};
  },sel);
  console.log(engine,width,proof);
  assert.equal(proof.rebuilds,1);assert(proof.count>0);assert.equal(proof.empty,0);assert.equal(proof.lost,0);assert(proof.kept&&proof.changed&&proof.changedOpen&&proof.cleared);
  const result=await page.evaluate(()=>{
    const failed=[];
    for(const tab of ['home','story','ug','bosses','wild','gain','candy','bloc','casino','league','tower','rem','giant','farm','trade','settings']){
      PCP_APP.other503(tab,0);
      const node=document.querySelector('[data-fold=probe503]'),img=node.querySelector('img');
      node.open=true;PCP_APP.other503(tab,1);
      if(!node.isConnected||!node.open||!img.isConnected||!document.querySelector('#main').textContent.includes('计数 1'))failed.push(tab);
    }
    return failed;
  });
  assert.deepEqual(result,[]);assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
