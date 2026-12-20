'use strict';
// Exercise the actual extension listener with synthetic, in-memory browser
// APIs only. No tabs, OS notifications, backup files or trades are created.
const fs=require('node:fs'),assert=require('node:assert/strict');
const bg=fs.readFileSync(__dirname+'/bg.js','utf8');
const start=bg.indexOf('function utility216('),end=bg.indexOf('// Initial scheduling',start);
assert(start>0&&end>start);
for(const pkg of ['chrome','firefox']){
 const m=require('../'+pkg+'/manifest.json');
 assert.equal(m.options_ui.page,'backup.html');
 assert(!m.permissions.includes('notifications'));
}
require('./native-fixture216.cjs')(async(page,errors)=>{
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const box=page.locator('[data-pcp=nightHud216]'),hud=page.locator('[data-pcp=hud-night]');
 const panel=box.locator('#pcp-options216'),msg=panel.locator('[role=status]');
 const control=key=>panel.locator('[data-option216='+key+']');
 const read=()=>page.evaluate(()=>browser.storage.local.get(['pcpPref','pcpTradeAnno']));
 const original=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.evaluate(()=>{
   window.audit216={tabs:[],tests:0};
   browser.tabs={create:async row=>{audit216.tabs.push(row);return {id:9}}};
   browser.runtime.onMessage.addListener=f=>window.bridge216=f;
   window.sender216={tab:{id:1},url:'https://pokecatch-online.app/',id:browser.runtime.id};
   const fallback=browser.runtime.sendMessage;
   browser.runtime.sendMessage=m=>m.pcp==='ui-utility216'?new Promise(resolve=>{
     const result=bridge216(m,sender216,resolve);if(result!==true)resolve(null);
   }):fallback(m);
 });
 await page.addScriptTag({content:'(()=>{const B=window.browser;'+bg.slice(start,end)+'})();'});
 const find=async(key,query)=>{
   if(!await box.isVisible())await hud.click();
   await box.getByRole('searchbox').fill(query);
   await box.locator('[data-find216=opt-'+key+']').click();
   await page.waitForFunction(k=>document.activeElement?.dataset.option216===k,key);
   assert.equal(await panel.count(),1);
 };
 for(const [width,height] of [[280,600],[760,360],[320,750]]){
   await page.setViewportSize({width,height});
   await find('trade','交换 标注');
   const trade=control('trade');
   assert(await trade.isChecked());
   await trade.click();await msg.getByText(/已关闭/).waitFor();
   assert.equal((await read()).pcpTradeAnno,false);
   await trade.click();await msg.getByText(/已开启/).waitFor();
   assert.equal((await read()).pcpTradeAnno,true);
   await find('dock','宽屏 侧栏');
   const dock=control('dock');
   await dock.click();await msg.getByText(/已开启/).waitFor();
   assert.deepEqual((await read()).pcpPref,{widthPct:45,extra:18,mode:'side',float:true,docked:true});
   await dock.click();await msg.getByText(/已关闭/).waitFor();
   assert.equal((await read()).pcpPref.docked,false);
   const offset=await box.evaluate(n=>n.scrollTop);
   await page.evaluate(()=>{for(let i=0;i<3;i++)window.dispatchEvent(new Event('pcp-save-ready'))});
   assert.equal(await box.evaluate(n=>n.scrollTop),offset);
   assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await box.locator(':scope > summary').click();await box.waitFor({state:'hidden'});
 }
 await find('test','测试 通知');
 await control('test').click();await msg.getByText(/没有系统通知权限/).waitFor();
 await page.evaluate(()=>{
   browser.notifications={create:async id=>{audit216.tests++;return id}};
   browser.runtime.getManifest=()=>({version:'2.1.15',permissions:['notifications']});
 });
 await control('test').click();await msg.getByText(/系统已接收/).waitFor();
 await find('backup','备份');
 assert.deepEqual(await page.evaluate(()=>audit216),{tests:1,tabs:[]});
 await control('backup').evaluate(n=>n.click());
 assert.equal(await page.evaluate(()=>audit216.tabs.length),0);
 await control('backup').click();await msg.getByText(/已打开扩展备份页/).waitFor();
 assert.deepEqual(await page.evaluate(()=>audit216.tabs),[{url:new URL('/backup.html',page.url()).href}]);
 assert(await page.evaluate(()=>{
   const m={pcp:'ui-utility216',op:'backup'},no=()=>{throw Error('unexpected receipt')};
   return [bridge216(m,{...sender216,id:'other'},no),bridge216(m,{...sender216,url:'https://invalid.local/'},no),
     bridge216({...m,op:'trade'},sender216,no)].every(x=>x===undefined);
 }));
 await page.evaluate(()=>browser.storage.local.set({pcpTradeAnno:false}));
 assert(!await control('trade').isChecked());
 await page.evaluate(()=>{
   const store=browser.storage.local,set=store.set;
   store.set=patch=>{store.set=set;return Promise.reject(Error('offline'))};
 });
 await control('trade').click();await msg.getByText(/未收到回执/).waitFor();
 assert(!await control('trade').isChecked());
 await page.evaluate(()=>{
   const store=browser.storage.local,get=store.get;
   store.get=k=>{if(!Array.isArray(k)||!k.includes('pcpTradeAnno'))return get(k);
     store.get=get;return new Promise(resolve=>window.allow216=()=>resolve(get(k)))};
 });
 await control('trade').click();await page.waitForFunction(()=>!!window.allow216);
 await box.locator(':scope > summary').click();await box.waitFor({state:'hidden'});
 await page.evaluate(()=>allow216());
 await find('trade','异色交换');assert(!await control('trade').isChecked());
 assert.equal((await read()).pcpTradeAnno,false);
 assert.equal(await page.evaluate(()=>audit216.tabs.length),1);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),original);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS HUD trade hints, dock, backup and notification receipts, denial, trusted click, close, rotate and scroll');
},async()=>browser.storage.local.set({pcpPref:{widthPct:45,extra:18}})).catch(e=>{console.error(e);process.exitCode=1});
