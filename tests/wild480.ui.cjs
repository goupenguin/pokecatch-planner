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
  const mons=Object.keys(PCP_APP.data().species.sp).map((id,j)=>({id:Number(id),uid:j+1,shiny:true,level:60,rank:2}));
  const s=PCP.slim({trainer:{since:123,id:4},adv:{chapter:1,unlocked:12,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],wildN:100,mega:{},elite:{},vivz:{z:'cn'}},{});
  window.huntStore441['pcpSnipeLog_'+PCP.ugOwner(s)]=[{when:Date.now(),id:25,at:71,status:'uncaught',reason:'未捕获',report:{actualId:25,encounterCh:1,encounterNode:2,odds:.15882,steps:[]}}];
  window.huntFixture441=s;PCP_APP.setSnap(s,'离线测试');
 });
 const button=s=>page.locator(s+':visible').first(),tap=async s=>{
   const old=await button(s).getAttribute('aria-pressed');
   await button(s)[width<1000?'tap':'click']();
   if(old!==null)await button(s+'[aria-pressed="'+(old!=='true')+'"]').waitFor();
 };
 await tap('[data-t=wild]');
 const box=page.locator('#wild-results'),summary=page.locator('[data-fold="snipe-book"] > summary');
 try{
   await box.locator('[data-wempty="owned"]').waitFor({state:'visible'});
   assert(await box.locator('[data-wid]').count()>0);
   assert.equal(await box.locator('[data-wq-del]').count(),0);
   const over=await box.evaluate(x=>Math.max(document.documentElement.scrollWidth-innerWidth,x.scrollWidth-x.clientWidth,
     ...[...x.querySelectorAll('button,.wild-row,.wild-empty-rec')].map(e=>e.scrollWidth-e.clientWidth)));
   assert(over<=1,'overflow '+over);
   assert.match(await summary.innerText(),/记录不足/);
   await summary.click();
   const report=await page.locator('[data-fold="snipe-book"]').innerText();
   assert.match(report,/可能已换成经验糖/);assert.doesNotMatch(report,/已换经验糖，未入包/);assert.match(report,/15.9%/);assert.doesNotMatch(report,/遇到未捕获/);
   await tap('[data-wfilt=have]');
   await page.locator('.ws-chosen').waitFor();
   assert.match(await page.locator('.ws-chosen').innerText(),/已有/);
   assert.equal(await page.locator('#wild-owned').inputValue(),'have');
   assert.equal(await box.locator('[data-wempty]').count(),0);
   assert.equal(await page.evaluate(()=>!!huntStore441.pcpWildLockQueue),false);
   await page.evaluate(()=>PCP_APP.setSnap({...huntFixture441,wildN:null,battles:4000},'离线测试'));
   await page.getByText('等待野生序号同步',{exact:false}).first().waitFor();
   assert.equal(await page.locator('[data-wlock]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,'all owned, legacy receipt, stored choice, no false ordinal');
 }catch(e){
  console.error(errors,(await page.locator('#main').innerText()).substring(0,640));throw e;
 }finally{await page.close()}
}
(async()=>{const browser=await play[engine].launch({headless:true});try{for(const [w,h] of [[390,844],[820,1180]])await run(browser,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
