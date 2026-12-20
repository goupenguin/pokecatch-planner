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
 const policy=page.locator('[data-policy216]');
 assert.equal(await policy.inputValue(),'pair');
 for(const name of ['late','all']){
   await policy.selectOption(name);
   const checked=await page.evaluate(name=>{
     const route=document.querySelector('[data-route215]'),metric=document.querySelector('[data-metric215]');
     let n=0;
     for(const option of route.options)for(const i of [0,1]){
       route.value=option.value;metric.value=i;metric.dispatchEvent(new Event('change',{bubbles:true}));
       const lists=document.querySelectorAll('[data-board215] details');
       const r=PCFarm150.switchReport216(+option.value,i);
       const expected=[name==='late'?r.groups[2]:r.all,r.groups[0],r.groups[1]];
       if(lists.length!==3||!lists[0].open)throw Error('lost rankings');
       lists.forEach((list,j)=>{
         const want=expected[j].slice(0,10).map((row,k)=>(k+1)+'　'+r.line(row));
         const actual=[...list.querySelectorAll('p')].map(row=>row.textContent);
         if(want.join('|')!==actual.join('|'))throw Error('wrong rank '+option.value+'/'+i+'/'+j);
       });
       n++;
     }
     return n;
   },name);
   assert.equal(checked,112);assert.deepEqual(errors,[]);console.log(engine.name(),name,checked,'PASS');
 }
 await policy.selectOption('pair');
 assert.match(await page.locator('[data-board215] summary').first().innerText(),/按车头择优/);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1})
