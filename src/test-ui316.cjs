'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
global.self=global;
require('./core.js');
assert.equal(PCP.riddles.length,6);
assert.equal(PCP.riddleByLegend(377).place,'沙漠遗迹');
assert.equal(PCP.riddleByChapter(74).key,'keldeo');
assert.match(PCP.riddleCard(PCP.riddleByKey('landorus'),{open:true}),/土地云/);
assert.match(PCP.riddleCard(PCP.riddleByLegend(486),{open:true}),/雷吉奇卡斯/);

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const dir='chrome';
    const page=await browser.newPage({viewport:{width:320,height:750},timezoneId:'Asia/Shanghai'});
    page.setDefaultTimeout(12000);
    const errs=[];page.on('pageerror',e=>errs.push(e.message));
    await page.route('**/*',r=>{
      const a=new URL(r.request().url());
      if(a.pathname==='/app.js'){
        const code=fs.readFileSync(dir+'/app.js','utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={visit185:key=>{TAB=key;render()},setSnap,render,');
        return r.fulfill({contentType:'text/javascript',body:code});
      }
      return a.origin==='http://localhost'&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync(dir+a.pathname)&&a.pathname!=='/'?r.fulfill({path:dir+a.pathname}):r.abort();
    });
    await page.addInitScript(()=>{
      Date.now=()=>Date.parse('2026-12-16T04:00:00Z');
      const memory={};
      window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:window.testVersion}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    });
    await page.addInitScript(v=>{window.testVersion=v},JSON.parse(fs.readFileSync(dir+'/manifest.json')).version);
    await page.goto('http://localhost/planner.html');
    await page.evaluate(()=>{
      const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
      for(const id of [64602,72571,74451,484,483,382,409])mons.push({id,uid:100+id,level:100,rank:5,shiny:true});
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
      Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
      PCP_APP.setSnap(s,'样例');
    });
    await page.waitForSelector('#tabs .hitech319');
    const home=await page.locator('#tabs').innerText();
    assert.match(home,/毕业最优解/);
    assert.match(home,/闪光狙击/);
    await page.locator('[data-t="best"]').first().click();
    await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('毕业最优解'));
    const hub=await page.locator('#main').innerText();
    for(const label of ['地下通道','糖果工厂','对战塔','巨人洞窟','超级团体战','传说首领'])assert.match(hub,new RegExp(label));
    await page.locator('[data-fold="hub-ug"]').evaluate(el=>{el.open=true});
    assert.match(await page.locator('#main').innerText(),/地下通道 · 毕业最优解/);
    for(const key of ['ug','candy','tower','bloc','raids','bosses','giant']){
      await page.evaluate(k=>PCP_APP.visit185(k),key);
      await page.waitForFunction(()=>{const el=document.querySelector('#main');return el&&!el.querySelector('.busy')&&el.textContent.trim().length>8});
      const text=await page.locator('#main').innerText();
      assert.ok(text.trim().length>8,key);
      assert.doesNotMatch(text,/这一页算的时候出错了/);
    }
    await page.evaluate(()=>PCP_APP.visit185('ug'));
    await page.waitForSelector('[data-grad="ug"][data-grad-mode="grad"]');
    await page.locator('[data-grad="ug"][data-grad-mode="grad"]').click();
    await page.waitForFunction(()=>document.querySelector('[data-ug-grad]'));
    await page.evaluate(()=>PCP_APP.visit185('wild'));
    await page.waitForSelector('[data-wait-verdict]');
    const verdict=await page.locator('[data-wait-verdict]').innerText();
    assert.match(verdict,/建议(现在抓|等 [12] 小时)/);
    assert.match(verdict,/晚 1 小时/);
    assert.match(verdict,/晚 2 小时/);
    await page.locator('[data-hour312="1"]').click();
    assert.equal(await page.locator('[data-hour312="1"]').getAttribute('aria-pressed'),'true');
    const tabsPos=await page.locator('#tabs .hitech319').evaluate(el=>{
      const buttons=[...el.querySelectorAll('button')];
      return {count:buttons.length,same:buttons.every(b=>Math.round(b.getBoundingClientRect().top)===Math.round(buttons[0].getBoundingClientRect().top))};
    });
    assert.equal(tabsPos.count,14);
    assert.deepEqual(errs,[]);
    await page.close();

    const game=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
    const gerr=[];game.on('pageerror',e=>gerr.push(e.message));
    await game.route('**/*',r=>{
      const p=new URL(r.request().url()).pathname;
      if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map" class="active"><div class="mp-row sel" data-ch="36">沙漠遗迹</div></div></body>'});
      return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
    });
    await game.goto('http://localhost/');
    await game.evaluate(manifest=>{
      const store={},listeners=[];
      window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>manifest,sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
          Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
        }}}};
      const team=[308,4,7,12,15,25];
      const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
      window.state={trainer:{id:14,since:8},adv:{chapter:36,unlocked:40,nodes:[],node:0},
        mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,road:team,stats:{battles:100,wins:90},wildN:20,
        under:{day,extra:3,sent:2,used:{},slots:[]}};
      window.save=()=>{localStorage.setItem('gachamon-save-v1',JSON.stringify(state));window.dispatchEvent(new Event('storage'))};
      save();
    },require('../chrome/manifest.json'));
    for(const f of require('../chrome/manifest.json').content_scripts[0].js)await game.addScriptTag({path:'chrome/'+f});
    await game.waitForSelector('[data-pcp=minbar]',{timeout:12000,state:'attached'});
    await game.waitForFunction(()=>{const el=document.querySelector('[data-pcp=minbar]');return el&&getComputedStyle(el).display!=='none'});
    const top=game.locator('[data-pcp=hud-top]');
    assert(await top.count());
    assert(await top.locator('[data-pcp=hud-lights]').count());
    const lights=await top.locator('[data-pcp=hud-lights]').boundingBox();
    const clock=await top.locator('[data-pcp=clock]').boundingBox();
    assert(lights&&clock&&Math.abs(lights.y-clock.y)<18,'window lights should sit on the top HUD row');
    assert.equal(await game.locator('[data-pcp=minbar]').getAttribute('data-compact'),'1');
    await game.locator('#screen-map .mp-row').evaluate(el=>el.click());
    await game.waitForSelector('[data-pcp=riddle][data-riddle=regirock]',{timeout:8000});
    const riddle=await game.locator('[data-pcp=riddle]').innerText();
    assert.match(riddle,/格斗/);
    const look=await game.evaluate(()=>{
      const hud=getComputedStyle(document.querySelector('[data-pcp=minbar]'));
      const card=getComputedStyle(document.querySelector('[data-pcp=riddle]'));
      return {hudRadius:hud.borderRadius,riddleRadius:card.borderRadius,riddleBg:card.backgroundColor,riddleBorder:card.borderTopColor};
    });
    assert.ok(parseFloat(look.hudRadius)>=12,look.hudRadius);
    assert.ok(parseFloat(look.riddleRadius)>=12,look.riddleRadius);
    assert.notEqual(look.riddleBg,'rgba(0, 0, 0, 0)');
    assert.deepEqual(gerr,[]);
    await game.close();
  }finally{await browser.close()}
  console.log('PASS ui316 hub, toggles, wait verdict, HUD lights, riddle');
})().catch(e=>{console.error(e);process.exitCode=1});
