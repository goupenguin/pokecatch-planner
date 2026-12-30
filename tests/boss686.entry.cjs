'use strict';
// The same real title, button and isolated 0.6.354 app as AWAY685. Never
// open a live profile or let the fixture contact an external service.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const ext=path.resolve(process.env.EXT669||'chrome'),script=process.argv.includes('script');
async function run(i,delay){
 const ctx=await pw.chromium.launchPersistentContext('',{
   headless:true,executablePath:pw.chromium.executablePath(),proxy:{server:'http://127.0.0.1:9'},
   viewport:[{width:390,height:844},{width:820,height:1180},{width:1280,height:800}][i%3],
   args:script?['--disable-extensions']:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 let loads=0;
 try{
  const body=document677({runtime:true,live:true,plain:true,auto685:true,script});
  await ctx.route('**/*',r=>{
   const u=r.request().url();
   if(/^(?:chrome-extension|blob|data):/.test(u))return r.continue();
   if(u===host){loads++;return r.fulfill({contentType:'text/html',body})}
   if(u===gameFile||u===host+'fixture.js')return r.fulfill({contentType:'text/javascript',body:u===gameFile?app:fs.readFileSync('pcplanner.user.js','utf8')});
   if(u.startsWith(host+'?clock='))return r.fulfill({status:200,headers:{date:new Date().toUTCString()}});
   return r.abort();
  });
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  await page.goto(host,{waitUntil:'domcontentloaded'});await page.bringToFront();
  const start=page.locator('[data-pcp=away-start]'),panel=page.locator('[data-pcp=away-auto]');
  await start.waitFor();await page.waitForTimeout(delay);
  const mode=['first','5','10'][i%3];
  await page.locator('[aria-label=离线捕获目标]').selectOption(mode);
  const before=await page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('gachamon-save-v1')),a=s.adv;
   return [a.node,a.battle?.kind||null,!!a.nodes?.[a.node]?.way,a.battle?.enemies?.[0]?.id===150,!!a.battle?.enemies?.[0]?.shiny,
     Math.round(Date.now()-s.lastTick),document.querySelector('[data-pcp=boss-live]')?.innerText?.split('\n')[0].slice(0,12)];
  });
  const at=Date.now();
  await start.click();
  await page.locator('[data-pcp=away-repeat]').click();
  for(let x=0;x<30&&loads===1;x++)await page.waitForTimeout(100);
  if(loads===1){
    const msg=await page.locator('[data-pcp=boss-live]').innerText();
    console.log('BLOCK',i,delay,before,JSON.stringify(msg.slice(0,165)));return false;
  }
  await panel.waitFor();
  const note=await panel.innerText();
  assert.match(note,/普通超梦/);
  const took=Date.now()-at;
  await panel.locator('[data-pcp=away-toggle]').click();
  await page.waitForFunction(()=>document.querySelector('[data-pcp=away-auto]')?.innerText.includes('已暂停'));
  await panel.locator('[data-pcp=away-end]').click();
  assert.equal(await panel.count(),0);
  assert.equal(loads,2);
  console.log('START',i,delay,JSON.stringify(before),took);return true;
 }finally{await ctx.close()}
}
(async()=>{
 const delays=[2100,2100,2100,2100,2100,2100,300,700,1000,1530,1950,2590,3010,3450,4120,4900,5600,6450];
 const cases=delays.map((d,i)=>[i,d]),rows=[];
 await Promise.all([1,2].map(async()=>{while(cases.length)rows.push(await run(...cases.shift()))}));
 console.log('TOTAL',rows.filter(Boolean).length,rows.length);assert(rows.every(Boolean));
})().catch(e=>{console.error(e);process.exitCode=1});
