const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><link rel="preload" as="script" href="/bundle/app.c278bcb03f.js"></head><body><div id="screen-adventure"></div><div id="screen-underground" class="active"><div id="ug-root"></div></div><div id="screen-raid"><div id="raid-root"><div id="tower-root"><div class="tw-body"><div class="tw-card">塔</div></div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.4.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:45,since:123},adv:{chapter:0,badges:["Maître Hoenn","Maître Kalos"],unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:[1,4,7,12,15,25].map(id=>({uid:id,id,level:88,rank:4})),team:[1,4,7,12,15,25],travel:{to:['kalos']},stats:{battles:9},under:{opened:[1,3,2,0,7],geodes:[1,2,3,4,5],slots:[]},mega:{},wildN:100,elite:{}}));
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);
 const box=page.locator('[data-pcp=rewards174]:visible');
 await box.waitFor({timeout:6000});await box.locator('summary').click();
 assert.match(await box.innerText(),/化石闪光/);
 assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 const cold=await page.evaluate(()=>PCP.rewardStats174.draws);
 await page.evaluate(()=>{for(let n=0;n<30;n++)window.dispatchEvent(new Event('pcp-save-ready'))});
 assert.equal(await page.evaluate(()=>PCP.rewardStats174.draws),cold);
 await page.evaluate(()=>{
   document.querySelector('#screen-underground').classList.remove('active');
   document.querySelector('#screen-raid').classList.add('active');
 });
 await page.waitForFunction(()=>document.querySelector('#screen-raid [data-pcp=rewards174]'));
 const tower=page.locator('#screen-raid [data-pcp=rewards174]');
 const original=await tower.elementHandle();
 await page.evaluate(()=>{for(let i=0;i<30;i++)window.dispatchEvent(new Event('pcp-save-ready'))});
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 assert.equal(await tower.count(),1);
 assert(await original.evaluate(n=>n.isConnected&&n.nextElementSibling?.dataset.pcp==='tower-advice'));
 await tower.locator('summary').click({position:{x:6,y:6}});
 for(const z of [80,150,200])assert((await tower.innerText()).includes(z+' 层'));
 assert(await tower.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert.deepEqual(errors,[]);
 console.log('PASS underground, 30 unchanged saves, tower, mobile width 320px',cold);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
