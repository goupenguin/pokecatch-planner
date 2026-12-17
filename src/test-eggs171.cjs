const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:740}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.setContent('<main><div id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top">游戏</div></div></div></main>');
 for(const f of ['core','pichu'])await p.addScriptTag({path:'chrome/'+f+'.js'});
 await p.evaluate(key=>{
 window.s={seed:{since:456,id:123},eggLaid:24,eggs:[],mons:[],dexCaught:[17201]};
 window.refresh=PCP.pichu.mount(()=>s,key,()=>false);
 },require('./data/wild.json').key);
 const box=p.locator('[data-pcp=eggs171]');
 assert.equal(await box.count(),1);assert.match(await box.innerText(),/下一颗 #25/);
 assert.equal(await box.locator('tr').count(),0);
 await box.locator(':scope>summary').click();
 await box.locator('details[data-egg-sequence]>summary').click();
 assert.equal(await box.locator('tr').count(),25);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
 await p.evaluate(()=>{s={...s,eggLaid:25,eggs:[{id:172,k:24,known:true,shiny:true}]};refresh()});
 assert.match(await box.textContent(),/已记录 ✨ 异色/);
 assert(await box.locator('table').isVisible());
 await p.evaluate(()=>{s={...s,seed:{since:9,id:7},eggs:[],eggLaid:0,dexCaught:[]};refresh()});
 assert(!await box.locator('table').isVisible());assert.equal(await p.locator('#pcp-pichu').count(),1);
 await p.evaluate(()=>{document.querySelector('.pen-panel').innerHTML='<div class="pen-top">游戏</div>'});
 await box.waitFor();assert.equal(await box.count(),1);
 await p.evaluate(()=>{window.__pcpAFK=()=>true;refresh()});assert.equal(await box.count(),0);
 assert.deepEqual(errors,[]);console.log('PASS native 320px, empty, owned, slot, account, Pichu, redraw, AFK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
