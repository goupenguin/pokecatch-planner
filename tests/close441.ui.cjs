'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const app=fs.readFileSync('chrome/app.js','utf8').replace('window.PCP_APP={setSnap,',`
window.PCP_APP={sample(done=false,{owner=10,reroll=false,raid=false,boss=4}={}){
  const now=Date.now(),day=PCP.ugDate(now);
  const mons=Array.from({length:18},(_,i)=>({id:i+1,uid:String(i+1),level:50,rank:2,where:'box'}));
  const raw={trainer:{id:owner,since:1},mons,team:mons.slice(0,6).map(m=>m.uid),
    updatedAt:now,adv:{chapter:5,unlocked:101,badges:['Maître','Maître Hoenn','Maître Kalos']},
    candy:{played:day,runs:2,last:{day,at:now-(done?0:1000)}},bloc:{played:day,runs:done?2:1},
    raids:{done:done?{['kanto|'+day]:1}:{}},dayDraw:{day,reg:'kanto'},
    under:{day,extra:0,sent:done?8:7,used:{},slots:done?[]:[{bay:0,end:now+900000,mons:mons.slice(-3)}]}};
  const s=PCP.slim(raw);
  s.program8={day,candyReset:now-500,bosses:{kanto:25,hoenn:boss}};
  if(reroll)s.raidDaily.reroll={day,from:'kanto',to:'hoenn'};
  const old=TAB;SNAP=s;SH=C.shinyCtx(s);TAB=raid?'raids':'home';renderAgenda123=null;
  host7={on:true,start:now-3600000,end:now+1200000};hostKey7=owner7();
  const html=raid?bosses('raid'):home();paintMain(html,old===TAB&&!!MAINHTML,0);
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
  assert.match(await card.innerText(),/今日 4 项/);
  assert.match(await card.innerText(),/每日刷新/);
  const group=card.locator('[data-fold="done441-daily"]'),goals=page.locator('[data-fold="goals164"]');
  const tap=async el=>el[width<1000?'tap':'click']();
  await tap(group.locator('>summary'));
  await group.locator('[data-t=raids]').waitFor();
  await tap(goals.locator('>summary'));
  await goals.locator('.pcp-goals').waitFor();
  const held=await page.evaluate(()=>{
    const find=s=>document.querySelector(s);
    const first=find('.todo-card'),goal=find('.pcp-goals'),done=find('[data-fold="done441-daily"]');
    const focus=done.querySelector('[data-t="raids"]');focus.focus();
    for(let i=0;i<12;i++)PCP_APP.sample(true);
    return [first.isConnected,goal.isConnected,done.open,document.activeElement===focus];
  });
  assert.deepEqual(held,[true,true,true,true]);
  await page.evaluate(()=>PCP_APP.sample(true,{reroll:true}));
  assert.equal(await group.locator('[data-t=raids]').count(),0);
  assert.equal(await group.evaluate(el=>el.open),true);
  assert.equal(await root.evaluate(el=>el.open),true);
  assert.match(await card.innerText(),/小火龙/);
  await page.evaluate(()=>PCP_APP.sample(true,{owner:11}));
  assert.equal(await root.evaluate(el=>el.open),false);
  assert.equal(await goals.evaluate(el=>el.open),false);
  await open();
  await page.evaluate(()=>{Date.now=()=>Date.parse('2026-12-24T22:00Z');PCP_APP.sample(true,{owner:11})});
  assert.equal(await root.evaluate(el=>el.open),false);
  const raid=page.locator('#dailydet');
  const show=async (done,options={})=>page.evaluate(([d,o])=>PCP_APP.sample(d,{raid:true,...o}),[done,options]);
  const opened=()=>raid.evaluate(el=>el.open);
  await show(false);assert(await opened());
  await show(true);assert(!await opened());
  await tap(raid.locator('>summary'));assert(await opened());
  await show(true);assert(await opened());
  await page.evaluate(()=>PCP_APP.sample(true));
  await show(true);assert(await opened());
  await show(true,{owner:12});assert(!await opened());
  await show(true,{owner:12,reroll:true});assert(await opened());
  await tap(raid.locator('>summary'));assert(!await opened());
  await show(true,{owner:12,reroll:true});assert(!await opened());
  await show(true,{owner:12,reroll:true,boss:7});assert(await opened());
  await tap(raid.locator('>summary'));assert(!await opened());
  await page.evaluate(()=>{Date.now=()=>Date.parse('2026-12-25T22:00Z')});
  await show(true,{owner:12,reroll:true,boss:7});assert(await opened());
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,height,'home summary, touch/expand, reset, completed, stable layout');
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
