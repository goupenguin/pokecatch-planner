'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path'),https=require('https');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
const ROOT=path.resolve(__dirname,'..');
function get(url){
  return new Promise((resolve,reject)=>{
    https.get(url,res=>{
      if(res.statusCode>=300&&res.statusCode<400&&res.headers.location)return get(res.headers.location).then(resolve,reject);
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error',reject);
  });
}
function bootHtml(boot){
  const i=boot.indexOf('d=`');
  const j=boot.indexOf('`,a=document',i+3);
  assert.ok(i>=0&&j>i,'boot html');
  return boot.slice(i+3,j);
}
function range(values){
  const nums=values.map(v=>Math.round(Number(v)||0));
  return Math.max(...nums)-Math.min(...nums);
}
async function openGame(browser,viewport,css,html){
  const page=await browser.newPage({viewport,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.pathname==='/'||u.pathname==='/index.html'){
      return r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html class="px" lang="zh-Hans"><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`});
    }
    const p=u.pathname.replace(/^\//,'');
    if(/^(data\/)?[\w.-]+$/.test(p)&&fs.existsSync(path.join(ROOT,'chrome',p)))return r.fulfill({path:path.join(ROOT,'chrome',p)});
    return r.abort();
  });
  await page.addInitScript(()=>{
    const store={};
    window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.1.4'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    window.__pcpTestStore=store;
  });
  await page.goto('http://localhost/');
  await page.evaluate(()=>{
    document.querySelectorAll('#tabs [data-screen]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        document.querySelectorAll('#tabs [data-screen]').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+btn.dataset.screen));
      });
    });
    document.querySelectorAll('#tabs .nav-grp-h').forEach(h=>{
      h.addEventListener('click',()=>{
        const grp=h.parentElement;
        if(grp.dataset.grp==='hitech')return;
        const open=grp.classList.toggle('open');
        h.setAttribute('aria-expanded',String(open));
        const inn=grp.querySelector('.nav-grp-in');
        if(inn)inn.inert=!open;
      });
    });
    const fill=(id,html)=>{const el=document.getElementById(id);if(el&&!el.dataset.jumpFilled){el.dataset.jumpFilled='1';el.insertAdjacentHTML('beforeend',html)}};
    fill('raid-root',`<div class="rh-hero">悬赏条</div><details open><summary>团体战概率</summary><div>概率说明</div></details>${Array.from({length:18},(_,i)=>`<div class="bounty-card" style="min-height:84px;margin:8px 0;border:1px solid #345;padding:8px">悬赏 ${i+1}</div>`).join('')}`);
    fill('map-root',Array.from({length:16},(_,i)=>`<div class="mp-row" style="min-height:56px;margin:6px 0;border:1px solid #345;padding:8px">进度 ${i+1}</div>`).join(''));
    const slots=document.getElementById('team-slots');
    if(slots&&!slots.children.length)slots.innerHTML=Array.from({length:6},(_,i)=>`<div class="slot" data-uid="${i+1}" style="min-height:72px;border:1px solid #345">队员 ${i+1}</div>`).join('');
    fill('screen-team',Array.from({length:10},(_,i)=>`<div class="pc-cell" data-uid="${i+1}" style="min-height:48px;margin:4px 0;border:1px solid #345">盒子 ${i+1}</div>`).join(''));
    const casino=document.getElementById('screen-casino');
    if(casino&&!casino.dataset.jumpFilled){casino.dataset.jumpFilled='1';casino.innerHTML=`<div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots">老虎机</button></div>${Array.from({length:14},(_,i)=>`<div style="min-height:52px;margin:6px 0;border:1px solid #345;padding:8px">娱乐 ${i+1}</div>`).join('')}</div>`}
    const money=document.getElementById('money');
    if(money)money.textContent='1,872,669';
  });
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
  await page.waitForSelector('[data-pcp=minbar]');
  await page.waitForSelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h');
  await page.evaluate(()=>{
    const s={seed:{since:111,id:27},team:[1,2,3,4,5,6],mons:[1,2,3,4,5,6].map(u=>({u,i:25,l:20+u,r:0})),mega:{g:{},s:{}},dexCaught:[25],dexShiny:[],money:1872669,stats:{battles:100}};
    window.__pcpTestStore.pcpSnap=s;
    window.dispatchEvent(new Event('pcp-save-ready'));
  });
  await page.waitForTimeout(1200);
  return {page,errors};
}
async function openScreen(page,name){
  if(name==='hitech'){
    await page.evaluate(()=>{
      const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
      if(grp&&!grp.classList.contains('open')&&!grp.classList.contains('sheet'))grp.querySelector('.nav-grp-h')?.click();
      document.querySelector('#tabs [data-pcp-nav="daily"]')?.click();
    });
    await page.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]');
    await page.waitForTimeout(800);
    return;
  }
  const map={raid:'raid',map:'map',team:'team',casino:'casino'};
  await page.evaluate(screen=>{
    document.querySelector('#tabs [data-screen="'+screen+'"]')?.click();
  },map[name]);
  await page.waitForTimeout(500);
}
async function scrollDown(page,name){
  await page.evaluate(screen=>{
    if(screen==='hitech'){
      const doc=document.querySelector('#screen-hitech iframe[data-pcp=panel]')?.contentDocument;
      const main=doc?.getElementById('main');
      if(main)main.scrollTop=Math.round((main.scrollHeight-main.clientHeight)*0.2);
      return;
    }
    const sc=document.scrollingElement;
    sc.scrollTop=Math.round(Math.max(0,sc.scrollHeight-innerHeight)*0.2);
  },name);
}
async function sample(page,name){
  return page.evaluate(screen=>{
    const hud=document.querySelector('[data-pcp=minbar]');
    const health=document.querySelector('[data-pcp=health220]');
    if(screen==='hitech'){
      const fr=document.querySelector('#screen-hitech iframe[data-pcp=panel]');
      const doc=fr.contentDocument;
      const main=doc.getElementById('main');
      const first=main?.querySelector('.card,section,h2,p,div');
      return {
        top:Math.round((first||main).getBoundingClientRect().top),
        mainTop:Math.round(main.getBoundingClientRect().top),
        scrollH:Math.round(main.scrollHeight),
        hudH:Math.round(hud.getBoundingClientRect().height),
        healthH:Math.round(health?.getBoundingClientRect().height||0),
        pad:doc.documentElement.style.getPropertyValue('--pcp-hud-pad')||'0px'
      };
    }
    const active=document.querySelector('.screen.active');
    const card=active?.querySelector('.bounty-card,.slot,.mp-row,[data-pcp]')||active;
    const main=document.querySelector('#app>main');
    return {
      top:Math.round(card.getBoundingClientRect().top),
      mainTop:Math.round(main.getBoundingClientRect().top),
      activeTop:Math.round(active.getBoundingClientRect().top),
      scrollH:Math.round(document.scrollingElement.scrollHeight),
      hudH:Math.round(hud.getBoundingClientRect().height),
      healthH:Math.round(health?.getBoundingClientRect().height||0),
      topbarH:Math.round(document.getElementById('topbar').getBoundingClientRect().height)
    };
  },name);
}
async function battleTick(page,n){
  await page.evaluate(i=>{
    const money=document.getElementById('money');
    const value=1872669+i*37;
    if(money)money.textContent=value.toLocaleString('en-US');
    const health=document.querySelector('[data-pcp=health220]');
    if(health){
      health.textContent=i%2
        ? '🔋100% 已充满 · 本页 00:12:03 · 🟢 战斗中 · 10.7场/分 · 近2分 10.4 · 睡前检查 ›'
        : '🔋99% 放电 · 本页 00:12:04 · 等下一场 · 9.8场/分 · 睡前检查 ›';
    }
    const store=window.__pcpTestStore;
    if(store?.pcpSnap){
      store.pcpSnap.money=value;
      store.pcpSnap.stats={battles:100+i};
      store.pcpSnap.mons=store.pcpSnap.mons.map(m=>({...m,l:20+m.u+(i%3)}));
    }
    window.dispatchEvent(new Event('pcp-save-ready'));
    window.dispatchEvent(new Event('pcp-economy110'));
  },n);
}
(async()=>{
  const boot=fs.existsSync('/tmp/pokecatch-bundle/boot.js')?fs.readFileSync('/tmp/pokecatch-bundle/boot.js','utf8'):await get('https://pokecatch-online.app/boot.js');
  const cssPath=['/tmp/pokecatch-bundle/app.css','/tmp/pokecatch-bundle/app.8abcfbb402.css'].find(p=>fs.existsSync(p));
  const css=cssPath?fs.readFileSync(cssPath,'utf8'):await get('https://pokecatch-online.app/bundle/app.8abcfbb402.css');
  const html=bootHtml(boot);
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    for(const vp of [{width:1280,height:800,name:'desktop'},{width:820,height:1180,name:'tablet'},{width:390,height:844,name:'phone'}]){
      const {page,errors}=await openGame(browser,{width:vp.width,height:vp.height},css,html);
      for(const screen of ['raid','map','team','casino','hitech']){
        await openScreen(page,screen);
        await page.waitForTimeout(1600);
        await scrollDown(page,screen);
        await page.waitForTimeout(500);
        const samples=[];
        const started=Date.now();
        let n=0;
        while(Date.now()-started<4500){
          n++;
          if(n%1===0)await battleTick(page,n);
          samples.push(await sample(page,screen));
          await page.waitForTimeout(40);
        }
        assert.ok(samples.length>=80,vp.name+' '+screen+' samples '+samples.length);
        const keys=screen==='hitech'?['top','mainTop','scrollH','hudH','healthH']:['top','mainTop','activeTop','scrollH','hudH','healthH','topbarH'];
        for(const key of keys){
          const delta=range(samples.map(s=>s[key]));
          assert.equal(delta,0,vp.name+' '+screen+' '+key+' jumped '+delta+'px');
        }
        if(screen==='hitech'){
          const pads=[...new Set(samples.map(s=>s.pad))];
          assert.equal(pads.length,1,vp.name+' hitech pad changed '+pads.join(','));
        }
      }
      assert.deepEqual(errors,[],vp.name+' page errors');
      await page.close();
    }
    console.log('PASS zero vertical jump on raid/map/team/casino/hitech across desktop, tablet, phone');
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
