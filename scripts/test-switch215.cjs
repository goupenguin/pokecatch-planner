const {chromium,firefox}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,firefox]){
 const b=await engine.launch({headless:true,executablePath:engine===chromium?process.env.CHROMIUM_PATH:undefined});
 try{
 const page=await b.newPage({viewport:{width:340,height:780},timezoneId:'Asia/Shanghai'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<meta charset="utf-8"><body></body>');
 for(const f of ['core','calc','farm150'])await page.addScriptTag({path:'chrome/'+f+'.js'});
 await page.evaluate(()=>{document.body.innerHTML=PCFarm150.html({story:{unlocked:101},mons:[],items:{},team:[]})});
 await page.locator('[data-switch215] summary').first().click();
 await page.waitForSelector('[data-route215]',{timeout:4000});
 const count=await page.evaluate(()=>{
   const route=document.querySelector('[data-route215]'),metric=document.querySelector('[data-metric215]');
   let n=0;
   for(const option of route.options)for(let i of [0,1]){
     route.value=option.value;metric.value=i;metric.dispatchEvent(new Event('change',{bubbles:true}));
     const box=document.querySelector('[data-board215]');
     if(box.querySelectorAll('details').length!==3||/undefined|NaN|Infinity/.test(box.textContent)||[...box.querySelectorAll('details')].some(x=>x.querySelectorAll('p').length>10))throw Error(option.textContent);
     n++;
   }return n;
 });
 assert.equal(count,112);assert.deepEqual(errors,[]);console.log(engine.name(),count,'PASS');
 }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1})
