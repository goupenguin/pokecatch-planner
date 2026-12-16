const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="31">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-16T21:59:58+08:00")});
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:52,capture:{shiny:true},unlocked:101,nodes:[{name:'Route 214',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="hoenn">神奥</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [31,33,52]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===31?['Routes 102-103','Route 104']:ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Square Paisible']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.adv.node=0;s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.waitForFunction(()=>document.querySelector('option[value="go:31:blazikenite"]'));
 await page.evaluate(async()=>{
   const W=await fetch('/data/wild.json').then(r=>r.json());
   const at=window.at31=PCP.predictWildShiny(PCP.mkRoll(W.key,123,45),500,W.shinyRate).at;
   __pcpWildLockQueueAdd({at,id:297,ci:88,nm:'Route 11',part:2,reg:'kalos'});
   const old=window.old31=structuredClone(__pcpWildLockQueueState());
   if(old.items[0]?.id!==297)throw Error('original missing');
   __pcpWildLockQueueAdd({at,id:170,ci:18,nm:'Routes 40-41',part:3,reg:'johto'});
   const next=__pcpWildLockQueueState();
   if(next.items[0]?.id!==170)throw Error('edit missing');
   for(const lag of [0,1,10000]){
     await browser.storage.local.set({pcpWildLockQueue:{...old,updatedAt:next.updatedAt+lag},pcpWildLockNotice:{msg:'铁掌力士',at:Date.now()}});
   }
 });
 await page.waitForTimeout(350);
 assert.deepEqual(await page.evaluate(async()=>[__pcpWildLockQueueState().items[0]?.id,(await browser.storage.local.get('pcpWildLockQueue')).pcpWildLockQueue.items[0]?.id,__pcpWildLockHud().portrait]),[170,170,170]);
 await page.evaluate(()=>{
   state.wildN=at31+1;state.mons.push({id:170,uid:978,shiny:true,wk:at31,level:22});
   save(102);
 });
 await page.waitForFunction(()=>!__pcpWildLockQueueState().items.length,null,{timeout:8000});
 await page.evaluate(async()=>browser.storage.local.set({pcpWildLockQueue:{...old31,updatedAt:Date.now()+20000}}));
 await page.waitForTimeout(400);
 const out=await page.evaluate(()=>[__pcpWildLockQueueState().items.length,window.__pcpLastSnipe?.id,window.__pcpLastSnipe?.status,__pcpWildLockHud()?.txt]);
 console.log(out,errors);assert.deepEqual(out.slice(0,3),[0,170,'caught']);assert.doesNotMatch(out[3]||'',/待结算|铁掌力士/);assert.deepEqual(errors,[]);
 console.log('PASS W31 mobile storage and HUD');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
