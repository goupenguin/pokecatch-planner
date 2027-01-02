'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const manifest=require('../chrome/manifest.json');
(async()=>{
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({js:'application/javascript',html:'text/html;charset=utf-8',json:'application/json',css:'text/css',png:'image/png'})[p.split('.').pop()]);
  res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const engine of ['chromium','firefox']){
   const browser=await play[engine].launch({headless:true});
   try{
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const p=new URL(r.request().url()).pathname;
     if(p==='/')return r.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map"><button class="mp-go" data-zone="146">挑战火焰鸟</button><button class="mp-go" data-mr-go="73831">挑战超级团战</button><button data-ug-go="0">地下出发</button></div></body>'});
     return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
    });
    await page.goto(origin+'/');
    await page.evaluate(mf=>{
     const store={},listeners=[];
     window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>mf,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
       Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
      }}}};
     const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
     const own=[3,6,9,130,131],guest='f:friend42:mon7';
     const team6=[...own,guest];
     window.clicks={zone:0,mr:0,ug:0};
     document.querySelector('[data-zone="146"]').onclick=()=>window.clicks.zone++;
     document.querySelector('[data-mr-go="73831"]').onclick=()=>window.clicks.mr++;
     document.querySelector('[data-ug-go="0"]').onclick=()=>window.clicks.ug++;
     window.state={
      trainer:{id:88,since:19},
      adv:{chapter:14,unlocked:101,badges:['Maître Kalos'],nodes:[],node:0,
       zone:{id:146,foe:146,tries:3},
       battle:{zone:146,enemies:[{uid:'b1',id:146,hp:120,maxHp:200}]}},
      mons:[...own,25].map(id=>({uid:id,id,level:100,rank:5})),
      team:[...own,25],
      road:team6.slice(),
      eventTeams:{'zone:146':team6.slice(),'zone:73831':team6.slice(),'under:0':[3,25,9]},
      fl:{day,copies:{[guest]:{uid:guest,id:149,level:100,rank:5,shiny:true,lent:{from:'friend42',u:'mon7'}}},used:{}},
      stats:{battles:50,wins:48},wildN:12,
      under:{day,extra:3,sent:0,used:{},slots:[]},elite:{}
     };
     window.save=()=>{
      localStorage.setItem('gachamon-save-v1',JSON.stringify(window.state));
      document.dispatchEvent(new Event('visibilitychange'));
     };
     window.save();
    },manifest);
    for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
    await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]'));
    await page.waitForTimeout(250);
    // 1. Active boss zone with 5 own + 1 valid borrowed friend mon => 6/6, NO false 5/6 alert.
    assert.equal(await page.locator('section[role=alert]').count(),0,'5 own + 1 friend loan must not alert 5/6');
    // 2. Mid-zone after first capture: game marks fl.used[guest]=1 and splices guest from eventTeams, while road keeps guest.
    await page.evaluate(()=>{
     const g='f:friend42:mon7';
     state.fl.used[g]=1;
     state.eventTeams['zone:146']=[3,6,9,130,131];
     state.legTries={146:1};
     save();
    });
    await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]')?.textContent.includes('1'));
    await page.waitForTimeout(200);
    assert.equal(await page.locator('section[role=alert]').count(),0,'active road guest after step win must remain 6/6');
    const roadLen=await page.evaluate(()=>PCC.zoneTeam164(PCP.slim(state)).length);
    assert.equal(roadLen,6,'zoneTeam164 must keep active road guest');
    // 3. Underground dispatch attempting to take an active boss member is still intercepted at 6/6.
    await page.click('[data-ug-go="0"]');
    await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('已拦下地下派遣'));
    assert.equal(await page.evaluate(()=>clicks.ug),0);
    assert.match(await page.locator('section[role=alert]').innerText(),/6\/6 只/);
    await page.getByText('知道了').click();
    await page.locator('section[role=alert]').waitFor({state:'detached'});
    // 4. Pre-battle click checks: fresh loan passes without blocking; used loan without active road warns 5/6.
    await page.evaluate(()=>{
     state.adv.zone=null;state.adv.battle=null;state.road=null;
     state.fl.used={};
     state.eventTeams['zone:146']=[3,6,9,130,131,'f:friend42:mon7'];
     save();
    });
    await page.waitForFunction(()=>!document.querySelector('[data-pcp=boss-live]'));
    await page.click('[data-zone="146"]');
    await page.click('[data-mr-go="73831"]');
    assert.deepEqual(await page.evaluate(()=>({zone:clicks.zone,mr:clicks.mr})),{zone:1,mr:1});
    assert.equal(await page.locator('section[role=alert]').count(),0);
    // The game may retain adv.zone/eventTeams after leaving the encounter.
    // With no live battle, an overlapping configured underground trio must
    // still be allowed to depart.
    await page.evaluate(()=>{
      state.adv.zone={id:146,foe:146,tries:3};state.adv.battle=null;
      state.road=null;state.eventTeams['under:0']=[3,6,9];save();
    });
    await page.waitForTimeout(150);
    await page.click('[data-ug-go="0"]');
    assert.equal(await page.evaluate(()=>clicks.ug),1,'no live battle must not block underground dispatch');
    await page.evaluate(()=>{state.fl.used['f:friend42:mon7']=1;save()});
    await page.waitForTimeout(150);
    // A retained zone now warns before the user tries to launch. Verify
    // and acknowledge that warning, then re-test the independent click guard.
    const passive=page.locator('section[role=alert]');
    await passive.waitFor();
    assert.match(await passive.innerText(),/5\/6 只/);
    await passive.getByText('知道了').click();
    await passive.waitFor({state:'detached'});
    await page.click('[data-zone="146"]');
    await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('已拦下本次缺员挑战'));
    assert.equal(await page.evaluate(()=>clicks.zone),1);
    assert.match(await page.locator('section[role=alert]').innerText(),/5\/6 只/);
    await page.getByText('知道了').click();
    // 5. Genuine 5/6 shortage in active zone: clicking 知道了 suppresses repeat nagging on unrelated box/battle updates,
    //    but re-alerts immediately if shortage worsens (4/6) or upon leaving and re-entering.
    await page.evaluate(()=>{
     state.adv.zone={id:146,foe:146,tries:5};
     state.road=[3,6,9,130,131];
     state.eventTeams['zone:146']=[3,6,9,130,131];
     save();
    });
    await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('5/6 只'));
    await page.getByText('知道了').click();
    await page.locator('section[role=alert]').waitFor({state:'detached'});
    await page.evaluate(()=>{
     state.mons.push({uid:999,id:10,level:5,rank:0});
     state.stats.battles+=3;
     save();
    });
    await page.waitForTimeout(250);
    assert.equal(await page.locator('section[role=alert]').count(),0,'dismissed 5/6 alert must not re-pop on unrelated box growth');
    await page.evaluate(()=>{state.candy={run:{mons:[{src:3}]}};save()});
    // A factory copy does not occupy the original in a zone battle. A real underground dispatch does.
    await page.waitForTimeout(250);
    assert.equal(await page.locator('section[role=alert]').count(),0,'a factory copy still leaves the original eligible');
    await page.evaluate(()=>{state.under.slots=[{bay:0,mons:[state.mons.find(m=>m.uid===3)],end:Date.now()+60000}];save()});
    await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('4/6 只'));
    assert.deepEqual(errors,[]);
    console.log('PASS bossloan555 '+engine);
   }finally{await browser.close()}
  }
 }finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
