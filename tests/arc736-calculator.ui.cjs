'use strict';
// Headless, no network. Every request resolves to project assets or a placeholder.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const origin='https://planner.test',local=p=>path.resolve(__dirname,'../chrome',p);
const dir=process.env.PCP_QA_736;
const mons=[248,473,461,464,471,131,493,49317].map((i,j)=>({i,u:'fixture'+j,l:100,r:5,s:1,w:'box'}));
const team=mons.slice(0,6).map(m=>m.u);
const world={types:['fire','fairy','water'],hpx:[2,3,1.45,1.65],second:true,n:4,caught:true};
const snapshot={v:1,client640:true,seed:{id:'fixture736',since:1},story:{chapter:101,unlocked:101,badges:[]},
  mons,team,dexCaught:[493],dexShiny:[],elite:{493:{t:4,ed:4}},world736:world,items:{},
  eventTeams:{'zone:493':team,'zone:150':team},under:{slots:[],next:[],shown:[]},mega:{g:{},s:{}}};
async function run(browser){
  const engine=browser.browserType().name(),errors=[];
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url()),p=u.pathname.slice(1);
    if(u.origin===origin&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(p)&&fs.existsSync(local(p)))return route.fulfill({path:local(p)});
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#5acaca"/></svg>'});
    return route.abort();
  });
  await ctx.addInitScript(()=>{
    window.chrome=window.browser={runtime:{getURL:p=>location.origin+'/'+p,getManifest:()=>({version:'1'}),
      onMessage:{addListener(){}},sendMessage:async()=>({})},storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  const boss=p.locator('#bc584-boss'),mode=p.locator('#bc584-mode'),out=p.locator('#bc584-res-host');
  const choose=p.locator('[data-bc584-pick="0"]');
  const send=(patch={})=>p.evaluate(change=>window.sendArc736(change),patch);
  const hp=()=>p.evaluate(()=>PCBossCalc584._state.lastResult?.hp);
  const shown=text=>p.waitForFunction(t=>document.querySelector('#bc584-res-host')?.textContent.includes(t),text);
  try{
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await p.evaluate(s=>{
      s.under.day=PCP.ugDate();
      window.sendArc736=patch=>PCP_APP.setSnap({...structuredClone(s),...patch,readAt:Date.now()},'arc736');
      sendArc736({});
    },snapshot);
    await p.click('#tabs button[data-t="raids"]');
    await p.click('.hub-nav567 button[data-t="bosscalc"]');
    await p.selectOption('#bc584-samples','400');
    await boss.selectOption('493');
    assert.equal(await mode.inputValue(),'elite5');
    await shown('火、妖精、水');
    const original=await hp();
    assert(original>0);
    await send({world736:{...world,hpx:[2,4]}});
    await p.waitForFunction(h=>PCBossCalc584._state.lastResult?.hp>h,original);
    await send({world736:{...world,live:['fairy','fire','water'],phase:1}});
    await shown('妖精 → 火 → 水');
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await out.evaluate(el=>el.scrollIntoView({block:'center'}));
      const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#bc584-root,.bc584-target,#bc584-res-host,.bc584-res,.bc584-pace,.bc584-slot')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
      assert.deepEqual(overflow,[],engine+' '+width);
      if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,'calculator-'+engine+'-'+width+'.png')})}
    }
    for(const uid of ['fixture6','fixture7']){
      await choose.selectOption('own:'+uid);
      await shown('不能挑战自己');
      assert.equal(await out.locator('.bc584-win').count(),0);
    }
    await choose.selectOption('own:fixture0');
    await shown('妖精 → 火 → 水');
    await send({world736:{...world,types:['fire',null,null],type:'fire',second:false}});
    await mode.selectOption('chroma');
    await shown('尚未全部揭晓');
    assert.equal(await out.locator('.bc584-win').count(),0);
    await mode.selectOption('normal');
    await out.locator('.bc584-win').waitFor();
    await send({client640:false,world736:null});
    assert.equal(await boss.locator('option[value="493"]').count(),0);
    assert.notEqual(await boss.inputValue(),'493');
    await send();
    await boss.selectOption('493');
    await shown('火、妖精、水');
    await p.click('[data-bc584-act="fill-rec"]');
    assert.equal(await p.evaluate(()=>PCBossCalc584._state.slots.some(s=>s&&PCP.isGod736(s.species))),false);
    await out.locator('.bc584-win').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS ARC736 calculator UI',engine,'live updates, self lock, unknown types, version switching and three viewports');
  }catch(e){
    console.error(engine,errors.slice(0,3),await p.evaluate(()=>({bid:window.PCBossCalc584?._state.bid,mode:window.PCBossCalc584?._state.mode,result:document.querySelector('#bc584-res-host')?.textContent.trim().slice(0,200)})));
    throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
