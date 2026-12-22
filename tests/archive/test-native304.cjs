const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const server=require('node:http').createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',p.endsWith('.json')?'application/json':p.endsWith('.css')?'text/css':'application/javascript');
  res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure"></div><div id="screen-trade"><div id="trade-root"><button class="on" data-ot-tab="1"></button></div></div><div id="screen-raid" class="active"><div id="raid-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button><div id="pay">奖励</div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto(origin+'/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.4.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:45,since:123},dex:{25:{n:1}},adv:{chapter:0,badges:["Maître Hoenn","Maître Kalos"],unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:[1,4,7,12,15,25].map(id=>({uid:id,id,level:88,rank:4})),team:[1,4,7,12,15,25],stats:{battles:9},mega:{},wildN:100,elite:{}}));
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);

 const tip=page.locator('[data-pcp=training-fold]>summary');
 await tip.locator('img').waitFor({state:'attached'});
 assert.match(await tip.innerText(),/只可提升/);
 await page.evaluate(()=>{document.querySelector('#raid-root').innerHTML='<button data-mr-team="73801">换队</button>'});
 const d=page.locator('[data-pcp=prep304]');
 await d.waitFor({timeout:5000});
 await d.locator('summary').first().click();
 await page.waitForFunction(()=>document.querySelectorAll('[data-pcp=prep304] details').length===6,null,{timeout:10000}).catch(async e=>{console.log(await d.innerText(),errors);throw e});
 console.log((await d.innerText()).slice(0,170));
 assert(await d.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert.deepEqual(errors,[]);
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
