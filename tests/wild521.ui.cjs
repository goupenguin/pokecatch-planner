'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function run(browser,width,height){
 const fixtureOrigin=engine==='firefox'?await require('./static454.cjs')():'http://localhost';
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file='chrome'+u.pathname;
  if(u.origin===fixtureOrigin&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
  return r.abort();
 });
 await page.addInitScript(()=>{
  const store=window.huntStore441={};
  window.browser={runtime:{id:'offline',getURL:t=>location.origin+'/'+t,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
 });
 await page.goto(fixtureOrigin+'/planner.html');
 await page.waitForFunction(()=>window.PCP_APP?.data()?.wild);
 await page.evaluate(()=>{
  window.queries521=0;window.unsafe521=false;
  const post=Worker.prototype.postMessage;
  Worker.prototype.postMessage=function(m,...args){
    if(m.t==='options521'){
      queries521++;
      if(JSON.stringify(m).includes('PRIVATE'))unsafe521=true;
    }
    return post.call(this,m,...args);
  };
  const mons=[1,4,7,16,19,81].map((id,i)=>({id,uid:i+1,level:10,nick:'PRIVATE'}));
  const s=PCP.slim({trainer:{since:651,id:8,name:'PRIVATE'},adv:{chapter:1,unlocked:12,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],wildN:10,items:{'razz-berry':1},mega:{},elite:{},vivz:{z:'cn'}},{});
  s.wildPace={at:Date.now(),ms:1500,n:10,owner:PCP.ugOwner(s)};
  s.capture505={on:true,shiny:true,target:'new',full:false};
  window.s521=s;
  PCP_APP.setSnap(s,'离线测试');
  });
 const button=s=>page.locator(s+':visible').first(),tap=async s=>{
   const old=await button(s).getAttribute('aria-pressed');
   await button(s)[width<1000?'tap':'click']();
   if(old!==null)await button(s+'[aria-pressed="'+(old!=='true')+'"]').waitFor();
 };
 await tap('[data-t=wild]');
 const box=page.locator('#wild-results'),card=box.locator('[data-combo521]');
 try{
   const comboFold=box.locator('[data-fold="wild-combo690"]');
   await comboFold.locator('>summary').click();
   const hit=card.filter({hasText:'本期可试'});
   await hit.waitFor();
   const full=await card.innerText();
   assert.match(full,/蔓莓果 ×1/);assert.match(full,/序号 #140/);assert.match(full,/还差 131 只/);
   assert.equal(await card.locator('[data-wlock],[data-wq-del]').count(),0);
   assert.equal(await page.evaluate(()=>queries521),1);
   assert.equal(await page.evaluate(()=>unsafe521),false);
   const over=await card.evaluate(x=>Math.max(x.scrollWidth-x.clientWidth,document.documentElement.scrollWidth-innerWidth));
   assert(over<=1,'overflow '+over);
   await page.evaluate(()=>PCP_APP.setSnap({...s521,money:4555},'离线测试'));
   await hit.waitFor();assert.equal(await page.evaluate(()=>queries521),1);
   await page.evaluate(()=>PCP_APP.setSnap({...s521,items:{}},'离线测试'));
   await card.getByText('重查本期组合').waitFor();
   assert.doesNotMatch(await card.innerText(),/本期可试/);
   await tap('[data-retry521]');
   await card.filter({hasText:'换图或等待也没找到'}).waitFor();
   assert.equal(await page.evaluate(()=>queries521),2);
   await page.evaluate(()=>PCP_APP.setSnap({...s521,seed:{id:5,since:651}},'离线测试'));
   await card.filter({hasText:'遇怪速度稳定'}).waitFor({state:'attached'});
   assert.equal(await comboFold.evaluate(e=>e.open),false,'new player starts collapsed');
   await comboFold.locator('>summary').click();
   await card.filter({hasText:'遇怪速度稳定'}).waitFor();
   assert.doesNotMatch(await card.innerText(),/本期可试|#140/);
   assert.equal(await page.evaluate(()=>s521.items['razz-berry']),1);
   assert.equal(await page.evaluate(()=>!!huntStore441.pcpWildLockQueue),false);
   assert.deepEqual(errors,[]);
   console.log('PASS options521',engine,width,'one scan, inventory, owner, no consumption or booking');
 }catch(e){
   console.error(errors,(await box.innerText()).slice(0,520));throw e;
 }finally{await page.close()}
}
(async()=>{const browser=await play[engine].launch({headless:true});try{for(const [w,h] of [[320,740],[820,1180]])await run(browser,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
