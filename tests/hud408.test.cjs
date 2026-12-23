'use strict';
// Run with PCP_PLAYWRIGHT or an installed Playwright. The old HUD module is
// bundled here as a test fixture only through the archived source tree.
const run=require('./page407.cjs'),assert=require('node:assert/strict');
const browser=process.env.ENGINE407||'chromium';
async function addOld(page){
 await page.addScriptTag({path:'src/content/hud.js'});
 await page.addScriptTag({path:'src/content/sidebar-nav.js'});
 await page.evaluate(()=>{
   window.PCP_HUD_INSTANCE=window.PCP_HUD.createHudController();
   PCP_HUD_INSTANCE.render(true);PCP_SIDEBAR_NAV.initSidebarNav();
   let c=document.createElement('section');c.id='screen-casino';
   c.innerHTML='<div class="pcp-native-slot" data-pcp-slot="casino">极速老虎机</div>';
   document.body.append(c);
 });
}
async function test(page,errors){
 const w=page.viewportSize().width;
 const oldFirst=w===820;
 await page.evaluate(()=>{
   const nav=document.createElement('nav');nav.id='tabs';nav.style.cssText='width:168px';
   nav.innerHTML='<button data-screen="friends">好友</button><button data-screen="shop">商店</button>';
   window.nativeClicks=0;window.friendBefore=nav.firstChild;
   nav.firstChild.onclick=()=>nativeClicks++;
   document.body.prepend(nav);
 });
 if(!oldFirst)await page.waitForTimeout(110);
 await addOld(page);
 if(oldFirst)await page.addScriptTag({path:'chrome/game.js'});
 await page.waitForTimeout(230);
 const hud=page.locator('[data-pcp=minbar]:visible,#pcp-v4-hud:visible');
 const old=page.locator('#pcp-v4-hud');
 assert.equal(await old.count(),1);
 assert.equal(await hud.count(),1,'two visible HUDs');
 assert.equal(await old.isVisible(),false);assert.equal(await page.locator('[data-pcp-slot=casino]').isVisible(),false);
 const toggle=page.locator('#tabs > [data-pcp-hud]:visible'),head=page.locator('#tabs [data-grp=hitech]:visible .nav-grp-h');
 assert.equal(await toggle.count(),1);assert.equal(await head.count(),1);
 await toggle.tap();assert.equal(await hud.count(),0);
 await page.evaluate(()=>{PCP_HUD_INSTANCE.render(true);window.__pcpBarRefresh()});await page.waitForTimeout(100);
 assert.equal(await hud.count(),0);
 await toggle.tap();assert.equal(await hud.count(),1);
 await head.tap();assert.equal(await head.getAttribute('aria-expanded'),'true');
 const go=page.locator('#tabs [data-pcp-nav=candy]:visible');
 assert.equal(await go.count(),1);assert.equal(await page.locator('#tabs [data-pcp-nav=legacy]:visible').count(),1);
 await page.evaluate(()=>{PCP_HUD_INSTANCE.render(true);PCP_SIDEBAR_NAV.mountSidebarNav()});
 await page.waitForTimeout(100);
 assert.equal(await hud.count(),1);assert.equal(await old.isVisible(),false);
 if(process.env.PCPQA)await page.screenshot({path:process.env.PCPQA+'/single-'+browser+'-'+w+'.png'});
 await head.click();assert.equal(await head.getAttribute('aria-expanded'),'false');
 await page.locator('#tabs [data-screen=friends]').click();
 assert.ok(await page.evaluate(()=>nativeClicks===1&&friendBefore===document.querySelector('#tabs [data-screen=friends]')));
 await head.click();await go.click();await page.waitForSelector('iframe[data-pcp=panel]',{state:'attached'});
 assert.match(await page.locator('iframe[data-pcp=panel]').getAttribute('src'),/jump=candy/);
 assert.equal(await hud.count(),0);
 assert.deepEqual(errors,[]);console.log('PASS single',browser,w,oldFirst?'legacy first':'legacy last');
}
(async()=>{for(const [width,height]of [[390,844],[820,1180],[1280,800]])await run(test,{width,height,mini:true})})().catch(e=>{console.error(e);process.exitCode=1});
