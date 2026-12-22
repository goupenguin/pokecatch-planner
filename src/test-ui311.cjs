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
async function openGame(browser,viewport,css,html){
  const page=await browser.newPage({viewport,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(15000);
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
    window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.1.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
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
    const map={adventure:'冒险',map:'进度',team:'队伍',friends:'好友',shop:'商店',raid:'活动'};
    for(const [k,v] of Object.entries(map)){
      const el=document.querySelector('#tabs [data-screen="'+k+'"] .l');
      if(el)el.textContent=v;
    }
  });
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
  await page.waitForSelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h');
  await page.evaluate(()=>{
    const s={seed:{since:111,id:27},team:[1,2,3,4,5,6],mons:[1,2,3,4,5,6].map(u=>({u,i:25,l:20,r:0})),mega:{g:{},s:{}},dexCaught:[25],dexShiny:[]};
    window.__pcpTestStore.pcpSnap=s;
    window.dispatchEvent(new Event('pcp-save-ready'));
  });
  await page.waitForTimeout(400);
  return page;
}
async function openHitech(page,nav){
  const phone=page.viewportSize().width<=640;
  const grp=page.locator('#tabs .nav-grp[data-grp="hitech"]');
  if(phone){
    if(!await grp.evaluate(el=>el.classList.contains('sheet')))await grp.locator('.nav-grp-h').click();
  }else if(!await grp.evaluate(el=>el.classList.contains('open'))){
    await grp.locator('.nav-grp-h').click();
  }
  await page.locator('#tabs [data-pcp-nav="'+nav+'"]').click({force:page.viewportSize().width<=640});
  await page.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]');
  await page.waitForTimeout(500);
}
async function auditViewport(page,label){
  const report=await page.evaluate(()=>{
    const friends=document.querySelector('#tabs > [data-screen="friends"]');
    const shop=document.querySelector('#tabs > [data-screen="shop"]');
    const lab=friends?.querySelector('.l');
    const fr=friends?.getBoundingClientRect();
    const lr=lab?.getBoundingClientRect();
    const sr=shop?.getBoundingClientRect();
    const host=document.getElementById('screen-hitech');
    const iframe=document.querySelector('#screen-hitech iframe[data-pcp=panel]');
    const doc=iframe?.contentDocument;
    const tabs=doc?.getElementById('tabs');
    const tabsCs=tabs?doc.defaultView.getComputedStyle(tabs):null;
    const breed=document.querySelector('#tabs [data-pcp-nav="plan"] .l');
    const overflowX=document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
    const iframeOverflow=doc?doc.documentElement.scrollWidth>doc.documentElement.clientWidth+1:false;
    const classic=!!(tabs&&(/今日/.test(tabs.innerText)||tabs.querySelector('.main-tabs,.tools2111')));
    const hitechIcon=document.querySelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h .ic img')?.getAttribute('src')||'';
    const shopIcon=document.querySelector('#tabs [data-screen="shop"] .ic img')?.getAttribute('src')||'';
    return {
      friendsActive:!!friends?.classList.contains('active'),
      friendsDisplay:friends?getComputedStyle(friends).display:null,
      labelBelow:!!(fr&&lr&&lr.top>=fr.bottom-1),
      overlapShop:!!(lr&&sr&&lr.bottom>sr.top+1&&lr.top<sr.bottom-1),
      hostH:host?.getBoundingClientRect().height||0,
      hostTop:host?.getBoundingClientRect().top||0,
      tabsDisplay:tabsCs?.display||'',
      classicDock:classic,
      breedText:breed?.textContent||'',
      breedTrunc:!!(breed&&breed.scrollWidth>breed.clientWidth+1),
      navCount:document.querySelectorAll('#tabs .nav-grp[data-grp="hitech"] [data-pcp-nav]').length,
      hudAbove:document.querySelector('#tabs > [data-pcp-hud]')?.nextElementSibling?.dataset?.grp==='hitech',
      overflowX,iframeOverflow,
      sameShopIcon:!!(hitechIcon&&shopIcon&&hitechIcon===shopIcon),
      native:doc?.documentElement?.dataset?.native||'',
      mainPad:doc?doc.defaultView.getComputedStyle(doc.getElementById('main')).padding:'',
    };
  });
  assert.equal(report.friendsActive,false,label+' friends active');
  assert.equal(report.friendsDisplay,'flex',label+' friends display '+report.friendsDisplay);
  assert.equal(report.labelBelow,false,label+' friends label dropped');
  assert.equal(report.overlapShop,false,label+' friends overlaps shop');
  assert.ok(report.hostH>360,label+' hitech host too short '+report.hostH);
  assert.equal(report.tabsDisplay,'none',label+' planner tabs still visible');
  assert.equal(report.classicDock,false,label+' classic dock inside hitech');
  assert.equal(report.breedText,'培养规划');
  assert.equal(report.breedTrunc,false,label+' plan truncated');
  assert.equal(report.navCount,6,label+' nav count');
  assert.equal(report.hudAbove,true,label+' hud toggle above hitech');
  assert.equal(report.overflowX,false,label+' page overflow');
  assert.equal(report.iframeOverflow,false,label+' iframe overflow');
  assert.equal(report.sameShopIcon,false,label+' hitech reused shop icon');
  assert.equal(report.native,'1',label+' native embed');
  const green=await page.evaluate(()=>{
    document.querySelector('#screen-hitech')?.classList.remove('active');
    document.querySelector('#screen-adventure')?.classList.add('active');
    document.querySelector('#screen-team')?.classList.add('active');
    const s={seed:{since:111,id:27},team:[1,2,3,4,5,6],mons:[
      {u:1,i:51,l:24,r:0},{u:2,i:80,l:78,r:0},{u:3,i:25,l:98,r:0,s:1},{u:4,i:6,l:40,r:1},{u:5,i:9,l:50,r:2},{u:6,i:3,l:60,r:3}
    ],mega:{g:{},s:{}},dexCaught:[25],dexShiny:[]};
    window.__pcpTestStore.pcpSnap=s;
    window.dispatchEvent(new Event('pcp-save-ready'));
    return true;
  });
  await page.waitForTimeout(500);
  const greenCard=page.locator('#screen-team [data-pcp=team-train321], #screen-adventure [data-pcp=adv-green321]').first();
  if(await greenCard.count()){
    const collapsed=await greenCard.evaluate(el=>({
      font:parseFloat(getComputedStyle(el).fontSize),
      rows:el.querySelectorAll('.pcp-row').length,
      summary:el.querySelector('.pcp-sum')?.textContent||el.innerText
    }));
    assert.ok(collapsed.font<=12.5,label+' green font');
    assert.equal(collapsed.rows,0,label+' green collapsed rows');
    assert.match(collapsed.summary,/绿线|已达|队伍/);
  }
  await page.evaluate(()=>{
    document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
    document.getElementById('screen-hitech')?.classList.add('active');
  });
  if(!await page.locator('#screen-hitech iframe[data-pcp=panel]').count())await openHitech(page,'wild');
  return report;
}
(async()=>{
  const boot=fs.existsSync('/tmp/pokecatch-bundle/boot.js')?fs.readFileSync('/tmp/pokecatch-bundle/boot.js','utf8'):await get('https://pokecatch-online.app/boot.js');
  const css=fs.existsSync('/tmp/pokecatch-bundle/app.css')?fs.readFileSync('/tmp/pokecatch-bundle/app.css','utf8'):await get('https://pokecatch-online.app/bundle/app.55b3d82dd5.css');
  const html=bootHtml(boot);
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    for(const vp of [{width:1280,height:800,name:'desktop'},{width:820,height:1180,name:'tablet'},{width:390,height:844,name:'phone'}]){
      const page=await openGame(browser,{width:vp.width,height:vp.height},css,html);
      await openHitech(page,'wild');
      await auditViewport(page,vp.name);
      const frame=page.frameLocator('#screen-hitech iframe[data-pcp=panel]');
      await frame.locator('#main').waitFor();
      const pages=['wild','mega','plan','fight','daily','other'];
      for(const key of pages){
        await page.evaluate(k=>{
          const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
          if(grp&&!grp.classList.contains('open')&&!grp.classList.contains('sheet'))grp.querySelector('.nav-grp-h')?.click();
          document.querySelector('#tabs [data-pcp-nav="'+k+'"]')?.click();
        },key);
        await page.waitForTimeout(250);
        const empty=await frame.locator('#main').innerText();
        assert.ok(empty.trim().length>4,vp.name+' '+key+' empty');
        const overflow=await page.evaluate(()=>{
          const iframe=document.querySelector('#screen-hitech iframe[data-pcp=panel]');
          const doc=iframe.contentDocument;
          return {page:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,iframe:doc.documentElement.scrollWidth>doc.documentElement.clientWidth+1};
        });
        assert.equal(overflow.page,false,vp.name+' '+key+' page overflow');
        assert.equal(overflow.iframe,false,vp.name+' '+key+' iframe overflow');
      }
      await page.evaluate(()=>{
        const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
        if(grp&&!grp.classList.contains('open')&&!grp.classList.contains('sheet'))grp.querySelector('.nav-grp-h')?.click();
        window.__pcpHudSetHidden?.(true);
      });
      await page.evaluate(()=>{
        const grp=document.querySelector('#tabs .nav-grp[data-grp="hitech"]');
        if(grp&&!grp.classList.contains('open')&&!grp.classList.contains('sheet'))grp.querySelector('.nav-grp-h')?.click();
        document.querySelector('#tabs [data-pcp-nav="other"]')?.click();
      });
      await page.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]');
      const pf=page.frames().find(f=>f.url().includes('planner.html'));
      await pf.evaluate(()=>{
        if(window.PCP_APP){
          const mons=[445,149,373,376,530,385].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
          const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
          PCP_APP.setSnap(s,'样例');
        }
      });
      const settings=page.frameLocator('#screen-hitech iframe[data-pcp=panel]');
      await settings.locator('[data-legacy319]').click();
      await page.waitForSelector('iframe[data-pcp=panel]:not([data-native])',{timeout:12000});
      await page.waitForTimeout(700);
      const hud=await page.evaluate(()=>{
        const bar=document.querySelector('[data-pcp=minbar]');
        const cs=bar?getComputedStyle(bar):null;
        const r=bar?.getBoundingClientRect();
        const foot=bar?.querySelector('[data-pcp=foot]');
        const reset=bar?.querySelector('[data-pcp=autorst],#pcpreset,[data-pcp=btn]');
        return {
          hidden:window.__pcpHudHidden?.(),
          display:cs?.display,
          visibility:cs?.visibility,
          opacity:cs?Number(cs.opacity):0,
          z:cs?Number(cs.zIndex):0,
          w:r?.width||0,h:r?.height||0,
          top:r?.top||0,left:r?.left||0,
          foot:foot?getComputedStyle(foot).display:'',
          reset:!!reset,
          label:document.querySelector('#tabs [data-pcp-hud] .l')?.textContent||'',
          legacy:!!document.querySelector('iframe[data-pcp=panel]:not([data-native])'),
        };
      });
      assert.equal(hud.hidden,false,vp.name+' hud still hidden');
      assert.equal(hud.display,'flex',vp.name+' hud display '+hud.display);
      assert.notEqual(hud.visibility,'hidden',vp.name+' hud visibility');
      assert.ok(hud.opacity>=0.95,vp.name+' hud dimmed '+hud.opacity);
      assert.ok(hud.z>=1000,vp.name+' hud z '+hud.z);
      assert.ok(hud.w>40&&hud.h>20,vp.name+' hud size');
      assert.ok(hud.top>=0&&hud.left>=0,vp.name+' hud offscreen');
      assert.equal(hud.legacy,true,vp.name+' legacy window');
      assert.match(hud.label,/悬浮条/);
      await page.evaluate(()=>document.querySelector('#tabs > [data-pcp-hud]')?.click());
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(()=>window.__pcpHudHidden?.()),true,vp.name+' hide toggle');
      await page.evaluate(()=>document.querySelector('#tabs > [data-pcp-hud]')?.click());
      await page.waitForTimeout(300);
      const shown=await page.evaluate(()=>{
        const bar=document.querySelector('[data-pcp=minbar]');
        return {hidden:window.__pcpHudHidden?.(),display:bar?getComputedStyle(bar).display:''};
      });
      assert.equal(shown.hidden,false,vp.name+' show toggle');
      await page.close();
      console.log('PASS',vp.name,vp.width+'x'+vp.height);
    }
  }finally{await browser.close()}
  console.log('PASS ui311 layout, friends, dock, overflow, legacy HUD');
})().catch(e=>{console.error(e);process.exitCode=1});
