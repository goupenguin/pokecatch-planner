'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><main></main><article></article></body>'}));
 await page.goto('http://localhost/');
 for(const f of ['core','tower','view140','farm150'])await page.addScriptTag({path:'chrome/'+f+'.js'});
 const counts=await page.evaluate(async()=>{
   const data={},host=document.querySelector('main'),article=document.querySelector('article');
   window.browser={storage:{local:{async get(keys){return structuredClone(data)},async set(obj){Object.assign(data,structuredClone(obj))}}}};
   let count=0,time=Date.now();
   const day=PCP.ugDate(time);Date.now=()=>time;
   const snap={seed:{id:22,since:1},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},mons:[{i:1,u:1,l:60,w:'box',r:4}],program8:{day,candy:'rock'}};
   const factory=()=>PCInvestView.controller(()=>({terminate(){},postMessage(job){count++;
    this.onmessage({data:{res:{team:[1],kind:'candy',base:{mean:93,pay:{},values:[93]},rows:[],checked:0,total:0}}})}}),'',String);
   const results=[];
   async function enter(c,s=snap){c.mount(host,'candy',s);await new Promise(r=>requestAnimationFrame(r));results.push(count)}
   await PCInvestView.track150({...snap,candy:{last:{day,type:'rock',floor:100}}});
   const c=factory();await enter(c);c.stop();
   time+=30000;await enter(c,{...snap,mons:[{...snap.mons[0],l:68}]});
   if(count!==2||host.textContent.includes('成员已变化'))throw Error('changed lineup must recompute');
   c.stop();const d=factory();await enter(d,{...snap,mons:[{...snap.mons[0],l:68}]});
   if(!host.textContent.includes('1 / 18'))throw Error('missing factory rollup');
   time+=3600001;snap.program8.day=PCP.ugDate();await enter(d);
   await enter(d,{...snap,seed:{id:3,since:2}});
   await enter(d,{...snap,program8:{day:PCP.ugDate(),candy:'water'},seed:{id:3,since:2}});
   [...host.querySelectorAll('button')].find(b=>b.textContent.includes('按当前阵容')).click();
   await new Promise(r=>requestAnimationFrame(r));results.push(count);
   article.innerHTML=PCFarm150.html(snap);
   article.querySelector('[data-form164]').open=true;
   return results;
 });
 assert.deepEqual(counts,[1,2,2,3,4,5,6]);
 await page.locator('[data-earn=spent]').fill('1000');await page.locator('[data-earn=rare]').fill('10');
 assert.match(await page.locator('[data-output]').innerText(),/练满优先/);
 assert(await page.locator('article').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 assert.deepEqual(errors,[]);console.log('PASS hour cache, remount, reload, owner, event change, force, farm calculator',counts);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
