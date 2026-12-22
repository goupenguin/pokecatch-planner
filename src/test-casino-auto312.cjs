'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
const ROOT=path.resolve(__dirname,'..');

function casinoHtml(){
  return `<!doctype html><html><body>
    <div id="app"><aside class="side" id="side"><nav class="side-nav" id="tabs">
      <button data-screen="adventure" class="active"><span class="l">冒险</span></button>
      <button data-screen="casino"><span class="l">游戏城</span></button>
      <button data-screen="friends"><span class="l">好友</span></button>
      <button data-screen="shop"><span class="l">商店</span></button>
    </nav></aside>
    <main>
      <section class="screen active" id="screen-adventure"></section>
      <section class="screen" id="screen-casino" data-tab="slots">
        <div class="map-region cs-frame">
          <div class="cs-body" id="cs-root">
            <div class="seg cs-tabs">
              <button data-cs-tab="slots" class="on">老虎机</button>
              <button data-cs-tab="pachi">弹珠</button>
            </div>
            <div class="cs-stagebox">
              <div class="cs-slots">
                <button class="cs-auto" aria-pressed="false">自动</button>
                <button class="cs-mult">×1</button>
                <button class="cs-start"><small class="cs-betv">2500</small>启动</button>
                <div class="cs-reels">
                  <div class="cs-strip" style="transform:translateY(0px)"></div>
                  <div class="cs-strip" style="transform:translateY(0px)"></div>
                  <div class="cs-strip" style="transform:translateY(0px)"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="zone-panel cs-side"><div class="zone-box cs-gains"></div></div>
        </div>
      </section>
      <section class="screen" id="screen-friends"><div id="friends-root">好友列表</div></section>
      <section class="screen" id="screen-shop"></section>
    </main></div>
    <div id="modal-root"></div>
  </body></html>`;
}

async function boot(browser){
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.pathname==='/'||u.pathname==='/index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:casinoHtml()});
    const p=u.pathname.replace(/^\//,'');
    if(/^(data\/)?[\w.-]+$/.test(p)&&fs.existsSync(path.join(ROOT,'chrome',p)))return r.fulfill({path:path.join(ROOT,'chrome',p)});
    return r.abort();
  });
  await page.addInitScript(()=>{
    const store={};
    window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.1.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  });
  await page.goto('http://localhost/');
  await page.evaluate(()=>{
    document.querySelectorAll('#tabs [data-screen]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        document.querySelectorAll('#tabs [data-screen]').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+btn.dataset.screen));
      });
    });
    const team=[308,4,7,12,15,25];
    const s=window.state={trainer:{id:45,since:123},adv:{chapter:52,unlocked:101,nodes:[{name:'Route 204',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{},wildN:100,elite:{},money:2500000,casino:{n:{sq:{}}},items:{coin:11}};
    window.clicks=0;
    window.save=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
    const screen=document.getElementById('screen-casino');
    const b=screen.querySelector('.cs-start'),m=screen.querySelector('.cs-mult'),ms=[1,5,10,50,100,250];
    let i=0;
    m.onclick=()=>{i=(i+1)%6;m.textContent='×'+ms[i];b.querySelector('.cs-betv').textContent=String(2500*ms[i]);};
    b.onclick=()=>{
      const k=ms[i]+'x3',sq=state.casino.n.sq,n=sq[k]||0;
      state.money-=2500*ms[i];
      state.items.coin+=PCP.slotWin164({seed:state.trainer},ms[i],n);
      sq[k]=n+1;clicks++;save();
      m.disabled=true;
      setTimeout(()=>{m.disabled=false;save();window.dispatchEvent(new Event('pcp-save-ready'));},40);
    };
    window.bindCasino=()=>{
      const b2=screen.querySelector('.cs-start'),m2=screen.querySelector('.cs-mult'),ms=[1,5,10,50,100,250];
      m2.onclick=()=>{
        const idx=ms.indexOf(Number(String(m2.textContent).replace(/[^0-9]/g,'')));
        const next=ms[((idx<0?0:idx)+1)%6];
        m2.textContent='×'+next;b2.querySelector('.cs-betv').textContent=String(2500*next);
      };
      b2.onclick=()=>{
        const mult=Number(String(m2.textContent).replace(/[^0-9]/g,''))||1;
        const k=mult+'x3',sq=state.casino.n.sq,n=sq[k]||0;
        state.money-=2500*mult;
        state.items.coin+=PCP.slotWin164({seed:state.trainer},mult,n);
        sq[k]=n+1;clicks++;save();
        m2.disabled=true;
        setTimeout(()=>{m2.disabled=false;save();window.dispatchEvent(new Event('pcp-save-ready'));},40);
      };
    };
    window.remountCasino=()=>{
      const root=screen.querySelector('#cs-root');
      const clone=root.cloneNode(true);
      clone.querySelector('[data-strip166]')?.remove();
      clone.querySelector('[data-pcp]')?.remove();
      const mult=clone.querySelector('.cs-mult'),bet=clone.querySelector('.cs-betv');
      if(mult){mult.disabled=false;mult.textContent='×1';}
      if(bet)bet.textContent='2500';
      root.replaceWith(clone);
      window.bindCasino();
    };
    window.bindCasino();
    save();
  });
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
  await page.waitForSelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h');
  return {page,errors};
}

