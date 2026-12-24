'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const app=fs.readFileSync('chrome/app.js','utf8').replace('window.PCP_APP={setSnap,',`
window.PCP_APP={sample(done=false){
  const now=Date.now(),day=PCP.ugDate(now);
  const mons=Array.from({length:18},(_,i)=>({id:i+1,uid:String(i+1),level:50,rank:2,where:'box'}));
  const raw={trainer:{id:10,since:1},mons,team:mons.slice(0,6).map(m=>m.uid),
    updatedAt:now,adv:{chapter:5,unlocked:101,badges:['Maître','Maître Hoenn','Maître Kalos']},
    candy:{played:day,runs:2,last:{day,at:now-(done?0:1000)}},bloc:{played:day,runs:done?2:1},
    raids:{done:done?{['kanto|'+day]:1}:{}},dayDraw:{day,reg:'kanto'},
    under:{day,extra:0,sent:done?8:7,used:{},slots:done?[]:[{bay:0,end:now+900000,mons:mons.slice(-3)}]}};
  const s=PCP.slim(raw);
  s.program8={day,candyReset:now-500,bosses:{kanto:25}};
  SNAP=s;SH=C.shinyCtx(s);TAB='home';renderAgenda123=null;
  host7={on:true,start:now-3600000,end:now+1200000};hostKey7=owner7();
  const html=home();paintMain(html,!!MAINHTML,0);
},setSnap,`);
async function run(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,timezoneId:'America/Los_Angeles'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    Date.now=()=>Date.parse('2026-12-23T22:00Z');
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const root=page.locator('[data-fold=todo164]'),summary=root.locator('>summary'),card=root.locator('.todo-card');
  const open=async()=>{
    if(!await root.evaluate(el=>el.open))await summary[width<1000?'tap':'click']();
    await card.waitFor();
  };
  await page.evaluate(()=>PCP_APP.sample());
  assert.match(await summary.innerText(),/今日收尾/);
  await open();
  const close=card.locator('.td-i').filter({hasText:'今日收尾'});
  assert.equal(await close.count(),1);
  const copy=await close.innerText();
  for(const text of ['皮卡丘','方块','糖厂额外 1 次','地下余 1 趟','北京时间 07:00','挂机还剩 20 分钟','地下先领队'])assert(copy.includes(text),copy);
  assert.equal(await card.locator('progress').count(),1);
  await card.scrollIntoViewIfNeeded();
  const size=()=>card.evaluate(el=>[el.offsetWidth,el.offsetHeight,el.offsetTop,el.scrollWidth-el.clientWidth,
    document.documentElement.scrollWidth-innerWidth,...[...el.querySelectorAll('.td-b')].map(x=>x.scrollWidth-x.clientWidth)]);
  const before=await size();
  await page.waitForTimeout(180);
  assert.deepEqual(await size(),before);
  assert(before.slice(3).every(n=>n<=1),JSON.stringify(before));
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-'+width+'.png')});
  await page.evaluate(()=>PCP_APP.sample(true));
  await open();
  assert.equal(await close.count(),0);
  assert.match(await card.innerText(),/今日 3 项/);
  assert.match(await card.innerText(),/每日刷新/);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'home summary, touch/expand, reset, completed, stable layout');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
