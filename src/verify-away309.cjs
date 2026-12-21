const {chromium}=require('playwright'),path=require('path'),assert=require('assert/strict');
(async()=>{
 const ext=path.resolve('chrome');
 const c=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 try{
 await c.route(/^https?:/,r=>r.fulfill({contentType:'text/html',body:'<body>offline fixture</body>'}));
 const page=c.pages()[0];await page.goto('https://pokecatch-online.app/');
 const worker=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker');
 for(const minutes of [5,10]){
 const created=c.waitForEvent('page',{timeout:8000});
 await worker.evaluate(async minutes=>{
 const tab=(await chrome.tabs.query({url:'https://pokecatch-online.app/*'}))[0];
 await chrome.scripting.executeScript({target:{tabId:tab.id},func:m=>chrome.runtime.sendMessage({pcp:'away309',minutes:m}),args:[minutes]});
 },minutes);
 const t=await created; console.log(t.url());
 await t.waitForSelector('a:visible',{timeout:5000});
 const stamp=await t.locator('#when').textContent();
 assert.match(stamp,/本地时间/);
 assert(Math.abs(Number(t.url().split(',').pop())-Date.now()-minutes*60000)<5000);
 await t.reload();await t.waitForSelector('a:visible');assert.equal(await t.locator('#when').textContent(),stamp);
 await t.evaluate(()=>{Date.now=()=>Number(location.hash.split(',').pop());document.dispatchEvent(new Event('visibilitychange'))});
 assert.equal(await t.locator('strong').textContent(),'00:00');
 await t.locator('a').click();await page.waitForFunction(()=>!document.hidden,null,{timeout:3000});
 await t.close(); console.log('PASS timer',minutes);
 }
 }finally{await c.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

