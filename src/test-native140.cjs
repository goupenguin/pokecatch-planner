const assert=require('node:assert/strict'),fs=require('node:fs'),{firefox:chromium}=require('playwright');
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
 const content=page.locator('[data-pcp=training140]');
 const fold=page.locator('[data-pcp=training-fold]');await fold.waitFor();assert.equal(await fold.evaluate(n=>n.open),false);await page.evaluate(()=>window.__pcpSetMini?.(true));await fold.locator(':scope > summary').press('Enter');
 async function result(kind){
   await content.getByText(/已试|重试|未解锁|同步活动信息/).first().waitFor();
   const txt=await content.innerText();
   console.log(kind,txt.slice(0,225));
   assert.match(txt,/已试/);assert.match(txt,/五阶 100 级/);
   assert(await content.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=320));
 }
 await result('candy');
 await content.getByText(/^对比 .*层奖励/).click();
 assert.equal(await content.getByText(/层 · .*当前达标/).count(),4);
 assert(await content.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert(await content.evaluate(n=>n.parentElement.previousElementSibling.matches('.cr-hero')&&!!n.parentElement.parentElement.querySelector('#pay')));
 await content.getByText(/对比其他赛事 · 当前看糖果工厂/).click();
 await content.getByText('方块',{exact:true}).click();
 await result('bloc');
 await content.getByText('对战塔',{exact:true}).click();
 await content.getByText('冲击 30 层',{exact:true}).waitFor();
 assert.match(await content.innerText(),/当前阵容：/);
 await content.getByText('查看全部单练排名、收益及阵容').click();
 await result('tower');
 const towerText=await content.innerText();
 assert.match(towerText,/下一档 29 → 30 层/);
 assert.match(towerText,/冲击 30 层/);
 const route=content.getByText(/继续合练模拟|比较合练方案/);
 if(await route.count()){await route.first().click();await content.getByText('查看全部单练排名、收益及阵容').click();await content.getByText(/合练路线/).waitFor();}
 else assert.match(await content.innerText(),/合练路线|本批样本全部通过|尚未全部达标/);
 console.log('PASS tower goal and advanced route');
 await page.evaluate(()=>{document.querySelector('#raid-root').innerHTML='<div id="tower-root"><div class="tw-body"><div class="tw-card">对战塔</div></div></div>'});
 const tip=page.locator('#tower-root [data-pcp=training-fold]>summary');
 await tip.locator('img').waitFor({state:'attached',timeout:25000});
 assert.match(await tip.innerText(),/先练 .*五阶 100 级 .*预计 .*→/);
 assert(await tip.evaluate(n=>!n.parentElement.open&&n.getBoundingClientRect().right<=320));
 await tip.click();
 assert((await content.innerText()).includes((await tip.innerText()).split('先练 ')[1].split(' 到五阶')[0]));
 console.log('PASS automatic native tower recommendation and expanded route agree');
 await page.evaluate(()=>{
  document.querySelector('#screen-raid').classList.remove('active');
  document.querySelector('#screen-trade').classList.add('active');
 });
 await content.waitFor({state:'detached'});
 const market=page.locator('[data-pcp=market72]');
 await market.locator('summary').click();
 assert.match(await market.innerText(),/今日额度安排/);
 const info=await market.innerText();
 assert.match(info,/同档异色图鉴.*非成交率/);
 assert.equal((info.match(/档 0\/\d+ 1\.50%/g)||[]).length,3);
 assert.match(info,/手动核对/);
 assert.equal(await market.locator('button[data-trade],button[data-wish]').count(),0);
 assert.match(info,/成交 0 · 暂占 0/);
 const forecast=market.locator('[data-market-preview]');
 await forecast.getByText(/未来 3 小时/).click();
 await forecast.locator('select').first().waitFor({timeout:18000});
 await forecast.locator('select').nth(0).selectOption({label:'稀有'});
 await forecast.locator('select').nth(1).selectOption({label:'异色'});
 assert.match(await forecast.innerText(),/稀有\s+✨/);
 await forecast.getByText('下页',{exact:true}).click();
 await forecast.locator('input').fill('没有这个名字');
 assert.match(await forecast.innerText(),/没有匹配的预告/);
 assert(await forecast.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 await forecast.getByText(/未来 3 小时/).click();
 assert.equal(await forecast.locator('select').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native 320px, three event workers, tab teardown and read-only trade');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
