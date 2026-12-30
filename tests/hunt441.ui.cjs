'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file='chrome'+u.pathname;
  if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
  return r.abort();
 });
 await page.addInitScript(()=>{
  const store=window.huntStore441={};
  window.browser={runtime:{id:'offline',getURL:t=>location.origin+'/'+t,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
 });
 await page.goto('http://localhost/planner.html');
 await page.waitForFunction(()=>window.PCP_APP?.data()?.wild);
 await page.evaluate(()=>{
  const mons=[25,9,3,6,26,49].map((id,j)=>({id,uid:j+1,level:60,rank:2}));
  const s=PCP.slim({trainer:{since:123,id:4},adv:{chapter:1,unlocked:12,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],wildN:100,mega:{},elite:{}},{});
  window.huntFixture441=s;PCP_APP.setSnap(s,'离线测试');
 });
 const button=s=>page.locator(s+':visible').first(),tap=async s=>{
   const old=await button(s).getAttribute('aria-pressed');
   await button(s)[width<1000?'tap':'click']();
   if(old!==null)await button(s+'[aria-pressed="'+(old!=='true')+'"]').waitFor();
 };
 await tap('[data-t=wild]');
 const manual='[data-hunt-priority=manual]',auto='[data-hunt-priority=auto]',fill='[data-auto-hunt]';
 const pressed=async s=>button(s).getAttribute('aria-pressed');
 await button(manual).waitFor().catch(async e=>{console.error(await page.locator('#main').innerText().then(t=>t.slice(0,170)),errors);throw e});
 assert.equal(await pressed(manual),'true');assert.equal(await pressed(auto),'false');
 await tap(auto);
 assert.equal(await pressed(auto),'true');assert.equal(await pressed(manual),'false');
 assert(await page.evaluate(()=>PCP.autoPref(huntStore441.pcpWildLockQueue,huntFixture441).autoPriority441));
 await button(auto).scrollIntoViewIfNeeded();
 const inspect=()=>button(auto).evaluate(b=>{
   const group=b.parentElement,buttons=[...group.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
   return {bounds:buttons.map(r=>[r.x,r.y,r.width,r.height]),over:Math.max(group.scrollWidth-group.clientWidth,document.documentElement.scrollWidth-innerWidth),
     collision:buttons.some((r,i)=>buttons.slice(i+1).some(t=>r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top))};
 });
 const before=await inspect();assert(!before.collision&&before.over<=1,JSON.stringify(before));
 await page.waitForTimeout(250);assert.deepEqual(await inspect(),before);
 if(shots){fs.mkdirSync(shots,{recursive:true});await page.screenshot({path:shots+'/hunt441-'+engine+'-'+width+'.png'})}
 assert.equal(await button(fill).count(),0);
 await tap('[data-ws-toggle="ws-queue"]');
 await tap(manual);assert.equal(await pressed(auto),'false');assert.equal(await pressed(fill),'true');
 await tap(auto);await tap(fill);assert.equal(await pressed(auto),'false');assert.equal(await pressed(fill),'false');
 await tap(fill);assert.equal(await pressed(manual),'true');
 assert.deepEqual(errors,[]);await page.close();console.log('PASS',engine,width,height);
}
(async()=>{const browser=await play[engine].launch({headless:true});try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
