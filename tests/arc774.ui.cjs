'use strict';
// The real calculator in an offline planner, with a single synthetic friend.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const origin='https://planner.test',dir=process.env.PCP_QA_736;
const mons=[248,473,461,464,471,131,49301].map((i,j)=>({i,u:'member'+j,l:100,r:5,s:0,w:'box'}));
const team=mons.slice(0,6).map(m=>m.u);
const snap={v:1,seed:{id:'syn774',since:1},client640:true,mons,team,dexCaught:[145,493],dexShiny:[],items:{},
  story:{chapter:101,unlocked:101,badges:[]},elite:{145:{t:4},493:{ed:5,t:4}},
  world736:{n:5,caught:true,second:true,types:['fire','fairy','water']},mega:{s:{},g:{}},
  eventTeams:{'zone:493':team,'zone:145':team},under:{slots:[],next:[],shown:[]}};
async function check(browser){
  const engine=browser.browserType().name(),errors=[];
  const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const url=new URL(r.request().url()),file=url.pathname.slice(1);
    const local=path.resolve(__dirname,'../chrome',file);
    if(url.origin===origin&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(file)&&fs.existsSync(local))return r.fulfill({path:local});
    if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"/>'});
    return r.abort();
  });
  await p.addInitScript(()=>{
    window.reads774=0;
    window.chrome=window.browser={runtime:{getURL:k=>location.origin+'/'+k,getManifest:()=>({version:'1'}),
      onMessage:{addListener(){}},sendMessage:async m=>{
        if(m.pcp!=='readFriendsAnyTab584')return {};
        window.reads774++;
        return {ok:true,owner:m.owner,cards:[{key:'live:fixture774',i:6,l:100,r:5,s:1,sb:18,tier:4,bonus:15}]};
      }},storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
  });
  const boss=p.locator('#bc584-boss'),mode=p.locator('#bc584-mode'),out=p.locator('#bc584-res-host');
  const rank=p.locator('[data-bc584-act="rank-loans"]'),roles=p.locator('[data-bc584-role$=":loan"]');
  const choose=p.locator('[data-bc584-pick="5"]'),win=out.locator('.bc584-win');
  const noLoans=async pattern=>{
    assert.equal(await roles.count(),0);
    assert(await rank.isDisabled());
    assert(await p.locator('[data-bc584-act="refresh-friends"]').isDisabled());
    assert.match(await p.locator('#bc584-fstatus').innerText(),pattern);
    assert.equal(await p.locator('[data-bc584-apply-loan]').count(),0);
    assert.equal(await p.locator('option[value^="loan:"]').count(),0);
  };
  await p.goto(origin+'/planner.html');
  await p.waitForFunction(()=>window.PCP_APP?.data()?.species);
  await p.evaluate(s=>{
    s.under.day=PCP.ugDate();
    window.set774=t=>PCP_APP.setSnap({...structuredClone(s),elite:{145:{t},493:{ed:5,t:4}},readAt:Date.now()},'arc774');
    set774(4);
  },snap);
  await p.click('#tabs button[data-t="raids"]');
  await p.click('.hub-nav567 button[data-t="bosscalc"]');
  await p.selectOption('#bc584-samples','400');
  await boss.selectOption('145');
  assert.equal(await mode.inputValue(),'elite5');
  await p.waitForFunction(()=>PCBossCalc584._state.friendsStatus==='ready');
  await p.click('[data-bc584-clear="5"]');
  await roles.last().click();
  assert.equal(await choose.inputValue(),'loan:0');
  await win.waitFor();
  await rank.click();
  await p.locator('[data-bc584-apply-loan]').first().waitFor();
  await p.evaluate(()=>set774(5));
  await p.waitForFunction(()=>document.querySelector('#bc584-res-host').textContent.includes('重打精英'));
  await noLoans(/重打精英 V/);
  assert.equal(await win.count(),0,'the first-clear result must be invalidated');
  assert.equal(await choose.inputValue(),'','do not relabel the loan as an owned member');
  assert.match(await p.locator('[data-bc584-slot="5"]').innerText(),/不能上场/);
  await mode.selectOption('chroma');
  await win.waitFor();
  assert.equal(await roles.count(),6);
  assert.equal(await choose.inputValue(),'loan:0');
  await mode.selectOption('elite5');
  await noLoans(/重打精英 V/);
  assert.equal(await win.count(),0);
  await choose.selectOption('own:member5');
  await win.waitFor();
  await boss.selectOption('493');
  const before=await p.evaluate(()=>reads774);
  for(const m of ['normal','elite1','elite2','elite3','elite4','elite5','chroma']){
    await mode.selectOption(m);
    await noLoans(/世界首领/);
    await win.waitFor();
  }
  for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
    await p.setViewportSize({width,height});
    await out.evaluate(el=>el.scrollIntoView({block:'center'}));
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('#bc584-root,.bc584-target,.bc584-bar,.bc584-slot,#bc584-fstatus')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className));
    assert.deepEqual(overflow,[]);
    if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,'arc774-'+engine+'-'+width+'.png')})}
  }
  assert.equal(await p.evaluate(()=>reads774),before);
  await boss.selectOption('145');
  await mode.selectOption('normal');
  await p.locator('[data-bc584-pick="0"]').selectOption('own:member6');
  await roles.last().click();
  await win.waitFor();
  assert(await rank.isEnabled());
  assert.deepEqual(errors,[]);
  console.log('PASS ARC774',engine,'first clear → replay → chroma, stale loan, 493 modes, other boss, 3 viewports');
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{await check(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
