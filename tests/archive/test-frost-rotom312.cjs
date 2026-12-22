'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
const ROOT=path.resolve(__dirname,'..');

function html(){
  return `<!doctype html><html><body>
    <div id="app"><aside class="side" id="side"><nav class="side-nav" id="tabs">
      <button data-screen="adventure" class="active"><span class="l">冒险</span></button>
      <button data-screen="friends"><span class="l">好友</span></button>
      <button id="chapter-btn">进度</button>
    </nav></aside>
    <main>
      <section class="screen active" id="screen-adventure"></section>
      <section class="screen" id="screen-map"><button class="mp-restart" data-restart="55">重开</button></section>
      <section class="screen" id="screen-friends"></section>
    </main></div>
    <div id="modal-root"></div>
  </body></html>`;
}

async function boot(browser){
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.pathname==='/'||u.pathname==='/index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:html()});
    const p=u.pathname.replace(/^\//,'');
    if(/^(data\/)?[\w.-]+$/.test(p)&&fs.existsSync(path.join(ROOT,'chrome',p)))return r.fulfill({path:path.join(ROOT,'chrome',p)});
    return r.abort();
  });
  await page.clock.install({time:new Date('2026-12-20T23:15:00+08:00')});
  await page.addInitScript(()=>{
    const store={};
    window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.1.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  });
  await page.goto('http://localhost/');
  await page.evaluate(()=>{
    const team=[308,4,7,12,15,25];
    const s=window.state={trainer:{id:45,since:123},adv:{chapter:55,capture:{shiny:false},unlocked:101,nodes:[{name:'Route 217',type:'wild'},{name:'Route 217',type:'wild'}],node:0,gifts:{'rotom-tv':true,'rotom-frost':true}},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1},s:{},q:{},qb:{}},wildN:100,elite:{},dex:{479:{caught:1},47901:{caught:1},47903:{caught:0}}};
    window.save=b=>{if(b!=null)s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s));window.dispatchEvent(new Event('pcp-save-ready'))};
    const map=document.querySelector('#screen-map');
    window.visits=[];
    map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="sinnoh">神奥</button><button class="rg open" data-rg="unova">合众</button><div id="list"></div><div id="detail"></div>');
    map.querySelectorAll('.rg').forEach(btn=>{
      btn.onclick=e=>{
        map.querySelectorAll('.rg').forEach(x=>x.classList.toggle('active',x===e.currentTarget));
        map.querySelector('#list').replaceChildren();
        const chapters=e.currentTarget.dataset.rg==='unova'?[83]:[55];
        for(const ci of chapters){
          const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
          b.onclick=()=>{
            b.classList.add('sel');
            const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
            go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===55?['Route 217','Route 217']:['Square Paisible']).map(name=>({name,type:'wild'}));s.adv.node=0;save(101);show(false)};
          };
        }
      };
    });
    window.clicks=0;save(100);
    window.show=mapOn=>{document.querySelector('#screen-map').classList.toggle('active',mapOn);document.querySelector('#screen-adventure').classList.toggle('active',!mapOn)};
    document.querySelector('#chapter-btn').onclick=()=>show(true);
    document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
    document.querySelectorAll('#tabs [data-screen]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        document.querySelectorAll('#tabs [data-screen]').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+btn.dataset.screen));
      });
    });
    document.querySelector('.mp-restart').onclick=()=>{
      clicks++;s.adv.nodes=[{name:'Route 217',type:'wild'},{name:'Route 217',type:'wild'}];s.adv.node=0;save(s.stats.battles+1);show(false);
    };
  });
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
  await page.waitForSelector('[data-a=tgt]',{state:'attached'});
  return {page,errors};
}

(async()=>{
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    const {page,errors}=await boot(browser);
    await page.waitForSelector('option[value="rotom:47903"]',{state:'attached',timeout:12000});
    const first=await page.evaluate(()=>document.querySelector('[data-a=tgt] option')?.value||document.querySelector('[data-a=tgt]').value);
    const selected=await page.evaluate(()=>document.querySelector('[data-a=tgt]').value);
    assert.equal(selected,'rotom:47903','Frost Rotom chapter should default to rotom:47903, got '+selected+' first='+first);

    await page.evaluate(()=>{
      const sel=document.querySelector('[data-a=tgt]');
      sel.value='rotom:47903';
      sel.dispatchEvent(new Event('input',{bubbles:true}));
      sel.dispatchEvent(new Event('change',{bubbles:true}));
      save(111);
      document.querySelector('[data-a=go]').click();
    });
    await page.waitForTimeout(2200);
    assert.equal(await page.evaluate(()=>window.__pcpArMetrics().on),true);

    await page.evaluate(()=>window.show(true));
    await page.clock.setSystemTime(new Date('2026-12-21T00:00:01+08:00'));
    await page.evaluate(()=>{state.adv.node=1;save(120)});
    await page.waitForFunction(()=>state.adv.chapter===83,null,{timeout:18000});
    assert.deepEqual(await page.evaluate(()=>visits),[83]);
    assert.equal(await page.evaluate(()=>window.__pcpArMetrics().on),false);
    assert.deepEqual(errors,[]);
    console.log('PASS frost Rotom defaults on chapter 55 and returns to Giant Chasm after the window ends');
    await page.close();
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
