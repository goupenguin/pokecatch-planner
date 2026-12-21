const vm=require('vm');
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
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="screen-trade"><div id="trade-root"><button class="on" data-ot-tab="1"></button></div></div><div id="screen-raid"><div id="raid-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button><div id="pay">奖励</div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto(origin+'/');
 await page.evaluate(()=>{Date.now=()=>Date.parse('2026-12-21T13:52:00+08:00')});
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.4.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:45,since:123},dex:{25:{n:1}},adv:{chapter:0,badges:["Maître Hoenn","Maître Kalos"],unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:[1,4,7,12,15,25].map(id=>({uid:id,id,level:88,rank:4})),team:[1,4,7,12,15,25],stats:{battles:9},mega:{},wildN:100,elite:{}}));
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);


Object.assign(global,{window:global,self:global,importScripts:f=>vm.runInThisContext(fs.readFileSync('chrome/'+f,'utf8'),{filename:f}),onmessage:null});
importScripts('giant-worker.js');
const ids=[250,589,376,72081,49316,31],team=ids.map((i,j)=>({u:'p'+j,i,l:100,r:5,s:1,b:[]}));
const base=prepare({mons:team,team:team.map(m=>m.u),seed:{since:1,id:'test'},wildN:0,autoSwitch:true,buffs:{},items:{},roam:{at:{},caught:[]},chapter:83,unlocked:101,badges:[],dexCaught:ids,dexShiny:ids});
const b=base.adv;
b.zone={id:716,foe:716,level:100,back:83};
b.nodes=[{type:'static',name:'boss',id:716,level:100,zone:716,hp:6.05,power:.63,legend:true}];
base.lastTick=Date.now()-3600000;

 await page.evaluate(s=>localStorage.setItem('gachamon-save-v1',JSON.stringify(s)),base);
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live] button'),null,{timeout:10000}).catch(e=>{console.log(errors);throw e});
 const view=page.locator('[data-pcp=boss-live]');
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]')?.innerText.includes('本场预测'),null,{timeout:9000});
 console.log(await view.innerText());
 assert.doesNotMatch(await view.innerText(),/保底|比较|提醒下线|存档回放/);
 const put=async (delta,count)=>page.evaluate(([s,delta,count])=>{
   s.lastTick+=delta;s.legTries={716:count};localStorage.setItem('gachamon-save-v1',JSON.stringify(s))
 },[base,delta,count]);
 await put(15000,1);
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]')?.innerText.includes('59秒抓到'),null,{timeout:8000});
 await page.evaluate(s=>localStorage.setItem('gachamon-save-v1',JSON.stringify(s)),base);
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]')?.innerText.includes('超过 10 分钟'),null,{timeout:8000});
 await view.locator('summary').first().evaluate(b=>b.click());
 const btn=view.getByText('存档回放',{exact:true});
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const run=async()=>{
   await btn.evaluate(b=>b.click());
   await page.waitForFunction(()=>!document.querySelector('[data-pcp=boss-live] details button')?.disabled);
   return btn.evaluate(b=>b.nextSibling.textContent);
 };
 const result=await run();console.log(result,errors);assert.match(result,/第[0-9]+球抓到/);
 assert.equal(await run(),result);
 const compare=page.getByRole('button',{name:'比较队伍与树果',includeHidden:true});
 await compare.evaluate(b=>b.click());
 await page.waitForFunction(()=>!document.querySelector('[data-pcp=boss-live] details button')?.disabled);
 console.log((await view.textContent()).slice(-170),errors);
 assert.match(await view.textContent(),/自动换人.*50%.*90%/);
 await view.locator('details details summary').evaluate(b=>b.click());
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live] details')?.textContent.includes('只首发'),null,{timeout:27000});
 console.log(await view.locator('details details').textContent());
 assert.match(await view.locator('details details').textContent(),/试了[1-6]只首发.*不追加.*金色蔓莓果/);
 const goal=page.locator('select[aria-label="离线目标时长"]');
 for(const m of ['15','20','10','5']){
   await goal.evaluate((b,m)=>{b.value=m;b.dispatchEvent(new Event('change'))},m);
   assert.match(await view.locator('details details').textContent(),new RegExp('约'+Math.floor(50.82657357*Number(m)/60)+'球'));
 }
 await page.evaluate(()=>{const f='gachamon-save-v1',s=JSON.parse(localStorage.getItem(f));s.legTries={716:4};localStorage.setItem(f,JSON.stringify(s))});
 await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]')?.textContent.includes('本轮已投 4 / 59'),null,{timeout:8000});
 await page.evaluate(raw=>localStorage.setItem('gachamon-save-v1',raw),before);
 assert.doesNotMatch(await view.textContent(),/非保底|不保底|10秒后提醒下线/);
 assert.equal(before,await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')));assert.deepEqual(errors,[]);
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
