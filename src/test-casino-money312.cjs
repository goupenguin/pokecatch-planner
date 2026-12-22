'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
const ROOT=path.resolve(__dirname,'..');

(async()=>{
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Shanghai'});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.pathname==='/'||u.pathname==='/index.html'){
        return r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html><body>
          <div id="app"><aside class="side" id="side"><nav class="side-nav" id="tabs">
            <button data-screen="adventure" class="active"><span class="l">冒险</span></button>
            <button data-screen="casino"><span class="l">游戏城</span></button>
            <button data-screen="friends"><span class="l">好友</span></button>
          </nav></aside>
          <main>
            <section class="screen active" id="screen-adventure"></section>
            <section class="screen" id="screen-casino" data-tab="slots">
              <div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots" class="on">老虎机</button></div>
              <div class="cs-slots"><button class="cs-auto" aria-pressed="false">自动</button><button class="cs-mult">×1</button>
              <button class="cs-start"><small class="cs-betv">2500</small>启动</button>
              <div class="cs-reels"><div class="cs-strip"></div><div class="cs-strip"></div><div class="cs-strip"></div></div></div></div>
            </section>
            <section class="screen" id="screen-friends"></section>
          </main></div><div id="modal-root"></div></body></html>`});
      }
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
      window.save=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
      const screen=document.getElementById('screen-casino');
      const b=screen.querySelector('.cs-start'),m=screen.querySelector('.cs-mult'),ms=[1,5,10,50,100,250];
      let i=0;
      m.onclick=()=>{i=(i+1)%6;m.textContent='×'+ms[i];b.querySelector('.cs-betv').textContent=String(2500*ms[i]);};
      window.clicks=0;
      b.onclick=()=>{
        const k=ms[i]+'x3',sq=state.casino.n.sq,n=sq[k]||0;
        state.money-=2500*ms[i];
        state.items.coin+=PCP.slotWin164({seed:state.trainer},ms[i],n);
        sq[k]=n+1;clicks++;save();
        m.disabled=true;
        setTimeout(()=>{m.disabled=false;save();window.dispatchEvent(new Event('pcp-save-ready'));},40);
      };
      save();
    });
    const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
    for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
    await page.locator('#tabs [data-screen=casino]').click();
    await page.waitForSelector('[data-fast166]',{timeout:12000});
    const stripVisible=await page.evaluate(()=>{
      const strip=document.querySelector('[data-strip166]');
      const cs=strip&&getComputedStyle(strip);
      return !!(strip&&cs&&cs.display!=='none'&&cs.visibility!=='hidden');
    });
    assert.equal(stripVisible,true,'slot strip must stay visible');

    await page.evaluate(()=>{
      window.state.money+=1800;
      window.state.stats.battles++;
      window.save();
      window.dispatchEvent(new Event('pcp-save-ready'));
    });
    await page.click('[data-fast166]');
    await page.waitForFunction(()=>window.clicks>=1,null,{timeout:8000});
    const notice=await page.locator('[data-result166]').innerText();
    assert.doesNotMatch(notice,/账号、余额或进度有变化|账号或余额已改变/);
    await page.click('[data-fast166]');
    assert.deepEqual(errors,[]);
    console.log('PASS casino start survives background money gain and keeps the slot strip visible');
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
