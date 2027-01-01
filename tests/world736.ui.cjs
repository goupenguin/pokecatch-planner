'use strict';
// Headless, no network. Every request resolves to project assets or a placeholder.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const origin='https://planner.test',local=p=>path.resolve(__dirname,'../chrome',p);
const dir=process.env.PCP_QA_736;
const mons=[248,473,461,464,471,131,149,373,445,376,130,212,230,65,9,3,6,68,493,49317]
  .map((i,j)=>({i,u:'fixture'+j,l:100,r:5,s:1,w:'box'}));
const team=mons.slice(0,6).map(m=>m.u);
const snapshot={v:1,client640:true,seed:{id:'fixture736',since:1},story:{chapter:101,unlocked:101,badges:[]},
  mons,team,dexCaught:[493],dexShiny:[],elite:{},items:{},god736:{normal:2,count:2,bonus:.02},
  eventTeams:{'zone:493':team},under:{slots:[],next:[],shown:[]},mega:{g:{},s:{}}};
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
  const card=p.locator('#arcdiag'),details=card.locator('details .arc-team');
  const shown=t=>p.waitForFunction(t=>document.querySelector('#arcdiag')?.textContent.includes(t),t);
  const send=(state,elite={})=>p.evaluate(data=>window.world736UI(data),{state,elite});
  const jump=async mode=>{
    await card.locator('[data-open-bosscalc584="493"]').click();
    await p.locator('#bc584-boss').waitFor();
    assert.equal(await p.inputValue('#bc584-boss'),'493');
    assert.equal(await p.inputValue('#bc584-mode'),mode);
    await p.locator('#bc584-res-host .bc584-win').waitFor();
  };
  const open=async()=>{
    await p.click('#tabs button[data-t="raids"]');
    await p.click('.hub-nav567 button[data-t="bosses"]');
    const grid=p.locator('details[data-fold="boss-grid699"]');
    if(!await grid.evaluate(e=>e.open))await grid.locator('summary').first().click();
    if(!await card.count())await p.click('button.bmini[data-bo="493"]');
    await card.waitFor();
  };
  const stage=async lab=>assert.equal(await p.locator('button.bmini[data-bo="493"] .lstg').innerText(),lab);
  const check=async name=>{
    await stage(({first:'第一面护盾',second:'第二面护盾',normal:'普通捕获',elite:'精英 5',chroma:'异色捕获 · 1%'})[name]);
    if(name==='first'||name==='second')assert.doesNotMatch(await p.locator('button.bmini[data-bo="493"] .pill').innerText(),/模拟|胜率|%|秒/);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await card.evaluate(el=>el.scrollIntoView({block:'center'}));
      const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#bdetail,#arcdiag,#arcdiag details,#arcdiag .arc-team')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth]));
      assert.deepEqual(overflow,[],engine+' '+name+' '+width+' '+JSON.stringify(overflow));
      if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,'world-'+name+'-'+engine+'-'+width+'.png')})}
    }
  };
  try{
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await p.evaluate(s=>{
      s.under.day=PCP.ugDate();
      window.world736UI=({state,elite})=>{
        const now=Date.now(),first=now-21*864e5;
        const used=i=>Object.fromEntries(Array.from({length:6},(_,j)=>['fixture'+(i*6+j),true]));
        const wb={ed:4,day:0,n:1,used:used(0),s2:{ed:4,day:0,n:1,used:used(1)}};
        const ed={n:4,boost:[1.3,1.5,1.7],hp:18081004065,dealt:12054002710};
        if(state!=='first'){
          ed.fallAt=now-7200000;
          if(state!=='normal')wb.caught=4;
          if(state!=='normal')ed.s2={at:now-3600000,hp:3000,dealt:1200,types:['fire','fairy','water'],hpx:[2,3,1.45,1.65]};
          if(state==='locked')delete wb.caught;
          if(state==='spent')wb.s2.n=3;
          if(['elite','chroma','unknown'].includes(state))ed.s2.fallAt=now-120000;
          if(state==='unknown')ed.s2.types[2]=null;
        }
        const world736=PCP.worldState736({wb},state==='stale'?{first}:{first,ed,at:now},now,2);
        PCP_APP.setSnap({...structuredClone(s),world736,elite,readAt:Date.now()},'world736');
      };
      world736UI({state:'first',elite:{}});
    },snapshot);
    await open();
    await shown('第一面护盾');await shown('追赶倍率 ×1.3');
    await shown('6,027,001,355');await shown('33.3%');
    assert.equal(await details.count(),2);
    const names=()=>details.locator('small').allTextContents();
    const a=await names();
    assert.equal(new Set(a).size,12);assert(!a.some(n=>/阿尔宙斯|班基拉斯/.test(n)),a.join());
    await check('first');
    await send('second');await shown('当前妖精属性');await shown('等待第二面护盾击破');
    await shown('60.0%');await shown('毒、钢系成员伤害 ×1.5');
    await card.locator('details[data-fold^="arcTips866"] summary').click();
    assert.equal(await card.locator('.arc-tips866 small').count(),12);
    const b=await names();
    assert.equal(new Set(b).size,12);assert(!b.some(n=>/阿尔宙斯|快龙/.test(n)),b.join());
    assert(a.some(n=>n.includes('快龙'))&&b.some(n=>n.includes('班基拉斯')));
    await check('second');
    await send('spent');await shown('今日护盾次数已用完');assert.equal(await details.count(),0);
    await send('locked');await shown('先完成本期普通捕获战');assert.equal(await details.count(),0);
    await send('stale');await shown('本期待同步');await shown('请先打开世界首领页');await stage('本期待同步');assert.equal(await details.count(),0);
    await send('unknown',{493:{ed:4,t:4}});await shown('属性尚未全部揭晓');await stage('属性待揭晓');
    assert.equal(await card.locator('.arc-tips866').count(),0);
    assert.doesNotMatch(await p.locator('button.bmini[data-bo="493"] .pill').innerText(),/模拟|胜率|%|秒/);
    assert.equal(await p.locator('#bdetail #pcp-boss-setteam').count(),0);
    await send('normal');await shown('普通捕获 · 每胜一球');await check('normal');await jump('normal');
    await send('elite',{493:{ed:4,t:4}});await open();await shown('精英 5 档');await check('elite');await jump('elite5');
    await send('chroma',{493:{ed:4,t:5}});await open();await shown('异色捕获 · 每胜一球');await check('chroma');await jump('chroma');
    await p.evaluate(s=>{
      const first=Date.parse('2026-11-06T17:00:00Z');
      const now=Date.parse('2027-01-01T15:00:00Z');
      Date.now=()=>now;
      s.under.day=PCP.ugDate();
      const world736=PCP.worldState736({wb:{caught:8}},{first,at:now,ed:{n:8,fallAt:now-5*864e5}},now);
      PCP_APP.setSnap({...s,world736,readAt:now},'world736');
    },snapshot);
    await p.click('#tabs button[data-t="raids"]');
    const entry=p.locator('.shield699');
    assert.match(await entry.innerText(),/第 9 期.*01:00.*预排/);
    await entry.click();await shown('第一面护盾预排');
    assert.equal(await details.count(),3);
    assert.doesNotMatch(await card.innerText(),/已破|今日.*可打|第 8 期/);
    assert.equal(await p.locator('#bdetail #pcp-boss-setteam').count(),0);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await card.evaluate(el=>el.scrollIntoView({block:'start'}));
      assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(dir)await p.screenshot({path:path.join(dir,'world-preview-'+engine+'-'+width+'.png')});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS WORLD736 panel',engine,'both shields, stale/unknown, normal/elite/chroma calculator and three viewports');
  }catch(e){
    console.error(engine,errors.slice(0,3),await p.evaluate(()=>({card:document.querySelector('#arcdiag')?.textContent.slice(0,400),buttons:[...document.querySelectorAll('[data-bo="493"]')].map(el=>el.outerHTML.slice(0,200)),tab:document.querySelector('#bc584-mode')?.value,body:document.body.innerText.slice(0,150)})));
    throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
