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
            <button data-screen="team"><span class="l">队伍</span></button>
            <button data-screen="casino"><span class="l">游戏城</span></button>
            <button data-screen="underground"><span class="l">地下</span></button>
            <button data-screen="friends"><span class="l">好友</span></button>
            <button data-screen="shop"><span class="l">商店</span></button>
          </nav></aside>
          <main>
            <section class="screen active" id="screen-adventure"><div class="bag-panel"><button>消耗品</button><button>背包</button></div></section>
            <section class="screen" id="screen-team"><div id="team-slots"><div class="slot">1</div></div></section>
            <section class="screen" id="screen-casino" data-tab="slots"><div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots">老虎机</button></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><small class="cs-betv">2500</small></button><button class="cs-auto" aria-pressed="false"></button></div></div><div class="cs-side"><div class="cs-gains"></div></div></section>
            <section class="screen" id="screen-underground"><div id="ug-root"></div></section>
            <section class="screen" id="screen-friends"><div id="friends-root">好友</div></section>
            <section class="screen" id="screen-shop"></section>
          </main></div>
          <div id="modal-root"></div>
        </body></html>`});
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
      save();
    });
    const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
    for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
    await page.waitForSelector('[data-pcp=minbar]');
    await page.locator('#tabs [data-screen=adventure]').click();
    await page.waitForTimeout(1800);
    const hud=await page.evaluate(()=>{
      const bar=document.querySelector('[data-pcp=minbar]');
      const cs=getComputedStyle(bar);
      const bag=document.querySelector('.bag-panel');
      const br=bar.getBoundingClientRect(), gr=bag.getBoundingClientRect();
      return {bg:cs.backgroundColor,opacity:Number(cs.opacity),overlap:!(br.right<gr.left||br.left>gr.right||br.bottom<gr.top||br.top>gr.bottom)};
    });
    assert.match(hud.bg,/rgb\(\s*14,\s*26,\s*40\s*\)|#0e1a28/i);
    assert.ok(hud.opacity>=0.99,'HUD opacity '+hud.opacity);

    const snap=async()=>page.evaluate(()=>{
      const ids=['adv-green321','team-train321','casino-helper','ug-plan320','map-train320','pension-eta'];
      return {
        cards:ids.map(id=>{
          const el=document.querySelector('[data-pcp="'+id+'"]');
          return el?{id,html:el.innerHTML,hidden:el.hidden,parent:el.parentElement?.id||el.parentElement?.className||''}:null;
        }),
        strip:document.querySelector('[data-strip166]')?.innerHTML||'',
        hud:document.querySelector('[data-pcp=minbar] .pcp-mb-body')?.innerHTML||'',
        skin:document.getElementById('pcp-native-skin321')?.textContent||''
      };
    });

    await page.evaluate(()=>{
      document.querySelectorAll('.screen').forEach(s=>s.classList.add('active'));
    });
    await page.waitForTimeout(2000);
    const before=await snap();
    for(let i=0;i<8;i++){
      await page.evaluate(n=>{
        window.state.stats.battles=100+n;
        window.state.wildN=100+n;
        window.save();
        window.dispatchEvent(new Event('pcp-save-ready'));
      },i);
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(1800);
    const after=await snap();
    assert.equal(after.skin,before.skin,'native card CSS rewrote and can flicker');
    for(let i=0;i<before.cards.length;i++){
      if(!before.cards[i]||!after.cards[i])continue;
      assert.equal(after.cards[i].html,before.cards[i].html,before.cards[i].id+' card HTML changed without data change');
      assert.equal(after.cards[i].parent,before.cards[i].parent,before.cards[i].id+' card moved');
    }
    assert.equal(after.strip,before.strip,'casino strip rewritten');
    assert.deepEqual(errors,[]);
    console.log('PASS no native card/HUD flicker across battle ticks, HUD background opaque');
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
