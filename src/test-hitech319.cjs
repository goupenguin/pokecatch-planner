'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const dir='chrome';
    const page=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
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
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
      Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5,'rare-candy':12}});
      PCP_APP.setSnap(s,'样例');
    });
    await page.waitForSelector('#tabs .hitech319');
    const labels=await page.locator('#tabs .hitech319 button').evaluateAll(bs=>bs.map(b=>b.textContent.trim()));
    assert.deepEqual(labels,['配队','培养','闪光狙击','好友','其他']);
    assert.equal(await page.locator('#tabs .main-tabs,#tabs .subtabs,[data-find218],[data-today2112]').count(),0);
    const wrap=await page.locator('#tabs .hitech319').evaluate(el=>{
      const buttons=[...el.querySelectorAll('button')];
      const tops=buttons.map(b=>Math.round(b.getBoundingClientRect().top));
      return {same:tops.every(t=>t===tops[0]),overflow:el.scrollWidth>el.clientWidth+1,width:innerWidth};
    });
    assert.equal(wrap.same,true);
    assert.equal(wrap.overflow,false);
    await page.locator('#tabs [data-hitech=train]').click();
    await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('智能糖线')||document.querySelector('#main')?.innerText.includes('先培养谁'));
    await page.locator('#tabs [data-hitech=shiny]').click();
    await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('闪光')||document.querySelector('[data-wait-verdict]'));
    assert.doesNotMatch(await page.locator('#main').innerText(),/超级石图鉴/);
    await page.locator('#tabs [data-hitech=other]').click();
    await page.waitForSelector('[data-legacy319]');
    assert.match(await page.locator('[data-legacy319]').innerText(),/旧版规划器/);
    await page.locator('#tabs [data-hitech=team]').click();
    await page.waitForSelector('.switch319');
    const modes=await page.locator('.switch319 button').evaluateAll(bs=>bs.map(b=>b.textContent.trim()));
    assert.ok(modes.includes('首领')&&modes.includes('团战')&&modes.includes('联盟')&&modes.includes('毕业'));
    assert.deepEqual(errs,[]);
    await page.close();

    const game=await browser.newPage({viewport:{width:390,height:800},timezoneId:'Asia/Shanghai'});
    const gerr=[];game.on('pageerror',e=>gerr.push(e.message));
    await game.route('**/*',r=>{
      const p=new URL(r.request().url()).pathname;
      if(p==='/')return r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><style>html,body{margin:0;height:100%} .screen{display:none;min-height:640px;position:relative} .screen.active{display:block}</style></head><body>
        <aside id="side"><nav id="tabs">
          <button data-screen="adventure" class="active"><span class="l">冒险</span></button>
          <button data-screen="map"><span class="l">进度</span></button>
          <button data-screen="team"><span class="l">队伍</span></button>
          <button data-screen="gems"><span class="l">超级石</span></button>
          <button data-screen="friends"><span class="l">好友</span></button>
        </nav></aside>
        <main>
          <section class="screen active" id="screen-adventure"></section>
          <section class="screen" id="screen-map"><div class="mp-row sel" data-ch="83">巨人洞窟</div></section>
          <section class="screen" id="screen-team"><div id="team-slots"></div></section>
          <section class="screen" id="screen-gems"><div id="gems-root"></div></section>
          <section class="screen" id="screen-friends"><div id="friends-root">好友列表</div></section>
          <section class="screen" id="screen-underground"><div id="ug-root"></div></section>
          <section class="screen" id="screen-raid"><div id="raid-root"><div class="cr-hero">糖果工厂</div></div></section>
          <section class="screen" id="screen-casino"></section>
          <section class="screen" id="screen-pension"><div class="pen-panel"></div></section>
          <section class="screen" id="screen-trade"><div id="trade-root"></div></section>
        </main>
        <div id="modal-root"><div class="mon-modal"><div class="mon-card"><div class="dc-sec dc-xp"><div class="dc-candies"></div></div></div></div></div>
        <div id="evt-pick" class="open"><div class="evt-pick">选队</div></div>
      </body></html>`});
      return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
    });
    await game.addInitScript(()=>{
      const store={};
      window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.0.19'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
      window.__pcpTestStore=store;
    });
    await game.goto('http://localhost/');
    await game.evaluate(()=>{
      document.getElementById('tabs').addEventListener('click',e=>{
        const btn=e.target.closest('[data-screen]');if(!btn)return;
        document.querySelectorAll('#tabs [data-screen]').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+btn.dataset.screen));
      });
    });
    for(const f of require('../chrome/manifest.json').content_scripts[0].js)await game.addScriptTag({path:'chrome/'+f});
    await game.waitForFunction(()=>document.querySelector('[data-screen=friends] .l')?.textContent==='高科技',null,{timeout:12000});
    await game.evaluate(()=>{
      const mons=[445,149,373,376,530,385].map((id,j)=>({id,uid:j+1,level:47+j,rank:1}));
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
      window.__pcpTestStore.pcpSnap=s;
    });
    await game.locator('[data-screen=friends]').click();
    await game.waitForSelector('#screen-friends.active iframe[data-pcp=panel]',{timeout:12000});
    assert.equal(await game.locator('#friends-root').evaluate(el=>el.hidden||getComputedStyle(el).display==='none'||el.hidden===true),true);
    await game.evaluate(()=>{
      document.querySelector('#screen-friends').classList.add('active');
      document.querySelector('#screen-map').classList.add('active');
      document.querySelector('#screen-gems').classList.add('active');
      document.querySelector('#screen-underground').classList.add('active');
    });
    await game.waitForSelector('[data-pcp=candy319]',{timeout:8000});
    await game.waitForSelector('[data-pcp=map319]',{timeout:8000});
    await game.waitForSelector('[data-pcp=mega319]',{timeout:8000});
    await game.waitForSelector('[data-pcp=ug319]',{timeout:8000});
    await game.waitForSelector('[data-pcp=pick319]',{timeout:8000});
    assert.deepEqual(gerr,[]);
    await game.close();
  }finally{await browser.close()}
  console.log('PASS hitech319 five tabs, friends takeover, native helpers');
})().catch(e=>{console.error(e);process.exitCode=1});