async function openCasino(page){
  await page.locator('#tabs [data-screen=casino]').click();
  await page.waitForSelector('[data-fast166]',{timeout:12000});
}

async function openHitech(page){
  await page.evaluate(()=>{
    const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
    if(grp&&!grp.classList.contains('open')&&!grp.classList.contains('sheet'))grp.querySelector('.nav-grp-h')?.click();
  });
  await page.locator('#tabs [data-pcp-nav="daily"]').click();
  await page.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]');
}

(async()=>{
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    const {page,errors}=await boot(browser);
    await openCasino(page);
    assert.equal(await page.locator('[data-fast166]').innerText(),'一键摇老虎机');
    assert.equal(await page.evaluate(()=>window.__pcpIsOpen?.()),false);
    await page.locator('[data-pct166]').click();
    assert.match(await page.locator('[data-pct166]').innerText(),/预算 10%/);
    await page.locator('[data-pct166]').click();
    await page.locator('[data-pct166]').click();
    await page.locator('[data-pct166]').click();
    assert.match(await page.locator('[data-pct166]').innerText(),/预算 100%/);

    await page.click('[data-fast166]');
    await page.waitForFunction(()=>window.clicks>=1,null,{timeout:8000});
    assert.match(await page.locator('[data-fast166]').innerText(),/停止/);
    await page.click('[data-fast166]');
    await page.waitForFunction(()=>/已停止|一键摇老虎机/.test(document.querySelector('[data-fast166]')?.innerText||''),null,{timeout:8000});
    const stopped=await page.evaluate(()=>window.clicks);
    await page.waitForTimeout(900);
    assert.equal(await page.evaluate(()=>window.clicks),stopped,'stop must halt further spins');

    await openHitech(page);
    assert.equal(await page.evaluate(()=>window.__pcpIsOpen?.()),true);
    await openCasino(page);
    const afterLeave=await page.evaluate(()=>({
      open:window.__pcpIsOpen?.(),
      iframe:!!document.querySelector('iframe[data-pcp=panel]'),
      hitech:document.getElementById('screen-hitech')?.classList.contains('active'),
      casino:document.getElementById('screen-casino')?.classList.contains('active'),
      btn:document.querySelector('[data-fast166]')?.textContent||''
    }));
    assert.equal(afterLeave.open,false,'leaving 高科技 must close the native planner');
    assert.equal(afterLeave.iframe,false);
    assert.equal(afterLeave.hitech,false);
    assert.equal(afterLeave.casino,true);
    assert.equal(afterLeave.btn,'一键摇老虎机');

    const before=await page.evaluate(()=>window.clicks);
    await page.click('[data-fast166]');
    await page.waitForFunction(n=>window.clicks>n,before,{timeout:8000});
    const result=await page.locator('[data-result166]').innerText();
    assert.doesNotMatch(result,/已让出操作/);
    await page.click('[data-fast166]');
    await page.waitForFunction(()=>/已停止|一键摇老虎机/.test(document.querySelector('[data-fast166]')?.innerText||''),null,{timeout:8000});
    await page.waitForTimeout(400);

    await page.evaluate(()=>window.remountCasino());
    await page.waitForFunction(()=>{
      const btn=document.querySelector('[data-fast166]');
      return !!(btn&&btn.isConnected&&typeof btn.onclick==='function'&&/一键摇老虎机/.test(btn.innerText||'')&&!btn.disabled);
    },null,{timeout:8000});
    assert.equal(await page.locator('[data-fast166]').innerText(),'一键摇老虎机');
    const remountBefore=await page.evaluate(()=>window.clicks);
    await page.click('[data-fast166]');
    await page.waitForFunction(n=>window.clicks>n,remountBefore,{timeout:8000});
    await page.click('[data-fast166]');

    await page.evaluate(()=>{
      document.querySelector('#screen-casino').dataset.tab='pachi';
      document.querySelector('#screen-casino').classList.remove('active');
      document.querySelector('#screen-adventure').classList.add('active');
    });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-fast166]').count(),0);

    const hud=await page.evaluate(()=>{
      const bar=document.querySelector('[data-pcp=minbar]');
      return {hidden:window.__pcpHudHidden?.(),display:bar?getComputedStyle(bar).display:'',friends:document.querySelector('#tabs > [data-screen=friends] .l')?.textContent||''};
    });
    assert.equal(hud.hidden,false);
    assert.equal(hud.friends,'好友');
    assert.equal(await page.locator('#tabs .nav-grp[data-grp="hitech"] [data-pcp-nav]').count(),6);
    assert.deepEqual(errors,[]);
    console.log('PASS casino auto slot 3.1.2: button, budget, stop, hitech return, remount, HUD');
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
