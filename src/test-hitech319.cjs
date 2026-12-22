'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path'),https=require('https');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
function get(url){
  return new Promise((resolve,reject)=>{
    https.get(url,res=>{
      if(res.statusCode>=300&&res.statusCode<400&&res.headers.location)return get(res.headers.location).then(resolve,reject);
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error',reject);
  });
}
(async()=>{
  const bundlePath=['/tmp/pokecatch-bundle/app.033642135f.js','/tmp/pokecatch-bundle/app.2f61b064ef.js','/tmp/pokecatch-bundle/app.34dfb8a4eb.js'].find(p=>fs.existsSync(p));
  const cssPath=['/tmp/pokecatch-bundle/app.55b3d82dd5.css'].find(p=>fs.existsSync(p));
  const bundle=bundlePath?fs.readFileSync(bundlePath,'utf8'):await get('https://pokecatch-online.app/bundle/app.033642135f.js');
  const css=cssPath?fs.readFileSync(cssPath,'utf8'):await get('https://pokecatch-online.app/bundle/app.55b3d82dd5.css');
  assert.match(bundle,/pc-nav-open/);
  assert.match(bundle,/nav-grp-h/);
  assert.match(css,/\.nav-grp-in/);
  for(const id of ['gems-root','ug-root','raid-root','trade-root','team-slots','friends-root','screen-'])assert.ok(bundle.includes(id),id+' missing in real bundle');
  assert.ok(bundle.includes('screen-')&&(bundle.includes('screen-"+"')||bundle.includes("screen-'+")||bundle.includes('screen-${')||bundle.includes('"gems"')),'screen ids are screen- plus name');
  for(const name of ['team','map','pension','underground','casino','raid','gems','trade','friends'])assert.ok(bundle.includes('"'+name+'"')||bundle.includes("'"+name+"'")||bundle.includes(name+'-root')||bundle.includes('screen-'+name),name);
  assert.match(css,/@media \(max-width: 640px\)/);
  assert.match(css,/@media \(min-width: 641px\)/);
  assert.match(css,/#app\{display:grid;grid-template-columns:248px/);
  assert.match(css,/@media \(max-width: 640px\)\{#app\{display:block\}/);

  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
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
    assert.deepEqual(labels,['闪光狙击','超级石','培养规划','战斗配队','日常工具','设置与原版']);
    assert.equal(await page.locator('#tabs .main-tabs,#tabs .subtabs,[data-find218],[data-today2112]').count(),0);
    await page.locator('#tabs [data-hitech=plan]').click();
    await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('先培养谁'));
    await page.locator('#tabs [data-hitech=wild]').click();
    await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('闪光')||document.querySelector('[data-wait-verdict]'));
    await page.locator('#tabs [data-hitech=other]').click();
    await page.waitForSelector('[data-legacy319]');
    await page.waitForSelector('[data-game-ui320]');
    assert.match(await page.locator('[data-legacy319]').innerText(),/经典原版|旧版规划器/);
    assert.match(await page.locator('[data-game-ui320]').innerText(),/平板/);
    for(const key of 'wild bosses raids league story best lv giant farm box ug candy bloc tower mega dex breed trade casino home gain rem'.split(' ')){
      await page.evaluate(k=>PCP_APP.visit185(k),key);
      await page.waitForFunction(()=>{const el=document.querySelector('#main');return el&&!el.querySelector('.busy')&&el.textContent.trim().length>8});
      const text=await page.locator('#main').innerText();
      assert.ok(text.trim().length>8,key);
      assert.doesNotMatch(text,/这一页算的时候出错了/);
    }
    assert.deepEqual(errs,[]);
    await page.close();

    const game=await browser.newPage({viewport:{width:390,height:800},timezoneId:'Asia/Shanghai'});
    const gerr=[];game.on('pageerror',e=>gerr.push(e.message));
    await game.route('**/*',r=>{
      const p=new URL(r.request().url()).pathname;
      if(p==='/')return r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;height:100%}
        #app{display:grid;grid-template-columns:248px minmax(0,1fr)}
        .side{display:block}
        @media (max-width: 640px){#app{display:block}.side{position:fixed;bottom:0;left:0;right:0}}
        @media (min-width: 641px){#app{display:grid}}
        .screen{display:none;min-height:640px;position:relative} .screen.active{display:block}
        #team-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
        #team-slots .slot{min-height:54px;border:1px solid #333a52;border-radius:10px}
      </style></head><body>
        <div id="app"><aside class="side" id="side"><nav class="side-nav" id="tabs">
          <button data-screen="adventure" class="active"><span class="ic"></span><span class="l">冒险</span></button>
          <button data-screen="map"><span class="ic"></span><span class="l">进度</span></button>
          <button data-screen="team"><span class="ic"></span><span class="l">队伍</span></button>
          <button data-screen="gems"><span class="ic"></span><span class="l">超级石</span></button>
          <div class="nav-grp" data-grp="collection"><button class="nav-grp-h" type="button" aria-expanded="false"><span class="ic"></span><span class="l">收藏</span><span class="nav-chev"></span></button><div class="nav-grp-in" inert><div><span class="nav-grp-t">收藏</span><button data-screen="pokedex"><span class="l">图鉴</span></button></div></div></div>
          <button data-screen="friends"><span class="ic"></span><span class="l">好友</span></button>
        </nav></aside>
        <main>
          <section class="screen active" id="screen-adventure"><div class="lz-team"><button class="lz-mons" data-lz-team="150" data-lz-tier="1">超梦</button></div></section>
          <section class="screen" id="screen-map"><div class="mp-row sel" data-ch="83">巨人洞窟</div><div class="lz-team"><button class="lz-mons" data-lg-team="johto">联盟</button></div></section>
          <section class="screen" id="screen-team"><div id="team-slots"><div class="slot" data-uid="1">1</div><div class="slot" data-uid="2">2</div><div class="slot" data-uid="3">3</div><div class="slot" data-uid="4">4</div><div class="slot" data-uid="5">5</div><div class="slot" data-uid="6">6</div></div><div id="pc-grid"><div class="pc-cell" data-uid="1"></div></div></section>
          <section class="screen" id="screen-event"><div id="event-root">活动</div></section>
          <section class="screen" id="screen-gems"><div id="gems-root"></div></section>
          <section class="screen" id="screen-friends"><div id="friends-root">好友列表</div></section>
          <section class="screen" id="screen-underground"><div id="ug-root"></div></section>
          <section class="screen" id="screen-raid"><div id="raid-root"><button class="rh-hb walk" data-raid-draw>团战</button><div class="cr-hero"><span class="type" data-type="fire">火</span>糖果工厂</div><div class="bb-boss" data-boss="71">方块</div><div id="tower-root" class="tw-body"><div class="tw-card">对战塔</div></div></div></section>
          <section class="screen" id="screen-tower"><div id="tower-root" class="tw-body"><div class="tw-card">对战塔</div></div></section>
          <section class="screen" id="screen-casino"></section>
          <section class="screen" id="screen-pension"><div class="pen-panel"></div></section>
          <section class="screen" id="screen-trade"><div id="trade-root"></div></section>
        </main></div>
        <div id="modal-root"><div class="mon-modal"><div class="mon-card"><div class="dc-hero"><span class="rk-n">I</span></div><div class="dc-sec dc-xp"><div class="dc-candies"></div></div></div></div></div>
        <div id="evt-pick" class="open"><div class="map-head" id="evt-pick-head"><span class="evt-leg"><div class="sprbox"><img data-id="150" alt=""></div></span><h2>超梦</h2></div><div class="evt-pick">选队</div></div>
      </body></html>`});
      return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
    });
    await game.addInitScript(()=>{
      const store={};
      window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.0.20'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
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
    await game.waitForSelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h',{timeout:12000});
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h .l').evaluate(el=>el.textContent),'高科技');
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-chev').count(),1);
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-in').count(),1);
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-t').evaluate(el=>el.textContent),'高科技');
    assert.equal(await game.locator('#tabs > [data-screen=friends] .l').evaluate(el=>el.textContent),'好友');
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] [data-screen=friends]').count(),0);
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] [data-pcp-nav]').count(),6);
    assert.equal(await game.locator('#tabs > [data-pcp-hud]').count(),1);
    assert.equal(await game.locator('#tabs > [data-pcp-hud]').evaluate(el=>el.nextElementSibling?.dataset?.grp),'hitech');
    assert.equal(await game.locator('#screen-hitech').count(),1);
    await game.evaluate(()=>{
      const weak=[10,13,16,19,21,23].map((id,j)=>({i:id,u:j+1,l:8+j,r:0}));
      const strong=[248,376,530,212,68,6,9,3,130].map((id,j)=>({i:id,u:20+j,l:100,r:5}));
      const carry=[{i:149,u:40,l:100,r:5,s:1,w:'box'},{i:73841,u:41,l:42,r:2,s:1,w:'box'}];
      const away={i:445,u:50,l:95,r:5,w:'ug'};
      const mons=weak.concat(strong,carry,[away,{i:25,u:9,l:20,r:0,w:'pension'},{i:25,u:10,l:18,r:0,w:'box'}]);
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons:mons.map(m=>({id:m.i,uid:m.u,level:m.l,rank:m.r,shiny:!!m.s})),team:[1,2,3,4,5,6],mega:{g:{venusaurite:1},s:{}},elite:{},wildN:100},{});
      s.mons=mons;s.team=[1,2,3,4,5,6];
      s.seed={since:111,id:27};
      s.money=80000;
      s.casino={coins:20,sq:{},gauge:0,mys:0,push:{k:0,mc:0,gg:0}};
      s.under={extra:3,sent:2,slots:[],day:PCP.ugDate(),next:['flooded','dark'],best:40,used:{},regionBlocked:[],gems:{}};
      s.dexCaught=[25,445,149];
      s.dexShiny=[149];
      s.mega={g:{venusaurite:1},s:{}};
      s.eggs=[{id:172,hatchAt:Date.now()+600000}];
      s.story={unlocked:101,chapter:1,badges:[]};
      s.league89={tiers:{johto:0,kanto:2},active:null};
      window.__pcpTestStore.pcpSnap=s;
      window.__pcpCurrentTeam='绿毛虫';
    });
    await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').click();
    await game.waitForFunction(()=>document.querySelector('#tabs .nav-grp[data-grp="hitech"]')?.classList.contains('sheet'));
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').getAttribute('aria-expanded'),'true');
    await game.locator('#screen-adventure').click({position:{x:20,y:20}});
    await game.waitForFunction(()=>!document.querySelector('#tabs .nav-grp[data-grp="hitech"]')?.classList.contains('sheet'));
    await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').click();
    await game.locator('#tabs [data-pcp-nav=wild]').click();
    await game.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]',{timeout:12000});
    await game.waitForFunction(()=>!document.querySelector('#tabs .nav-grp[data-grp="hitech"]')?.classList.contains('sheet'));
    assert.equal(await game.locator('#screen-friends.active').count(),0);
    assert.equal(await game.locator('#friends-root').evaluate(el=>el.hidden),false);
    assert.equal(await game.locator('[data-pcp=game-ui320]').count(),0);
    const frame=game.frameLocator('#screen-hitech iframe[data-pcp=panel]');
    const planner=game.frames().find(f=>f.url().includes('planner.html'));
    await planner.waitForFunction(()=>window.PCP_APP&&window.PCP);
    await planner.evaluate(()=>{
      const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
      Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5,'rare-candy':12}});
      PCP_APP.setSnap(s,'样例');
    });
    await planner.evaluate(()=>window.postMessage({pcp:'jump',to:'wild'},'*'));
    await frame.locator('#main[data-page="wild"]').waitFor({timeout:12000});
    assert.equal(await frame.locator('#tabs .hitech319').count(),0);
    await game.locator('#tabs [data-screen=friends]').click();
    await game.waitForFunction(()=>document.getElementById('screen-friends')?.classList.contains('active'));
    await game.waitForFunction(()=>!document.getElementById('screen-hitech')?.classList.contains('active'));
    assert.equal(await game.locator('#friends-root').evaluate(el=>el.hidden||getComputedStyle(el).display==='none'),false);
    assert.match(await game.locator('#friends-root').innerText(),/好友列表/);
    assert.equal(await game.locator('#screen-friends iframe[data-pcp=panel]').count(),0);
    await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').click();
    await game.locator('#tabs [data-pcp-nav=other]').click();
    await frame.locator('[data-game-ui320]').waitFor({timeout:12000});
    await frame.locator('[data-game-zoom="10"]').click();
    await game.waitForFunction(()=>document.documentElement.dataset.pcpZoom==='110');
    await frame.locator('[data-game-zoom="0"]').click();
    await game.waitForFunction(()=>document.documentElement.dataset.pcpZoom==='100');
    const phoneDisplay=await game.evaluate(()=>getComputedStyle(document.getElementById('app')).display);
    assert.equal(phoneDisplay,'block');
    await frame.locator('[data-game-layout=tablet]').click();
    await game.waitForFunction(()=>document.documentElement.dataset.pcpLayout==='tablet');
    const tabletDisplay=await game.evaluate(()=>getComputedStyle(document.getElementById('app')).display);
    assert.equal(tabletDisplay,'grid');
    await game.waitForFunction(()=>document.querySelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h')?.getAttribute('aria-expanded')!=null);
    await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').click();
    await game.waitForFunction(()=>document.querySelector('#tabs .nav-grp[data-grp="hitech"]')?.classList.contains('open'));
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').getAttribute('aria-expanded'),'true');
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-in').evaluate(el=>el.inert),false);
    await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h').click();
    await game.waitForFunction(()=>!document.querySelector('#tabs .nav-grp[data-grp="hitech"]')?.classList.contains('open'));
    assert.equal(await game.locator('#tabs .nav-grp[data-grp="hitech"] .nav-grp-in').evaluate(el=>el.inert),true);
    await frame.locator('[data-game-layout=phone]').click();
    await game.waitForFunction(()=>getComputedStyle(document.getElementById('app')).display==='block');
    await game.evaluate(()=>{
      document.querySelector('#screen-hitech')?.classList.remove('active');
      document.querySelector('#screen-friends')?.classList.remove('active');
      document.querySelector('#screen-adventure').classList.add('active');
      document.querySelector('#screen-map').classList.add('active');
      document.querySelector('#screen-gems').classList.add('active');
      document.querySelector('#screen-underground').classList.add('active');
      document.querySelector('#screen-team').classList.add('active');
      document.querySelector('#screen-pension').classList.add('active');
      document.querySelector('#screen-raid').classList.add('active');
      document.querySelector('#screen-tower').classList.add('active');
      document.querySelector('#screen-casino').classList.add('active');
      document.querySelector('#screen-trade').classList.add('active');
    });
    await game.waitForSelector('[data-pcp=candy-green]',{timeout:8000});
    await game.waitForSelector('[data-pcp=map-train320]',{timeout:8000});
    await game.waitForSelector('#screen-team [data-pcp=team-train321]',{timeout:8000});
    await game.waitForSelector('[data-pcp=pension-eta]',{timeout:8000});
    await game.waitForSelector('#evt-pick [data-pcp=prep304]',{timeout:8000});
    await game.waitForSelector('[data-pcp=ug-plan320], [data-pcp-ug-plan]',{timeout:8000});
    await game.waitForFunction(()=>/模拟胜率\s*\d/.test(document.querySelector('#evt-pick [data-pcp=prep304]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/推荐队/.test(document.querySelector('#evt-pick [data-pcp=prep304]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/推荐队/.test(document.querySelector('#screen-adventure [data-pcp=prep304]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/联盟推荐队/.test(document.querySelector('[data-pcp=league-plan320]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/糖厂推荐|推荐队/.test(document.querySelector('[data-pcp=cf224]')?.innerText||'')&&!/计算中/.test(document.querySelector('[data-pcp=cf224]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/推荐队/.test(document.querySelector('[data-pcp=bloc-plan320]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/推荐队|预计/.test(document.querySelector('#screen-tower')?.innerText||'')&&!/计算中/.test(document.querySelector('#screen-tower [data-pcp=tower-advice]')?.innerText||''),null,{timeout:20000});
    await game.waitForFunction(()=>/最佳方案|预计代币/.test(document.querySelector('[data-pcp=casino-helper]')?.innerText||''),null,{timeout:12000});
    const prep=await game.locator('#evt-pick [data-pcp=prep304]').innerText();
    assert.match(prep,/推荐队/);
    assert.match(prep,/模拟胜率\s*\d/);
    assert.doesNotMatch(prep,/推荐队[^\n]*绿毛虫/);
    assert.match(prep,/班基拉斯|巨金怪|波士可多拉|巨钳螳螂|怪力|喷火龙|水箭龟|妙蛙花|暴鲤龙|烈咬陆鲨/);
    const teams=await game.evaluate(()=>{
      const s=window.__pcpTestStore.pcpSnap;
      const sh=PCC.shinyCtx(s);
      const pool=(s.mons||[]).filter(m=>!m.w||m.w==='box'||m.w==='team');
      const ids=bid=>((PCC.bossTeam(bid,pool,sh,6,[],PCC.BOSSRULE.plain)||{}).team||[]).map(x=>(x.m||x).i);
      return {mewtwo:ids(150),zapdos:ids(145)};
    });
    const species=JSON.parse(fs.readFileSync('chrome/data/species.json','utf8')).sp;
    assert.equal(teams.mewtwo.length>0,true);
    assert.notDeepEqual(teams.mewtwo,teams.zapdos);
    for(const id of teams.mewtwo)assert.match(prep,new RegExp(species[id].n));
    for(const id of teams.zapdos.filter(id=>!teams.mewtwo.includes(id)))assert.doesNotMatch(prep,new RegExp(species[id].n));
    assert.equal(await game.locator('#screen-raid [data-pcp=prep304], #screen-raid [data-pcp=raid8]').count(),0);
    assert.doesNotMatch(await game.locator('#screen-raid').innerText(),/团战推荐|首领备战\n推荐队/);
    const elite=await game.locator('#screen-adventure [data-pcp=prep304]').innerText();
    assert.match(elite,/推荐队/);
    assert.match(elite,/模拟胜率\s*\d/);
    const johto=await game.evaluate(async()=>{
      const story=await fetch('/data/story.json').then(r=>r.json());
      const s=window.__pcpTestStore.pcpSnap;
      const gyms=story.chapters.filter(c=>c.league&&c.reg==='johto').flatMap(c=>c.gyms);
      const snap={...s,mons:s.mons.map(m=>({...m,w:(!m.w||m.w==='team'||m.w==='box')?'box':m.w}))};
      return PCC.league89(snap,gyms,1,'johto').team;
    });
    const leagueText=await game.locator('#screen-map [data-pcp=league-plan320]').innerText();
    assert.equal(await game.locator('#screen-map [data-lg-team=johto]').count(),1);
    for(const uid of johto){
      const mon=await game.evaluate(u=>window.__pcpTestStore.pcpSnap.mons.find(x=>String(x.u)===String(u)),uid);
      assert.match(leagueText,new RegExp(species[mon.i].n));
    }
    const ug=await game.locator('[data-pcp=ug-plan320], [data-pcp-ug-plan]').first().innerText();
    assert.match(ug,/推荐派遣|预计/);
    assert.doesNotMatch(ug,/绿毛虫 · 独角虫 · 波波/);
    const body=await game.locator('body').innerText();
    assert.match(body,/智能糖线|规划 · 喂糖/);
    assert.match(body,/还有多久到绿线/);
    assert.equal(await game.locator('#tabs [data-pcp-legacy]').count(),0);
    await game.evaluate(()=>{
      const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
      if(grp&&!grp.classList.contains('sheet')&&!grp.classList.contains('open'))grp.querySelector('.nav-grp-h')?.click();
      document.querySelector('#tabs [data-pcp-nav=other]')?.click();
    });
    await game.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]',{timeout:12000});
    await frame.locator('[data-legacy319]').waitFor({timeout:12000});
    assert.match(await frame.locator('[data-legacy319]').innerText(),/经典原版/);
    assert.equal(await game.locator('#team-slots > [data-pcp], #team-slots > [data-pcp-native-score-list]').count(),0);
    assert.equal(await game.locator('#team-slots > .slot').count(),6);
    const teamCard=await game.locator('#screen-team [data-pcp=team-train321]').evaluate(el=>{
      const slots=document.getElementById('team-slots');
      const text=el.innerText||'';
      const copies=text.split('还有多久到绿线').length-1;
      return {after:el.previousElementSibling===slots,width:el.getBoundingClientRect().width,slotW:slots.getBoundingClientRect().width,copies,score:el.hasAttribute('data-pcp-native-score'),dup:/还有多久到绿线[\s\S]*还有多久到绿线/.test(text)};
    });
    assert.equal(teamCard.after,true);
    assert.equal(teamCard.score,false);
    assert.equal(teamCard.copies,1);
    assert.equal(teamCard.dup,false);
    assert.ok(teamCard.width>=teamCard.slotW-2);
    const greenFold=await game.locator('#screen-team [data-pcp=team-train321]').evaluate(el=>{
      const style=getComputedStyle(el);
      return {
        font:parseFloat(style.fontSize),
        pad:parseFloat(style.paddingTop),
        collapsedRows:el.querySelectorAll('.pcp-row').length,
        summary:el.querySelector('.pcp-sum')?.textContent||'',
        expanded:el.querySelector('[data-pcp-fold]')?.getAttribute('aria-expanded')||''
      };
    });
    assert.ok(greenFold.font<=12.5,'green card font '+greenFold.font);
    assert.ok(greenFold.pad<=8,'green card padding '+greenFold.pad);
    assert.equal(greenFold.collapsedRows,0);
    assert.match(greenFold.summary,/绿线最近|已达绿线|队伍还没同步/);
    assert.equal(greenFold.expanded,'false');
    await game.evaluate(()=>{
      document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
      document.getElementById('screen-team')?.classList.add('active');
      document.querySelector('#screen-team [data-pcp=team-train321] [data-pcp-fold]')?.click();
    });
    const greenOpen=await game.locator('#screen-team [data-pcp=team-train321]').evaluate(el=>{
      const rows=[...el.querySelectorAll('.pcp-row span')].map(n=>n.textContent.trim());
      const names=rows.map(t=>t.split(' ')[0]);
      return {rows,unique:new Set(names).size===names.length,hasEta:rows.some(t=>/约|已达绿线|时间待同步/.test(t)),icons:el.querySelectorAll('.pcp-ico').length,summary:!!el.querySelector('.pcp-sum')};
    });
    assert.equal(greenOpen.summary,false);
    assert.equal(greenOpen.unique,true);
    assert.equal(greenOpen.hasEta,true);
    assert.ok(greenOpen.icons>=1);
    assert.ok(greenOpen.rows.length>=2);
    await game.evaluate(()=>document.querySelector('#screen-team [data-pcp=team-train321] [data-pcp-fold]')?.click());
    assert.equal(await game.locator('#screen-team [data-pcp=team-train321] .pcp-row').count(),0);
    for(const sel of ['[data-pcp=map-train320]','[data-pcp=pension-eta]','[data-pcp=mega-plan320]','[data-pcp=ug-plan320]','[data-pcp=casino-helper]','[data-pcp=market72]','[data-pcp=prep304]','[data-pcp=cf224]','[data-pcp=bloc-plan320]','[data-pcp=tower-advice]','[data-pcp=league-plan320]']){
      const card=game.locator(sel).first();
      if(!await card.count())continue;
      const state=await card.evaluate(el=>{
        const fold=el.querySelector('[data-pcp-fold]');
        const rows=[...el.querySelectorAll('.pcp-row span')].map(n=>n.textContent.trim());
        return {fold:!!fold,open:fold?.getAttribute('aria-expanded')==='true',rows,summary:el.querySelector('.pcp-sum')?.textContent||'',font:parseFloat(getComputedStyle(el).fontSize)};
      });
      assert.ok(state.font<=12.5,sel+' font '+state.font);
      if(state.fold&&!state.open){
        assert.equal(state.rows.length,0,sel+' collapsed still lists rows');
        assert.ok(state.summary.length>0,sel+' missing compact summary');
      }
    }
    const megaCard=game.locator('[data-pcp=mega-plan320], #screen-gems [data-pcp=dexmega]').first();
    if(await megaCard.count()){
      const fold=megaCard.locator('[data-pcp-fold]');
      if(await fold.count()){
        assert.equal(await fold.getAttribute('aria-expanded'),'false');
        await game.evaluate(()=>document.querySelector('[data-pcp=mega-plan320] [data-pcp-fold], #screen-gems [data-pcp] [data-pcp-fold]')?.click());
        await game.waitForFunction(()=>document.querySelector('[data-pcp=mega-plan320] [data-pcp-fold], #screen-gems [data-pcp] [data-pcp-fold]')?.getAttribute('aria-expanded')==='true');
        const megaOpen=await megaCard.evaluate(el=>({
          text:el.innerText,
          rows:[...el.querySelectorAll('.pcp-row span')].map(n=>n.textContent.trim()),
          summary:!!el.querySelector('.pcp-sum')
        }));
        assert.match(megaOpen.text,/缺|超级石|下一/);
        assert.equal(megaOpen.summary,false);
        assert.equal(new Set(megaOpen.rows).size,megaOpen.rows.length);
      }
    }
    assert.equal(await game.locator('[data-pcp=native-train320]').count(),0);
    assert.match(body,/最快练级|巨人洞窟|一拖五/);
    assert.match(body,/超级烈空坐/);
    assert.doesNotMatch(await game.locator('[data-pcp=map-train320]').innerText(),/车头 快龙/);
    assert.match(body,/饲育屋|下一颗蛋|寄养/);
    assert.match(body,/已有普通|缺少/);
    assert.match(body,/缺普通|缺异色|下一颗/);
    assert.match(body,/最佳方案|预计代币|弹珠/);
    assert.match(await game.locator('#screen-tower').innerText(),/推荐队|对战塔推荐|预计/);
    assert.match(body,/推荐/);
    for(const key of ['candy319','map319','mega319','ug319','pick319','team319','breed319','casino319','trade319','boss319','league319','story319','bloc319','candy319b','tower319']){
      assert.equal(await game.locator('[data-pcp='+key+']').count(),0,key);
    }
    assert.equal(await game.locator('[data-pcp=candy-green]').count()<=2,true);
    const pages={wild:'闪光',bosses:'首领',raids:'团战',league:'联盟',story:'主线',best:'毕业',lv:'练级',giant:'巨人',farm:'挂机',box:'宝可梦',ug:'地下',candy:'糖',bloc:'方块',tower:'塔',mega:'超级石',dex:'图鉴',breed:'饲育',trade:'交换',casino:'游戏城',home:'总览',gain:'收获',rem:'设置'};
    for(const [key,hint] of Object.entries(pages)){
      await game.evaluate(k=>{
        const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
        if(grp&&!grp.classList.contains('sheet')&&!grp.classList.contains('open'))grp.querySelector('.nav-grp-h')?.click();
        const map={story:'fight',giant:'daily',farm:'plan',box:'plan',bloc:'fight',dex:'mega',trade:'daily',casino:'daily',gain:'daily',rem:'other',best:'plan',lv:'plan',candy:'fight',ug:'fight',tower:'fight',bosses:'fight',raids:'fight',league:'fight',breed:'daily',home:'daily'};
        const nav=map[k]||k;
        document.querySelector('#tabs [data-pcp-nav="'+nav+'"]')?.click();
      },key);
      await game.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]',{timeout:12000});
      const inner=game.frameLocator('#screen-hitech iframe[data-pcp=panel]');
      await inner.locator('body').waitFor({timeout:12000});
      const pf=game.frames().find(f=>f.url().includes('planner.html'));
      await pf.evaluate(()=>{
        if(document.querySelector('#main')?.innerText.includes('还没有存档数据')&&window.PCP_APP){
          const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
          const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
          Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark'],best:40,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
          PCP_APP.setSnap(s,'样例');
        }
      });
      for(let i=0;i<4;i++){
        await game.evaluate(k=>{
          const fr=document.querySelector('#screen-hitech iframe[data-pcp=panel]');
          fr?.contentWindow?.postMessage({pcp:'jump',to:k},'*');
        },key);
        try{await inner.locator('#main[data-page="'+key+'"]').waitFor({timeout:5000});break}
        catch(err){if(i===3)throw err}
      }
      await inner.locator('#main').waitFor({timeout:12000});
      const text=await inner.locator('#main').innerText();
      assert.ok(text.trim().length>8,key+' empty');
      assert.doesNotMatch(text,/这一页算的时候出错了/);
      assert.ok(hint);
    }
    assert.deepEqual(gerr,[]);
    await game.close();
  }finally{await browser.close()}
  console.log('PASS hitech321 folded nav, all planner pages, native real helpers, zoom and layout');
})().catch(e=>{console.error(e);process.exitCode=1});
