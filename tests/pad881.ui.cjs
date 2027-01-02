'use strict';
// Exercise the real pace worker and the editable calculator with synthetic
// teams only. PCP_PAD_PACKED also runs both extensions and the userscript.
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const game='https://pokecatch-online.app/',panel='https://planner.test/';
const root=path.resolve(__dirname,'..'),shots=process.env.PCP_QA_736;
const files={chromium:'pcplanner-chrome.zip',firefox:'pcplanner-firefox-android-nightly.xpi'};
async function exercise(browser,dir,script){
  const engine=browser.browserType().name(),label=engine+(script?'-script':process.env.PCP_PAD_PACKED?'-ext':'');
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url()),rel=u.pathname.slice(1);
    if(script&&u.href===game)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app"></div>'});
    if(!script&&u.origin===new URL(panel).origin&&/^(?:data\/)?[\w.-]+$/.test(rel)&&fs.existsSync(path.join(dir,rel)))return r.fulfill({path:path.join(dir,rel)});
    if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="13" fill="#82bebb"/></svg>'});
    return r.abort();
  });
  await ctx.addInitScript(()=>{
    window.writes881=0;window.jobs881=0;
    const put=Storage.prototype.setItem,post=Worker.prototype.postMessage;
    Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')writes881++;return put.call(this,k,v)};
    Worker.prototype.postMessage=function(m,...rest){if(m?.t==='pad881')jobs881++;return post.call(this,m,...rest)};
  });
  let f=p;
  const shot=async name=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'pad881-'+label+'-'+name+'.png')})}};
  try{
    if(script){
      await p.goto(game);await p.addScriptTag({path:path.join(root,'pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
      f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    }else{
      await p.addInitScript(version=>{
        const store={};
        window.chrome=window.browser={runtime:{getURL:k=>location.origin+'/'+k,getManifest:()=>({version}),
          onMessage:{addListener(){}},sendMessage:async()=>({})},storage:{local:{get:async()=>store,set:async v=>Object.assign(store,v),remove:async()=>{}},onChanged:{addListener(){}}}};
      },JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version);
      await p.goto(panel+'planner.html');
    }
    await f.waitForFunction(()=>!!window.PCP_APP?.data()?.species);
    await f.evaluate(()=>{
      const mons=[248,473,461,464,471,131,68,376,445,149,373,110,169,197,229,317,609,151,383,384,150,382,130,70061,448,658,230,9,3,25,94,143,214,635,212,106,112,135,646,251,409,483,534,589,64602,637,72481,72571,623]
        .map((i,j)=>({i,u:'m'+j,l:100,r:5,s:1,w:'box'}));
      const team=mons.slice(0,6).map(m=>m.u),day=PCP.ugDate();
      const s={v:1,client640:true,client641:true,seed:{id:'fixture881',since:1},story:{chapter:0,unlocked:0,badges:['Forêt'],
        legend881:{caught:[],won:[],items:[]}},bossN:0,bossNight:false,mons,team,dexCaught:mons.map(m=>m.i),dexShiny:[],
        elite:{150:{t:5,cx:{caught:true}},646:{t:5},151:{t:5},251:{t:5}},buffs:{},items:{},eventTeams:{'zone:646':team},
        under:{day,slots:[],next:[],shown:[]},mega:{g:{},s:{}}};
      window.fixture881=s;
      window.send881=(patch={},src='manual')=>PCP_APP.setSnap({...structuredClone(s),...patch,readAt:Date.now()},src);
      send881();
    });
    const loc=x=>f.locator(x),action=x=>loc('#pad881 [data-pad="'+x+'"]');
    const jobs=()=>p.evaluate(()=>jobs881),top=loc('#pad881 [data-box=top]'),first=loc('#pad881 [data-turn="1"]');
    const complete=()=>f.waitForFunction(()=>document.querySelector('#pad881 [role=status]')?.innerText.includes('已比较全部'),null,{timeout:50000});
    const jump=()=>loc('.hub-nav567 [data-t=pad881]').click();
    const stamp=async()=>{const t=await top.innerText();assert.match(t,/模拟最快/);assert.doesNotMatch(t,/未完成/);return t};
    await loc('#tabs [data-t=raids]').click();
    const started=Date.now();await jump();await first.waitFor();
    if(await action('pause').isVisible()){
      await action('pause').click().catch(()=>{});
      if(await action('resume').isVisible()){
        const before=await jobs();await p.waitForTimeout(190);assert.equal(await jobs(),before);
        await action('resume').click();
      }
    }
    await complete();const cold=Date.now()-started;
    await stamp();const n=await jobs();assert.ok(n>=3);
    assert.equal(await loc('#pad881 [data-turn]').count(),20);
    const before=await f.evaluate(()=>PCPad881.timeline(fixture881,[]).map(x=>x.n));
    const rows=()=>loc('#pad881 [data-turn]').evaluateAll(tr=>tr.map(x=>[+x.cells[1].textContent,+x.cells[2].textContent]));
    assert.deepEqual(await rows(),before.map(x=>[x,x-1]));
    const speed=loc('#pad881-speed'),delay=loc('#pad881-delay'),time=first.locator('td').nth(2);
    const originalTime=await time.innerText();
    await action('clock').click();await speed.selectOption('1');await delay.selectOption('3');
    assert.equal(await action('clock').getAttribute('aria-expanded'),'true');
    assert.match(await action('clock').innerText(),/1×.*3 秒/);
    assert.deepEqual(await rows(),before.map(x=>[x,x-1]));
    const slower=await time.innerText();assert.notEqual(slower,originalTime);
    await action('direct').click();assert.notEqual(await time.innerText(),slower);
    await action('reserve').click();assert.equal(await time.innerText(),slower);
    assert.equal(await jobs(),n);
    await speed.selectOption('4');await delay.selectOption('0');
    assert.equal(await time.innerText(),originalTime);
    await action('clock').click();assert.equal(await delay.isVisible(),false);
    for(const [width,height] of [[1280,800],[820,1180],[390,844]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(160);
      const metrics=await f.evaluate(()=>{
        const r=document.querySelector('#pad881'),nav=document.querySelector('.battle699');
        return [r.scrollWidth-r.clientWidth,nav.scrollWidth-nav.clientWidth,
          [...r.querySelectorAll('button,td,th'),...nav.querySelectorAll('button')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)];
      });
      assert.deepEqual(metrics,[0,0,[]]);await shot('forecast-'+width);
      await action('clock').click();await delay.selectOption('20');
      assert.ok(await f.evaluate(()=>[...document.querySelectorAll('#pad881 .pad-adjust, #pad881 select, #pad881 [data-pad=clock]')].every(el=>el.scrollWidth<=el.clientWidth+1)));
      await shot('timing-'+width);await delay.selectOption('0');await action('clock').click();
      await action('rank').click();
      await loc('#pad881 [data-entry] summary').first().click();
      await loc('#pad881 [data-entry][open] li').first().waitFor();
      assert.equal(await loc('#pad881 [data-entry="150"]').count(),0);
      await shot('rank-'+width);
      await loc('#pad881 [data-entry][open] summary').first().click();
      await action('periods').click();
    }
    await action('direct').click();
    const winnable=await f.evaluate(()=>PCPad881.targets(fixture881,PCP_APP.data(),PCC).open.length);
    assert.equal(await loc('#pad881 [data-turn]').count(),winnable);
    await action('reserve').click();await action('only').click();
    assert.equal(await jobs(),n);
    await f.evaluate(()=>send881({bossN:PCPad881.timeline(fixture881,[])[0].n-1},'live572'));
    await f.waitForFunction(()=>document.querySelector('#pad881 .pad-call')?.textContent.includes('下一球命中'));
    assert.deepEqual((await rows())[0],[1,0]);assert.equal(await jobs(),n);
    await f.evaluate(()=>send881({bossN:PCPad881.timeline(fixture881,[])[0].n},'live572'));
    await f.waitForFunction(()=>+document.querySelector('#pad881 [data-turn]')?.cells[1].textContent===PCPad881.timeline(fixture881,[])[1].n);
    assert.equal(await jobs(),n);
    await action('small').click();await complete();await stamp();
    const m=await jobs();assert.ok(m>n);await action('small').click();await action('small').click();
    assert.equal(await jobs(),m);
    const calc=top.locator('[data-pad^="calc-"]'),bid=(await calc.getAttribute('data-pad')).split('-')[1];
    const size=await top.locator('li').count();
    await calc.click();await loc('#bc584-mode').waitFor();
    assert.equal(await loc('#bc584-boss').inputValue(),bid);assert.equal(await loc('#bc584-mode').inputValue(),'chroma');
    assert.equal(await f.evaluate(()=>PCBossCalc584._state.slots.filter(Boolean).length),size);
    await jump();await complete();assert.equal(await jobs(),m);await stamp();
    await f.evaluate(()=>send881({elite:{...fixture881.elite,646:{t:5,cx:{caught:true}}}}));
    await f.waitForFunction(()=>/2 \/ 2/.test(document.querySelector('#pad881 [role=status]')?.textContent));
    await action('rank').click();assert.equal(await loc('#pad881 [data-entry="646"]').count(),0);
    await action('clock').click();await speed.selectOption('1');await delay.selectOption('3');
    await f.evaluate(()=>send881({seed:{id:'second881',since:2},elite:{}}));
    await f.waitForFunction(()=>document.querySelector('#pad881 [data-box=top]')?.innerText.includes('没有可垫层'));
    assert.equal(await top.locator('li').count(),0);assert.equal(await loc('#pad881 [data-turn]').count(),20);
    assert.equal(await speed.inputValue(),'4');assert.equal(await delay.inputValue(),'0');
    assert.doesNotMatch(await loc('#pad881 .pad-call').innerText(),/先垫|就换目标/);
    assert.equal(await first.locator('td').nth(2).textContent(),'—');
    await f.evaluate(()=>send881({elite:{},story:{...fixture881.story,unlocked:15},
      mons:fixture881.mons.filter(m=>m.i!==150),dexCaught:fixture881.dexCaught.filter(i=>i!==150)}));
    await complete();await stamp();assert.match(await top.innerText(),/普通捕获/);
    const normalJobs=await jobs();await action('only').click();
    assert.match(await top.innerText(),/没有可垫层的异色/);
    assert.doesNotMatch(await top.innerText(),/暂无模拟获胜/);
    assert.match(await loc('#pad881 .pad-call').innerText(),/只列球序/);
    await action('rank').click();
    assert.equal(await loc('#pad881 [data-entry]').count(),0);
    await action('all').click();await stamp();
    assert.ok(await loc('#pad881 [data-entry="150"]').count());
    await action('periods').click();assert.equal(await jobs(),normalJobs);
    await f.evaluate(()=>send881({client640:false,bossN:null}));
    await loc('#pad881').getByText(/缺少本账号/).waitFor();
    assert.equal(await loc('#pad881 [data-turn]').count(),0);
    assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>writes881),0);
    console.log('PASS PAD881',label,'cold ms',cold,'base jobs',n,'extra',m-n,'20 periods, 3 widths, pause, re-entry, capture, owner, calculator, 0 writes');
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(label,errors.slice(0,3),await f.locator('#main').innerText({timeout:1500}).then(t=>t.slice(0,650),()=>''));throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:Object.keys(files)){
    const packed=!!process.env.PCP_PAD_PACKED,dir=packed?fs.mkdtempSync(path.join(os.tmpdir(),'pcp-pad881-')):path.join(root,'chrome');
    try{
      if(packed)execFileSync('python',['-m','zipfile','-e',path.join(root,files[engine]),dir],{windowsHide:true});
      const b=await play[engine].launch({headless:true});
      try{await exercise(b,dir,false);if(packed)await exercise(b,dir,true)}finally{await b.close()}
    }finally{if(packed)fs.rmSync(dir,{recursive:true,force:true})}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
