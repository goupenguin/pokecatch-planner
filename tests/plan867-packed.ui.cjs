'use strict';
// Exercise the shipped bits, not the loose extension files. All game data
// is synthetic, with no real profile, live site, sync service or game save.
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const game='https://pokecatch-online.app/',panel='https://planner.test/';
const root=path.resolve(__dirname,'..');
const files={chromium:'pcplanner-chrome.zip',firefox:'pcplanner-firefox-android-nightly.xpi'};
async function verify(browser,dir,script){
  const engine=browser.browserType().name(),source=script?'pcplanner.user.js':files[engine];
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true});
  const errors=[];
  const p=await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url()),rel=u.pathname.slice(1);
    if(script&&u.href===game)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app">游戏</div>'});
    if(!script&&u.origin+'/'===panel&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(rel)&&fs.existsSync(path.join(dir,rel)))return r.fulfill({path:path.join(dir,rel)});
    if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>'});
    return r.abort();
  });
  await ctx.addInitScript(()=>{
    window.gameWrites867=0;
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1')gameWrites867++;
      return put.call(this,k,v);
    };
  });
  let f=p;
  try{
    if(script){
      await p.goto(game);
      await p.addScriptTag({path:path.join(root,source)});
      await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
      f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    }else{
      await p.addInitScript(version=>{
        window.chrome=window.browser={runtime:{getURL:k=>location.origin+'/'+k,getManifest:()=>({version}),
          onMessage:{addListener(){}},sendMessage:async()=>({})},storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
      },JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version);
      await p.goto(panel+'planner.html');
    }
    await f.waitForFunction(()=>!!window.PCP_APP?.data()?.species);
    await f.evaluate(()=>{
      const now=Date.parse('2027-01-01T15:00:00Z'),first=Date.parse('2026-11-06T17:00:00Z');
      Date.now=()=>now;
      const mons=[248,473,461,464,471,131,149,373,445,376,130,212,230,65,9,3,6,68]
        .map((i,j)=>({i,u:'test'+j,l:100,r:5,s:1,w:'box'}));
      const team=mons.slice(0,6).map(m=>m.u);
      const world736=PCP.worldState736({wb:{caught:8}},{first,at:now,ed:{n:8,fallAt:now-5*864e5}},now);
      PCP_APP.setSnap({v:1,readAt:now,client640:true,localUnder689:true,seed:{id:'demo867',since:2},mons,team,
        story:{chapter:101,unlocked:101,badges:['Maître Kalos']},eventTeams:{'zone:493':team},god736:{normal:0,count:0,bonus:0},
        elite:{},items:{},dexCaught:[],dexShiny:[],mega:{g:{},s:{}},world736,
        under:{day:PCP.ugDate(),used:{},sent:8,extra:0,slots:[],shown:[],next:[],best:219,
          opened3:1,opened4:2,geodes:[0,0,0,3,2],gems:{'dragon:4':2}}},'test867');
    });
    await f.click('#tabs button[data-t="raids"]');
    await f.locator('.shield699').click();
    await f.locator('#arcdiag .arc-team').first().waitFor();
    assert.equal(await f.locator('#arcdiag .arc-team').count(),3);
    assert.match(await f.locator('#arcdiag').innerText(),/第 9 期.*第一面护盾预排/);
    await f.getByRole('button',{name:'地下派遣',exact:true}).click();
    await f.locator('[data-geo-page867="1"]').click();
    const geo=f.locator('[data-pcp-geodes867]');
    await geo.locator('[data-geo-next="10"]').waitFor();
    const seq=()=>geo.locator('[data-geo-next] b').allTextContents();
    const initial=await seq();
    assert.equal(initial.length,10);
    assert.equal(await geo.locator('tbody tr').count(),18);
    assert.equal(await geo.locator('td[data-geo-at]').count(),27);
    await geo.locator('[data-geo-total="1"]').click();
    assert.deepEqual((await geo.locator('[data-geo-type=dragon] td').allTextContents()).slice(0,2),['已够','已够']);
    await geo.locator('[data-geo-total="0"]').click();
    await geo.locator('[data-geo-tier="3"]').click();
    assert.equal(await geo.locator('td[data-geo-at]').count(),51);
    await geo.locator('[data-geo-tier="4"]').click();
    assert.deepEqual(await seq(),initial);
    await geo.locator('[data-geo-details] summary').click();
    await geo.locator('[data-geo-rate]').fill('2');
    await geo.locator('[data-geo-apply]').click();
    const cells=await geo.locator('td[data-geo-at]').evaluateAll(ns=>ns.map(n=>[+n.dataset.geoAt,+n.dataset.geoDay]));
    assert.equal(cells.length,27);
    for(const [at,day] of cells)assert.equal(day,at<=2?0:1+Math.ceil((at-2)/2),'inventory + full dispatch day');
    assert.deepEqual(errors,[]);
    assert.deepEqual(await p.evaluate(()=>[gameWrites867,localStorage.getItem('gachamon-save-v1')]),[0,null]);
    console.log('PASS',engine,source,'Arceus preview, ten openings, both pools, inventory and 27 estimates, no game writes');
    return initial;
  }catch(e){
    console.error(engine,source,errors,await f.locator('#main').innerText({timeout:1200}).then(s=>s.slice(0,250),()=>''));throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of Object.keys(files)){
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pcp-packed867-'));
    try{
      execFileSync(process.env.PYTHON||'python',['-m','zipfile','-e',path.join(root,files[engine]),dir],{windowsHide:true});
      const browser=await play[engine].launch({headless:true});
      try{assert.deepEqual(await verify(browser,dir,false),await verify(browser,dir,true))}
      finally{await browser.close()}
    }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
