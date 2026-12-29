'use strict';
// Exercise the real calculator and Web Worker without network or a game save.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const file=name=>path.resolve(__dirname,'../chrome',name);
const mons=[248,473,461,464,471,131].map((i,j)=>({i,s:1,u:'private-slot-'+j,l:100,r:5,w:'box'}));
const raw={v:1,seed:{id:25555245,since:11},mons,items:{},elite:{},team:mons.map(m=>m.u),
  eventTeams:{'zone:150':mons.map(m=>m.u)},story:{chapter:101,unlocked:101,badges:[]},
  dexShiny:[],dexCaught:[],under:{slots:[],next:[],shown:[]},mega:{g:{},s:{}}};
const log=process.env.PCP_QA_667,origin='https://planner.test';
async function run(browser){
  const engine=browser.browserType().name(),errors=[];
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url()),p=u.pathname.slice(1);
    if(u.origin===origin&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(p)&&fs.existsSync(file(p)))return route.fulfill({path:file(p)});
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#72adbc"/></svg>'});
    return route.abort();
  });
  await ctx.addInitScript(()=>{
    window.friends667=[{key:'live:friend-private',group:'group-private',i:94,l:100,r:5,s:1,sb:18,tier:4,bonus:15}];
    window.chrome=window.browser={runtime:{getURL:p=>location.origin+'/'+p,getManifest:()=>({version:'1'}),
      onMessage:{addListener(){}},sendMessage:async m=>m.pcp==='readFriendsAnyTab584'?{ok:true,owner:m.owner,cards:window.friends667}:{}},
      storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
    const Worker0=window.Worker;
    window.run667={sent:[],stopped:0,hang:false,err:false};
    window.Worker=class extends Worker0{
      postMessage(msg,...etc){
        if(msg?.t==='bossSizes667'){
          this.sized=true;
          const w=window.run667;w.sent.push(structuredClone(msg));
          if(w.err){queueMicrotask(()=>this.onerror?.({}));return}
          if(w.hang){w.late=this.onmessage;return}
        }
        return super.postMessage(msg,...etc);
      }
      terminate(){if(this.sized)window.run667.stopped++;super.terminate()}
    };
  });
  const page=await ctx.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  const btn=page.locator('[data-bc584-act="sizes"]'),box=page.locator('#bc667-host');
  const after=box.locator('.bc667-results'),boss=page.locator('#bc584-boss');
  const count=()=>page.evaluate(()=>run667.sent.length);
  const state=()=>page.evaluate(()=>JSON.stringify(PCBossCalc584._state.slots));
  try{
    await page.goto(origin+'/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await page.evaluate(s=>{
      s.readAt=Date.now();s.under.day=PCP.ugDate();window.testSave=s;
      window.send667=(change={})=>PCP_APP.setSnap({...structuredClone(s),...change},'test667');send667();
    },raw);
    await page.click('#tabs button[data-t="raids"]');
    await page.click('.hub-nav567 button[data-t="bosscalc"]');
    await boss.selectOption('150');
    await btn.waitFor();
    const before=await state();
    assert.equal(await count(),0);
    await btn.click();
    await after.waitFor();
    assert.equal(await count(),1);
    const first=await after.innerText();
    assert.match(first,/带 4 只/);
    assert.match(first,/5\.2 秒/);
    assert.match(first,/60\.7 秒/);
    assert.match(first,/55\.5 秒/);
    assert.equal(await box.locator('.bc667-line').count(),22);
    assert.equal(await state(),before);
    const message=await page.evaluate(()=>run667.sent[0]);
    assert.equal(message.team.length,6);
    assert.doesNotMatch(JSON.stringify(message),/private|25555245|seed|mons|trainer/);
    for(const [width,height] of [[390,844],[820,1180],[1280,800],[320,844]]){
      await page.setViewportSize({width,height});
      await box.evaluate(el=>{
        el.scrollIntoView({block:'start'});
        const bottom=Math.max(0,...['header','#tabs'].map(q=>{
          const node=document.querySelector(q);
          return node&&['fixed','sticky'].includes(getComputedStyle(node).position)?node.getBoundingClientRect().bottom:0;
        }));
        if(bottom)scrollBy(0,-bottom-6);
      });
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#bc667-host,#bc667-host *')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.className,n.scrollWidth-n.clientWidth]));
      assert.deepEqual(overflow,[],engine+' '+width+' overflow '+JSON.stringify(overflow));
      if(log){fs.mkdirSync(log,{recursive:true});await page.screenshot({path:path.join(log,'sizes-'+engine+'-'+width+'.png')})}
    }
    await box.locator('summary').click();
    assert.equal(await box.locator('.bc667-line:visible').count(),22);
    await box.locator('[data-bc584-act="hide-sizes"]').click();
    await btn.click();await after.waitFor();
    assert.equal(await count(),1,'unchanged comparison reused');
    await page.selectOption('[data-bc584-rk="0"]','0');
    assert.equal(await after.count(),0);
    await page.evaluate(()=>run667.hang=true);
    await btn.click();
    await page.selectOption('[data-bc584-ts="0"]','dry');
    await page.evaluate(()=>run667.late?.({data:{t:'sizeResult667',result:null}}));
    assert.equal(await after.count(),0);
    assert.equal(await page.evaluate(()=>run667.stopped),2);
    await btn.click();
    await box.locator('[data-bc584-act="hide-sizes"]').click();
    assert.equal(await page.evaluate(()=>run667.stopped),3);
    await page.evaluate(()=>{run667.hang=false;run667.err=true});
    await btn.click();await box.locator('.bc667-error').waitFor();
    assert.doesNotMatch(await box.innerText(),/private/);
    await page.evaluate(()=>run667.err=false);
    await boss.selectOption('71501');
    await page.selectOption('#bc584-mode','chroma');
    await btn.click();await after.waitFor();
    assert.match(await after.innerText(),/没打赢，无法估时/);
    assert.doesNotMatch(await after.innerText(),/NaN|Infinity|每胜约 0\.0/);
    await boss.selectOption('150');
    for(let i=0;i<6;i++)await page.uncheck('[data-bc584-sh="'+i+'"]');
    await btn.click();await after.waitFor();
    const initial=await after.innerText(),n=await count();
    await after.locator('[data-delay667]').fill('30');
    assert.notEqual(await after.innerText(),initial);
    assert.equal(await count(),n,'changing retry cost needs no extra trials');
    await after.locator('[data-delay667]').fill('-1');
    assert.match(await after.innerText(),/请填/);
    // A runtime snapshot update must not replace manual previews or show
    // a late speed report for the old team.
    await page.selectOption('[data-bc584-rk="2"]','3');
    await page.evaluate(()=>{run667.hang=true});
    await btn.click();
    await page.evaluate(()=>{
      const mons=structuredClone(testSave.mons);
      mons[1].l=78;
      send667({mons});
    });
    await page.waitForFunction(()=>PCBossCalc584._state.slots[1]?.level===78,null,{timeout:3000});
    assert.equal(await page.evaluate(()=>PCBossCalc584._state.slots[2].rank),3);
    assert.equal(await page.evaluate(()=>run667.stopped===run667.sent.length),true);
    await page.evaluate(()=>{run667.late?.({data:{t:'sizeResult667',result:null}});send667();run667.hang=false});
    await page.waitForFunction(()=>PCBossCalc584._state.slots[1]?.level===100,null,{timeout:3000});
    assert.equal(await after.count(),0);
    await boss.selectOption('145');await boss.selectOption('150');
    await page.click('[data-bc584-role="5:loan"]');
    await page.selectOption('[data-bc584-pick="5"]','loan:0');
    await btn.click();await after.waitFor();
    const loan=await page.evaluate(()=>run667.sent.at(-1));
    assert.equal(loan.team[5].statMult,1);assert.equal(loan.team[5].sb,18);
    const tier=page.locator('[data-bc584-tier="5"]');
    assert(await tier.isDisabled());assert.match(await tier.textContent(),/本场不加属性/);
    assert.doesNotMatch(JSON.stringify(loan),/private|group|seed/);
    await box.locator('[data-bc584-act="hide-sizes"]').click();
    await page.evaluate(()=>friends667=[]);
    await btn.click();await box.locator('.bc667-error').waitFor();
    assert.equal(await count(),n+2,'withdrawn loan blocked even on a memo hit');
    await boss.selectOption('145');
    await page.evaluate(()=>run667.hang=true);
    await btn.click();await page.evaluate(()=>send667({seed:{id:345, since:12}}));
    await page.waitForFunction(()=>run667.stopped===run667.sent.length);
    assert.equal(await after.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS PLAN667',engine,'4 widths, 22 teams, cache, interrupted/late/error, retry costs, loan, privacy, owner');
  }catch(err){
    console.error('panel',await box.innerText({timeout:800}).catch(()=>''),errors.slice(0,4));
    throw err;
  }finally{await ctx.close()}
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const browser=await play[name].launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
