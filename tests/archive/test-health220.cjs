const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 const page=await browser.newPage({viewport:{width:320,height:680}});
 await page.setContent('<div data-pcp=minbar></div>');
 await page.evaluate(()=>{
   window.t=Date.now();
   window.b=Object.assign(new EventTarget(),{level:.32,charging:true});
   window.s={owner:'one',count:1,battle:true,battery:b,team:6,deadlines:()=>[{kind:'mega',title:'超级石结束',at:t+600000}]};
   window.__pcpHealthInput220=()=>s;
 });
 await page.addScriptTag({path:'chrome/hud-health.js'});
 const hud=page.locator('[data-pcp=health220]');
 assert.match(await hud.innerText(),/32%.*充电.*超级石/);
 await page.evaluate(()=>{b.charging=false;b.dispatchEvent(new Event('chargingchange'))});
 assert.match(await hud.innerText(),/充电已断开/);
 await hud.click();
 assert.match(await page.locator('dialog').innerText(),/主力已匹配 6/);
 await page.evaluate(()=>{for(let i=1;i<=60;i++){if(i<=30)s.count++;b.level=.32-i*.003;__pcpHealth220(t+i*15000)}});
 assert.match(await page.locator('dialog').innerText(),/估余/);
 assert.match(await hud.innerText(),/无进展/);
 await page.evaluate(()=>{s.blocked='野生异色保护';__pcpHealth220(t+910000)});
 assert.match(await hud.innerText(),/野生异色保护/);
 await page.evaluate(()=>{s.owner='two';s.battery=null;s.blocked=null;__pcpHealth220(t+920000)});
 assert.doesNotMatch(await hud.innerText(),/无进展|放电|场\/分/);
 await page.locator('input').nth(2).uncheck();
 assert.doesNotMatch(await hud.innerText(),/战斗中/);
 await page.locator('dialog button').click();
 console.log('PASS 320px battery, runtime, deadline, stall, shiny, owner, preferences');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
