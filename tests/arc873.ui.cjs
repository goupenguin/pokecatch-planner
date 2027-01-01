'use strict';
// Exercise the real raid worker and the editable calculator with synthetic
// teams only. PCP_ARC_PACKED also runs both extensions and the userscript.
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const game='https://pokecatch-online.app/',panel='https://planner.test/';
const root=path.resolve(__dirname,'..'),shots=process.env.PCP_QA_736;
const files={chromium:'pcplanner-chrome.zip',firefox:'pcplanner-firefox-android-nightly.xpi'};
async function exercise(browser,dir,script){
  const engine=browser.browserType().name(),label=engine+(script?'-script':process.env.PCP_ARC_PACKED?'-ext':'');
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
    window.writes873=0;window.jobs873=0;
    const put=Storage.prototype.setItem,post=Worker.prototype.postMessage;
    Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')writes873++;return put.call(this,k,v)};
    Worker.prototype.postMessage=function(m,...rest){if(m?.kind==='prep304'&&+m.bid===493)jobs873++;return post.call(this,m,...rest)};
  });
  let f=p;
  const shot=async name=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'arc873-'+label+'-'+name+'.png')})}};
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
      const mons=[248,473,461,464,471,131,68,376,445,149,373,493,49317,110,169,197,229,317,609,151,383,384,150,382,130,70061,448,658,230,9,3,25,94,143,214,635,212,106,112,135]
        .map((i,j)=>({i,u:'r'+j,l:100,r:5,s:1,w:'box'}));
      const team=mons.slice(0,6).map(m=>m.u),day=PCP.ugDate();
      const s={v:1,client640:true,client641:true,seed:{id:'fixture873',since:1},story:{chapter:101,unlocked:101,badges:[]},
        mons,team,dexCaught:[493],dexShiny:[],elite:{493:{t:3,ed:9}},items:{},eventTeams:{'zone:493':team},
        under:{day,slots:[],next:[],shown:[]},mega:{g:{},s:{}}};
      const world={n:9,types:['fire','water','fairy'],second:true,caught:true,ready:true,hpx:[1.28,1.64,1.18,1.27],stage:'capture',captureEnd:Date.now()+864e5};
      window.send873=(w={},patch={})=>PCP_APP.setSnap({...structuredClone(s),world736:{...world,...w},...patch,readAt:Date.now()},'manual');
      window.loan873=valid=>{
        const uid='f:example:1';
        send873({},{
          mons:mons.slice(0,5),story:{...s.story,unlocked:101},eventTeams:{'zone:493':[...team.slice(0,5),uid]},
          zoneCopies507:{day:valid?day:'2000-01-01',copies:{[PCP.inputHash(uid)]:{i:149,l:100,r:5,s:1}}}
        });
      };
      send873({types:['fire',null,null],type:'fire',second:false});
    });
    const loc=s=>f.locator(s),jump=()=>loc('.hub-nav567 [data-t=raids]').click();
    const send=(w={},patch={})=>f.evaluate(([a,b])=>send873(a,b),[w,patch]);
    const selected=async mode=>{
      await loc('#bc584-res-host .bc584-win').waitFor();
      assert.equal(await loc('#bc584-boss').inputValue(),'493');
      assert.equal(await loc('#bc584-mode').inputValue(),mode);
      assert.equal(await f.evaluate(()=>PCBossCalc584._state.slots.filter(Boolean).length),6);
      assert.match(await loc('#bc584-res-host').innerText(),/战斗胜率/);
    };
    const jobs=()=>f.evaluate(()=>jobs873),card=loc('[data-arc873]'),field=loc('#foe304');
    await loc('#tabs [data-t=raids]').click();await field.waitFor();
    assert.equal(await field.locator('option[value="493"]').count(),1);
    assert.match(await card.innerText(),/普通捕获可试算/);
    await field.selectOption('493');
    await loc('.raid-choose699 [data-arc873-mode=normal]').waitFor();
    assert(!await loc('[data-prep304]').isVisible());assert.equal(await jobs(),0);
    await shot('ordinary');await card.locator('[data-open-bosscalc584]').click();await selected('normal');
    assert.match(await loc('#bc584-res-host').innerText(),/每球捕获率 1%/);
    await loc('#bc584-mode').selectOption('elite2');
    await loc('#bc584-res-host').getByText(/尚未全部揭晓/).first().waitFor();
    assert.equal(await loc('.bc584-win').count(),0);
    await loc('#bc584-bq').fill('皮卡丘');
    await jump();await field.waitFor();await send();
    await card.locator('[data-arc873-mode=elite4]').waitFor();
    await card.locator('[data-open-bosscalc584]').click();await selected('elite4');
    assert.equal(await loc('#bc584-bq').inputValue(),'');
    assert.match(await loc('#bc584-res-host').innerText(),/火、水、妖精/);
    await jump();await field.waitFor();
    await field.selectOption('73831');await card.locator('[data-arc873-six]').waitFor();
    const started=Date.now();
    await card.locator('[data-arc873-six]').click();
    const last=loc('[data-tier417="6"]'),result=loc('#result304');
    await last.waitFor({timeout:24000});
    const cold=Date.now()-started;
    assert.equal(await field.inputValue(),'493');
    assert.equal(await result.locator('[data-tier417]').count(),6);
    assert.equal(await result.locator('[aria-pressed=true][data-tier417]').getAttribute('data-tier417'),'4');
    assert.equal(await loc('[data-raid-team440] .slot.ok').count(),6);
    assert.doesNotMatch(await result.innerText(),/边框|保底|正在复核|阿尔宙斯.*级/);
    assert.equal(await loc('#actions440 [data-boss-id]').count(),0);
    await last.click();assert.match(await result.innerText(),/每球捕获率 1%/);
    const wins=Number((await loc('[data-raid-team440]').innerText()).match(/(\d+) \/ 4,000 胜/)[1]);
    assert(wins>0&&wins<4000);
    const squad=await loc('[data-raid-team440] .slot.ok').allTextContents();
    assert(!squad.some(t=>t.includes('阿尔宙斯')));
    for(const [width,height] of [[390,844],[820,1180],[1280,800],[348,540]]){
      if(script&&width!==390)continue;
      await p.setViewportSize({width,height});
      await loc('#raid440').evaluate(el=>el.scrollIntoView({block:'start'}));
      assert.deepEqual(await f.evaluate(()=>[document.documentElement,...document.querySelectorAll('#raid440,.arc873,.raid-choose699,#result304,[data-tier417],#actions440')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.id||e.className,e.clientWidth,e.scrollWidth])),[],label+' '+width);
      await shot('tiers-'+width);
    }
    await p.setViewportSize({width:390,height:844});
    await loc('[data-arc873-team]').click();await selected('chroma');
    assert.equal(await loc('#bc584-samples').inputValue(),'4000');
    assert.equal(await f.evaluate(()=>PCBossCalc584._state.lastResult.wins),wins,'same team and independent streams');
    assert.match(await loc('#bc584-res-host').innerText(),/每球捕获率 1%/);
    await shot('calc');
    await jump();await last.waitFor({timeout:24000});
    assert.equal(await result.locator('[aria-pressed=true][data-tier417]').getAttribute('data-tier417'),'6');
    assert.deepEqual(await loc('[data-raid-team440] .slot.ok').allTextContents(),squad);
    if(!script)assert.equal(await jobs(),1,'returning uses cached battle results');
    for(let i=0;i<4;i++){
      await send({},{money:100+i,wildN:400+i});
      await f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      assert.equal(await result.locator('[data-tier417]').count(),6);
    }
    if(!script)assert.equal(await jobs(),1,'money and routine battles cannot spawn a new job');
    await send({stale:true});await card.getByText(/待同步/).waitFor();
    assert.equal(await result.locator('[data-tier417]').count(),0);
    assert(!await loc('[data-prep304]').isVisible());
    await send({n:10,types:['grass','ice','ghost']});
    await last.waitFor({timeout:24000});
    assert.equal(await result.locator('[aria-pressed=true][data-tier417]').getAttribute('data-tier417'),'1');
    if(!script)assert.equal(await jobs(),2);
    await loc('[data-prep304]').click();await last.waitFor({state:'detached'});
    await field.selectOption('73831');await loc('.raid-title699').waitFor();
    assert.doesNotMatch(await loc('#actions440').innerText(),/用这队/);
    await loc('[data-find218]').first().click();
    await loc('dialog input[aria-label="找功能或首领"]').fill('阿尔宙斯');
    await loc('[data-dest2112="bosscalc:arceus"]').click();await selected('elite1');
    await jump();await field.waitFor();await f.evaluate(()=>loan873(true));
    await card.locator('[data-arc873-six]').click();await last.waitFor({timeout:24000});
    await result.getByText('好友借宠',{exact:true}).waitFor();
    assert.equal(await loc('[data-raid-team440] .slot.ok').count(),6);
    await loc('[data-arc873-team]').click();await selected('elite4');
    assert.equal(await f.evaluate(()=>PCBossCalc584._state.lastResult.loanCount),1);
    await jump();await last.waitFor({timeout:24000});await f.evaluate(()=>loan873(false));
    await result.getByText('空闲队员不足六只').waitFor();
    assert.equal(await result.locator('[data-tier417]').count(),0);
    assert.equal(await loc('[data-arc873-team]').count(),0);
    // The saved week is over. A public response may fill in combat data
    // without a second game visit, without borrowing last week's capture.
    await f.evaluate(()=>{
      const fetch0=window.fetch,real=Date.now();
      const first=real-56*864e5;
      window.clock878=real-2*864e5;
      Date.now=()=>clock878;
      window.reads878=0;
      window.fetch=async (u,opts)=>{
        if(!String(u).endsWith('/day/wb.json'))return fetch0(u,opts);
        if(opts.credentials!=='omit'||opts.referrerPolicy!=='no-referrer'||opts.body)throw Error('unsafe request');
        reads878++;
        const at=Date.now();
        const ed=reads878===1?{n:8,fallAt:first+50*864e5}:
          {n:9,fallAt:at-120000,s2:{at:at-60000,fallAt:reads878>=3?at-1000:0,
            types:reads878===2?['fire',null,null]:['fire','water','fairy'],hpx:[1.28,1.64,1.18,1.27]}};
        return new Response(JSON.stringify({first,at,ed}));
      };
      window.real878=real;
      send873({n:8,first,stage:'over',stale:true,types:null,second:false,caught:true});
    });
    await card.getByText(/第 8 期已结束/).waitFor();
    await card.locator('[data-arc878-read]').click();
    await card.getByText(/官方进度/).waitFor();
    assert.match(await card.innerText(),/第 9 期.*北京时间/);
    await card.locator('[data-open-bosscalc584]').click();await selected('normal');
    await loc('#bc584-mode').selectOption('chroma');
    await loc('#bc584-res-host').getByText(/第 8 期已结束/).first().waitFor();
    assert.equal(await f.evaluate(()=>reads878),1);
    await f.evaluate(()=>{clock878=real878});
    await loc('[data-bc878] [data-arc878-read]').click();
    await loc('#bc584-res-host').getByText(/已揭晓 1\/3/).first().waitFor();
    assert.equal(await loc('.bc584-win').count(),0);
    await f.evaluate(()=>{clock878+=10000});
    await loc('[data-bc878] [data-arc878-read]').click();await selected('chroma');
    assert.match(await loc('#bc584-res-host').innerText(),/火、水、妖精/);
    assert.equal(await f.evaluate(()=>reads878),3);
    await jump();await field.waitFor();
    await field.selectOption('73831');await card.locator('[data-arc873-six]').click();
    await last.waitFor({timeout:24000});await last.click();
    await loc('[data-arc873-team]').click();await selected('chroma');
    assert.equal(await f.evaluate(()=>reads878),3);await jump();
    await send({},{client640:false,client641:false,world736:null});
    await card.waitFor({state:'detached'});
    assert.equal(await field.locator('option[value="493"]').count(),0);
    assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>writes873),0);
    console.log('PASS ARC873',label,'ordinary, six stages, transfer, cache, expiry, new edition, search, legacy. Cold ms',cold,'jobs',await jobs());
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(label,errors.slice(0,3),await f.locator('#main').innerText({timeout:1500}).then(t=>t.slice(0,650),()=>''));throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:Object.keys(files)){
    const packed=!!process.env.PCP_ARC_PACKED,dir=packed?fs.mkdtempSync(path.join(os.tmpdir(),'pcp-arc873-')):path.join(root,'chrome');
    try{
      if(packed)execFileSync('python',['-m','zipfile','-e',path.join(root,files[engine]),dir],{windowsHide:true});
      const b=await play[engine].launch({headless:true});
      try{await exercise(b,dir,false);if(packed)await exercise(b,dir,true)}finally{await b.close()}
    }finally{if(packed)fs.rmSync(dir,{recursive:true,force:true})}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
