'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),box=page.locator('#pcp-night216'),panel=box.locator('#pcp-book216');
 const select=panel.locator('select'),rows=panel.locator('li'),retry=panel.getByText('刷新',{exact:true});
 const log=()=>page.evaluate(async()=>browser.storage.local.get('pcpSnipeLog_bwxf6k6oveyf'));
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const before=await save(),initial=await log();
 await page.evaluate(()=>{
   window.copies=[];window.policy='allow';
   Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
     if(policy==='deny')throw Error('denied');
     if(policy==='hold')await new Promise(ok=>{window.finishCopy=ok});
     copies.push(text);
   }}});
 });
 const show=async()=>{
   if(!await box.isVisible())await hud.click();
   await box.getByRole('searchbox').fill('狙击 战报');
   await box.locator('[data-find216=results]').click();
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 for(const [width,height] of [[280,640],[768,360],[320,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>scrollTo(0,389));
   await show();await rows.first().waitFor();
   assert.equal(await panel.count(),1);assert.equal(await rows.count(),5);
   assert.match(await rows.nth(0).textContent(),/已捕获 · 皮卡丘 #10/);
   assert.match(await rows.nth(1).textContent(),/遇到未捕获.*#11/);
   assert.match(await rows.nth(2).textContent(),/待确认.*#12/);
   assert.match(await rows.nth(3).textContent(),/错过或解除.*#13/);
   assert.match(await rows.nth(4).textContent(),/待确认.*#14/);
   assert.match(await panel.innerText(),/记录外持有.*#12/);
   assert.equal(await panel.locator('img,iframe').count(),0);
   for(const [status,n] of [['caught',1],['missed',1],['pending',2],['uncaught',1]]){
     await select.selectOption(status);assert.equal(await rows.count(),n);
   }
   assert.match(await rows.first().textContent(),/实出 雷丘/);
   await rows.getByText('看经过').click();
   assert.match(await rows.innerText(),/后台 重置 .*核对战斗/);
   await rows.getByText('收起经过').click();
   assert.doesNotMatch(await rows.innerText(),/核对战斗/);
   await rows.locator('summary').click();
   const copy=rows.getByRole('button',{name:'复制本条'}),preview=rows.locator('textarea');
   const expected='狙击 · 遇到未捕获 · 目标 25 · 实出 26\n目标章节 ? · 战斗章节 0 · 节点 3\n1 · 章节 ? · 节点 ? · 后台 · 重置';
   assert.equal(await preview.inputValue(),expected);
   const count=()=>page.evaluate(()=>copies.length),n=await count();
   await copy.evaluate(el=>el.click());assert.equal(await count(),n);
   await page.evaluate(()=>{policy='deny'});await copy.click();
   await rows.getByText('请长按预览手动复制').waitFor();
   assert.equal(await count(),n);
   assert(await preview.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
   await page.evaluate(()=>{policy='allow'});await copy.click();
   await rows.getByText('已复制本条').waitFor();
   assert.equal(await count(),n+1);assert.equal(await page.evaluate(()=>copies.at(-1)),expected);
   await page.evaluate(()=>{policy='hold';window.finishCopy=null});await copy.click();
   await page.waitForFunction(()=>!!window.finishCopy);
   assert(await copy.isDisabled());
   await retry.click();await rows.first().waitFor();
   await page.evaluate(()=>finishCopy());assert.doesNotMatch(await panel.textContent(),/已复制本条/);
   assert.equal(await select.inputValue(),'uncaught');
   assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await box.locator('.bookToggle216').click();
   assert.equal(await rows.count(),0);
   await box.locator('summary').click();
   assert.equal(await page.evaluate(()=>scrollY),389);
 }
 assert.deepEqual(await log(),initial);assert.equal(await save(),before);
 await page.evaluate(()=>{window.failLog=true});
 await show();await panel.getByText(/读取失败/).waitFor();
 await retry.click();await rows.first().waitFor();
 assert.equal(await rows.count(),5);
 // Old promises must never overwrite a newer read or repopulate a closed drawer.
 const delay=async()=>{
   await page.evaluate(()=>{window.holdLog=true;window.releaseLog=null});
   await retry.click();await page.waitForFunction(()=>!!window.releaseLog);
 };
 await delay();await retry.click();await rows.first().waitFor();
 await page.evaluate(()=>releaseLog());assert.equal(await rows.count(),5);
 await delay();await box.locator('.bookToggle216').click();
 await page.evaluate(()=>releaseLog());assert.equal(await rows.count(),0);
 await show();await rows.first().waitFor();await delay();
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;localStorage.setItem(k,JSON.stringify(s));releaseLog();
 });
 await page.waitForFunction(()=>!document.querySelector('#pcp-book216 li')&&document.querySelector('#pcp-book216').hidden);
 await page.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===46);
 await show();await panel.getByText(/暂无狙击记录/).waitFor();assert.equal(await rows.count(),0);
 assert.deepEqual(await log(),initial);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS HUD report, exact shiny catch vs encounter, wrong form, trade, malformed data, retries, delayed reads, owner isolation and scroll');
},async()=>{
 document.body.style.height='2400px';
 const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
 s.mons.push({uid:101,id:25,wk:10,shiny:true},{uid:102,id:25,wk:11,shiny:true,ot:'other'},{uid:103,id:26,wk:12,shiny:true},{uid:104,id:25,wk:13});
 localStorage.setItem(k,JSON.stringify(s));
 const key='pcpSnipeLog_bwxf6k6oveyf',local=browser.storage.local,get=local.get;
 const record=(at,status)=>({id:25,at,status,when:Date.now()-at*1000,place:'<img src=x>',reason:'待同步',report:{actualId:26,target:'https://private.invalid/',encounterCh:0,encounterNode:3,seed:'private',steps:[{when:Date.now(),n:9,hidden:true,reset:true,text:'核对战斗'}]}});
 await local.set({[key]:[record(10,'pending'),record(11,'uncaught'),record(12,'pending'),record(13,'missed'),record(14,'constructor'),null,record(12,'missed'),record(-1,'caught')]});
 local.get=async id=>{
   if(id===key&&window.failLog){window.failLog=false;throw Error('read')}
   if(id===key&&window.holdLog){window.holdLog=false;return new Promise(ok=>{window.releaseLog=()=>ok({[key]:[]})})}
   return get(id);
 };
}).catch(e=>{console.error(e);process.exitCode=1});
