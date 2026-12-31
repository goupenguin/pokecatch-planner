'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const dir=process.env.PCP_SHOTS||'dist/mega736',root=path.resolve(process.env.PCP_EXT736||'chrome');
fs.mkdirSync(dir,{recursive:true});
async function exercise(browser,name,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  const shot=tag=>page.screenshot({path:path.join(dir,'mega736-'+name+'-'+width+'-'+tag+'.png')});
  try{
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),file=path.join(root,u.pathname);
      if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.clock.setFixedTime(new Date('2026-12-29T06:00:00Z'));
    await page.addInitScript(()=>{
      const store={};
      window.browser={runtime:{id:'offline',getURL:s=>location.origin+'/'+s,getManifest:()=>({version:'6.5.77'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    });
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
    await page.evaluate(()=>{
      const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:89+j%10,rank:3,shiny:j%2===0}));
      const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{73821:{mc:{tries:250}},73831:{r:{t:5},mc:{caught:true,tries:289},cx:{tries:270}}},wildN:100},{client640:true});
      const day=PCP.ugDate();
      Object.assign(s,{under:{extra:3,sent:6,slots:[],day,next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto']});
      s.story.badges=['Maître Kalos'];s.team=[1,2,3,4,5,6];
      s.program8={day,mega:73821,bosses:{kanto:25,johto:160,hoenn:260,sinnoh:392,unova:500,kalos:658}};
      window.sample736=s;
      PCP_APP.setSnap(s,'离线样例');
    });
    const tab=page.locator('[data-t="raids"]:visible').first();
    await tab.click();
    const banner=page.locator('[data-mega640]'),selector=page.locator('#foe304');
    await banner.waitFor();await banner.scrollIntoViewIfNeeded();
    const txt=await banner.innerText();
    for(const part of ['请在游戏里选','普通已投 250 球','下一球 1.1%','异色已投 270 球','下一球 3.1%','盖欧卡','烈空坐','固拉多'])assert(txt.includes(part),txt);
    assert.equal(await selector.inputValue(),'');
    await shot('choose');
    await page.evaluate(()=>{
      const s=structuredClone(sample736);s.megaPick640={w:s.program8.day,id:73831};
      sample736=s; PCP_APP.setSnap(s,'live572');
    });
    await page.waitForFunction(()=>document.querySelector('#foe304')?.value==='73831');
    await banner.scrollIntoViewIfNeeded();await shot('picked');
    assert.match(await banner.innerText(),/当前 · .*固拉多/);
    await page.evaluate(()=>{
      const s=structuredClone(sample736);s.elite[73831].cx.tries++;
      PCP_APP.setSnap(s,'live572');
    });
    await page.waitForFunction(()=>document.querySelector('[data-mega640]')?.textContent.includes('异色已投 271 球'));
    assert.match(await banner.innerText(),/下一球 3\.2%/);
    assert(await banner.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('PASS MegaRaid',name,width,height);
  }catch(e){
    await shot('failure');
    console.log(errors,await page.locator('#main').innerText().then(x=>x.slice(0,200)).catch(()=>''));
    throw e;
  }finally{await page.close()}
}
(async()=>{for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[name].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await exercise(b,name,w,h)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
