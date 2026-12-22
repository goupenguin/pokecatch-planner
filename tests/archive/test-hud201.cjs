'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname;
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map"></div></body>'});
    return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
  });
  await page.goto('http://localhost/');
  await page.evaluate(manifest=>{
    const store={},listeners=[];
    window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>manifest,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
       Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
      }}}};
    const team=[308,4,7,12,15,25];
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
    window.state={trainer:{id:14,since:8},adv:{chapter:5,unlocked:9,nodes:[],node:0,
       zone:{id:382,foe:73821,tries:1,chroma:2,elite:5},
       battle:{zone:382,enemies:[{uid:'one',id:73821,hp:45,maxHp:90}]}},
       mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,road:team,stats:{battles:100,wins:90},wildN:20,
       under:{day,extra:3,sent:2,used:{},slots:[]},elite:{382:{cx:{won:true,tries:4}}}};
    window.save=()=>{localStorage.setItem('gachamon-save-v1',JSON.stringify(state));window.dispatchEvent(new Event('storage'))};
    sessionStorage.setItem('pcp.afk','active');
    save();
  },require('../chrome/manifest.json'));
  for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
  const check=async pattern=>{
    try{await page.waitForFunction(re=>new RegExp(re).test(document.querySelector('[data-pcp=boss-live]')?.textContent||''),pattern.source,{timeout:9000})}
    catch(e){console.error(pattern,errors,await page.evaluate(()=>[__pcpDiagnostics20(),document.querySelector('[data-pcp=minbar]')?.innerText.slice(0,350)]));throw e}
  };
  const bar=page.locator('[data-pcp=boss-live] progress');
  await check(/异色捕捉.*战斗中.*投球 4 次.*剩余体力 50%/);
  const health=page.locator('[data-pcp=health220]');
  assert(await health.isVisible());
  await health.click({timeout:4000});
  assert(await page.locator('dialog').isVisible());
  await page.locator('dialog button').click();
  assert(await bar.isVisible());assert.equal(await bar.evaluate(b=>b.position),.5);
  assert.equal(await page.locator('[data-daily=ug] b').innerText(),'余8');
  await page.evaluate(()=>{state.adv.battle=null;state.stats.wins++;state.elite[382].cx.tries++;state.under.sent++;save()});
  await check(/等下一场.*1 场 · 1 胜 0 负.*投球 5 次/);
  await page.waitForFunction(()=>document.querySelector('[data-daily=ug] b')?.textContent==='余7');
  await page.evaluate(()=>{state.adv.zone.tries++;state.adv.battle={zone:382,enemies:[{id:73821,uid:'two'}]};state.stats.battles++;save()});
  await check(/战斗中.*1 胜 0 负/);
  await page.evaluate(()=>{state.adv.zone.tries++;state.adv.battle=null;save()});
  await check(/1 胜 1 负.*本队胜率 50%/);
  await page.evaluate(()=>document.querySelector('[title="缩成时钟"]').click());
  const mini=page.locator('[data-pcp=mini-boss]');
  assert(await mini.isVisible());assert.match(await mini.innerText(),/1胜\/2场/);
  await page.evaluate(()=>{state.trainer.id++;state.adv.battle={zone:382,enemies:[{id:73821,uid:'new'}]};state.elite[382].cx.tries=0;save()});
  await check(/0 场.*投球 0 次/);
  await page.evaluate(()=>{document.querySelector('[title="显示悬浮条"]').click();document.querySelector('[data-pcp=afk]').click();
    state.adv.zone={id:717,foe:717};state.adv.battle={zone:717,enemies:[{id:717,uid:123}]};state.legTries={717:18};save()});
  await check(/ · 18 球 · 战斗中/);
  await page.evaluate(()=>{state.adv.zone={id:493};state.adv.battle={zone:493,enemies:[{id:493,uid:'world'}]};state.legTries[493]=6;save()});
  await check(/世界首领.*投球 6 次/);
  await page.evaluate(()=>{state.adv.zone=null;state.adv.battle={megaRaid:'venusaurite',enemies:[{id:3}]};state.mega={r:{venusaurite:7}};save()});
  await check(/超级团战.*已赢 7 场/);
  await page.evaluate(()=>{state.adv.battle=null;save()});
  await bar.waitFor({state:'detached',timeout:8000});assert.equal(await mini.count(),0);
  await page.evaluate(()=>{
    document.querySelector('[data-pcp=afk]').click();
    state.adv.zone={id:717};state.adv.battle={zone:717,enemies:[{id:717,uid:99}]};
    state.legTries={717:20};save();
  });
  await check(/ · 20 球 · 战斗中/);
  assert(await page.evaluate(()=>__pcpAFK()));
  await page.evaluate(()=>__pcpSetPaused(true));assert.equal(await bar.count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile boss live, pause between rounds, HP, win fraction, clock, economy, resources, account change, world and Mega');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

